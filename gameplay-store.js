// One entry per human round. A committed header always describes exactly the
// committed chunks, including when the tab closes in the middle of a round.
globalThis.CPGameplayStore = (() => {
  const maxBytes = 192 * 1024 * 1024;
  const json = 'application/json', gzip = 'application/gzip';
  const range = id => IDBKeyRange.bound([id, 0], [id, Infinity]);
  // LAN previews may run outside a secure context, where randomUUID is absent.
  const newId = () => crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');

  async function transaction(mode, start) {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('chokepoint.gameplay', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('rounds', {keyPath:'id'});
        request.result.createObjectStore('chunks');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(['rounds', 'chunks'], mode);
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || Error('Recording transaction aborted'));
        function abort(error) {
          reject(error);
          tx.abort();
        }
        try { start(tx.objectStore('rounds'), tx.objectStore('chunks'), abort); }
        catch (error) { abort(error); }
      });
    } finally { db.close(); }
  }

  async function encode(blob) {
    if (!globalThis.CompressionStream || !globalThis.DecompressionStream) return blob;
    const compressed = blob.stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(compressed, {headers:{'Content-Type':gzip}}).blob();
  }

  async function append(meta, frames, complete = false) {
    // Encode before opening the transaction. Async compression during an IDB
    // transaction could let it auto-commit before we add any chunks.
    const blocks = [];
    for (let i = 0; i < frames.length; i += 512) {
      const blob = new Blob([JSON.stringify(frames.slice(i, i+512))], {type:json});
      blocks.push([i, await encode(blob)]);
    }
    let header;
    await transaction('readwrite', (rounds, chunks, abort) => {
      const current = rounds.get(meta.id);
      current.onsuccess = () => {
        const prior = current.result;
        if (prior?.complete) return abort(Error('Recording already complete'));
        if (!prior && !frames.length) return abort(Error('Empty recording'));
        const offset = prior?.frameCount || 0;
        let duration = prior?.duration || 0;
        let next = offset;
        for (const {dt, i} of frames) {
          if (!Number.isFinite(dt) || dt < 0) return abort(Error('Invalid frame duration'));
          // A second tab can delete a round while this tab is still recording.
          // Reject any late suffix instead of recreating an unusable round.
          if (i !== undefined && i !== next) return abort(Error('Discontinuous recording'));
          next++;
          duration += dt;
        }
        header = {...meta, frameCount:next, duration, complete};
        for (const [i, blob] of blocks) chunks.add(blob, [meta.id, offset+i]);
        rounds.put(header);
      };
    });
    return header;
  }

  async function list() {
    let headers;
    await transaction('readonly', rounds => { headers = rounds.getAll(); });
    return headers.result.sort((a,b) => b.createdAt-a.createdAt);
  }

  async function snapshot(id) {
    let header, blocks;
    await transaction('readonly', (rounds, chunks) => {
      header = rounds.get(id);
      blocks = chunks.getAll(range(id));
    });
    if (!header.result) throw Error('Recording not found');
    return {meta:header.result, blocks:blocks.result};
  }

  function decode(blob) {
    return blob.type === gzip ? blob.stream().pipeThrough(new DecompressionStream('gzip')) : blob.stream();
  }

  async function read(id) {
    const {meta, blocks} = await snapshot(id);
    const frames = [];
    for (const blob of blocks) {
      const batch = await new Response(decode(blob)).json();
      frames.push(...batch);
    }
    if (frames.length !== meta.frameCount) throw Error('Recording is missing frames');
    CPGameplayFormat.validate(meta, frames);
    return {meta, frames};
  }

  function remove(id) {
    return transaction('readwrite', (rounds, chunks) => {
      chunks.delete(range(id));
      rounds.delete(id);
    });
  }

  async function exportFile(id) {
    const {meta, blocks} = await snapshot(id);
    // Keep the JSON as bytes. We don't need to allocate the full replay
    // object graph or stringify every frame again to join the chunk arrays.
    const parts = ['{"meta":', JSON.stringify(meta), ',"frames":['];
    for (const [i, blob] of blocks.entries()) {
      const batch = blob.type === gzip ? await new Response(decode(blob)).blob() : blob;
      if (i) parts.push(',');
      parts.push(batch.slice(1, -1));
    }
    parts.push(']}');
    return encode(new Blob(parts, {type:json}));
  }

  async function importFile(file) {
    const checkSize = size => {
      if (size > maxBytes) throw RangeError('Recording exceeds 192 MiB');
    };
    checkSize(file.size);
    const [a,b] = new Uint8Array(await file.slice(0, 2).arrayBuffer());
    let stream = file.stream();
    if (a === 0x1f && b === 0x8b) {
      let size = 0;
      // Check the decoded size before allocating a string or parsing JSON.
      stream = stream.pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TransformStream({
        transform(chunk, controller) {
          size += chunk.byteLength;
          checkSize(size);
          controller.enqueue(chunk);
        }
      }));
    }
    const {meta, frames} = await new Response(stream).json();
    CPGameplayFormat.validate(meta, frames);
    if (new Blob([JSON.stringify(meta)]).size > 65536 || typeof meta.complete !== 'boolean' ||
        meta.frameCount !== frames.length) throw Error('Invalid recording header');
    return append({...meta, id:newId()}, frames, meta.complete);
  }

  return {append, list, read, remove, exportFile, importFile, newId};
})();
