// Keep possible pickups in their compressed form. The player and any
// spectator share pending requests, including shared gun layers across skins.
// A full uniform's 24 guns and the standard kit fit in 64 MiB compressed.
// Low-memory clients keep the most recent layers and reuse the HTTP cache.
export const roundViewBudget = limited => (limited ? 32 : 64) * 1024 ** 2;

export function createViewCache(root, read, budget = (globalThis.navigator?.deviceMemory <= 4 ? 12 : 24) * 1024 ** 2,
  resolve = (path, base) => new URL(path, base)) {
  const descriptions = new Map(), pending = new Map(), blobs = new Map();
  // Sleeves vary with the outfit, but the full-resolution gun layer (up
  // to 165 MiB decoded) is shared. Only the active atlases retain bitmaps.
  // An evicted blob may be replaced before an older decode has settled.
  const decoding = new WeakMap(), decoded = new Map();
  let bytes = 0;
  const address = key => resolve(key + '.json', root);

  // A required equip can join an older uniform's prefetch, especially on
  // shared gun layers. Cancelling that prefetch must not cancel the equip.
  function join(request, signal, retry) {
    return request.catch(error => {
      if (signal?.aborted || error?.name !== 'AbortError') throw error;
      return retry();
    });
  }

  function metadata(key, signal) {
    if (descriptions.has(key)) return join(descriptions.get(key), signal, () => metadata(key,signal));
    const request = read(address(key), signal).catch(error => {
      descriptions.delete(key);
      throw error;
    });
    descriptions.set(key, request);
    return request;
  }

  function compressed(url, priority, signal) {
    const id = url.href;
    if (blobs.has(id)) {
      const blob = blobs.get(id);
      // A later round can feature the same pickup. Retain its two layers
      // ahead of stale weapons and sleeves from the previous lineup.
      if (priority === 'low') {
        blobs.delete(id);
        blobs.set(id,blob);
      }
      return Promise.resolve(blob);
    }
    if (pending.has(id)) return join(pending.get(id), signal, () => compressed(url,priority,signal));
    const request = fetch(url, {priority,signal}).then(async response => {
      if (!response.ok) throw Error('Missing weapon view: ' + url.pathname);
      const blob = await response.blob();
      if (blob.size <= budget) {
        while (bytes + blob.size > budget) {
          const [oldest, value] = blobs.entries().next().value;
          bytes -= value.size;
          blobs.delete(oldest);
        }
        blobs.set(id, blob);
        bytes += blob.size;
      }
      return blob;
    }).finally(() => pending.delete(id));
    pending.set(id, request);
    return request;
  }

  async function prefetch(key, signal) {
    signal?.throwIfAborted?.();
    const meta = await metadata(key, signal);
    signal?.throwIfAborted?.();
    const urls = [meta.image, meta.gunLayer].filter(Boolean).map(file => resolve(file,address(key)));
    await Promise.all(urls.map(url => compressed(url, 'low',signal)));
  }

  async function decode(url, signal) {
    signal?.throwIfAborted?.();
    if (window.createImageBitmap) {
      const ready = decoded.get(url.href)?.deref();
      if (ready) return ready;
      const blob = await compressed(url, 'auto',signal);
      signal?.throwIfAborted?.();
      try {
        const joined = decoded.get(url.href)?.deref();
        if (joined) return joined;
        let task = decoding.get(blob);
        if (!task) {
          task = Promise.resolve(window.createImageBitmap(blob)).then(bitmap => {
            if (typeof WeakRef === 'function' && bitmap && typeof bitmap === 'object')
              decoded.set(url.href,new WeakRef(bitmap));
            return bitmap;
          }).finally(() => decoding.delete(blob));
          decoding.set(blob,task);
        }
        return await task;
      } catch {
        signal?.throwIfAborted?.();
        // A corrupt response should not poison retries on a later pickup.
        if (blobs.get(url.href) === blob) {
          blobs.delete(url.href);
          bytes -= blob.size;
        }
      }
    }
    const image = new Image();
    image.src = url.href;
    await image.decode();
    return image;
  }
  return {metadata, prefetch, decode};
}
