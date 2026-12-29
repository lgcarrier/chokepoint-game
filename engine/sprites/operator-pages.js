// Repeated keys, including the cold-cache fallback for a moving hit or
// reload, point to earlier tile strings. Resolve before any lazy decoding
// so a patched row never changes another pose that reused its first drawing.
export function tileReferences(tiles) {
  if (!tiles) return;
  const cells = tiles.slice();
  for (let i = 0; i < cells.length; i++) {
    const id = cells[i];
    if (typeof id !== 'number') continue;
    if (!Number.isInteger(id) || id >= i || typeof cells[id] !== 'string')
      throw Error('Invalid operator tile alias at ' + i);
    cells[i] = cells[id];
  }
  return cells;
}

// The motion page addresses only the tiles it borrows from the base, so
// two sheets can together exceed 65,535 tiles while each uses 16-bit IDs.
// Older studies reference the entire base directly. Both layers cover
// disjoint rectangles of a single painting.
export function unpack(atlas, extra, {baseCount, cells, shared}) {
  const capacity = image => image.width * image.height / 256;
  const limit = Math.min(65535, capacity(atlas.image));
  if (!Number.isInteger(baseCount) || baseCount < (shared === undefined ? 1 : 0) || baseCount > limit)
    throw Error('Invalid C+ page size');
  if (shared !== undefined && (!Array.isArray(shared) || shared.length !== baseCount ||
      shared.some(id => !Number.isInteger(id) || id < 1 || id > limit)))
    throw Error('Invalid C+ shared tiles');
  const patches = [], seen = new Set();
  const last = baseCount + capacity(extra.image);
  for (const [index, frame, codes, anchor] of cells) {
    if (!Number.isInteger(index) || !atlas.vintageCells[index] || seen.has(index))
      throw Error('Invalid operator motion cell ' + index);
    seen.add(index);
    const [[,,w,h],,,,,[insetX,insetY] = [0,0]] = frame;
    const data = atob(codes), count = Math.ceil((w + insetX) / 16) * Math.ceil((h + insetY) / 16);
    if (data.length !== 2 * count || !Number.isInteger(insetX) || insetX < 0 || insetX >= 16 ||
        !Number.isInteger(insetY) || insetY < 0 || insetY >= 16)
      throw Error('Invalid operator motion grid ' + index);
    const tiles = new Uint16Array(count), over = new Uint16Array(count);
    for (let i = 0; i < count; i++) {
      const id = data.charCodeAt(i*2) | (data.charCodeAt(i*2+1) << 8);
      if (id > last) throw Error('Invalid operator motion tile ' + id);
      if (id > baseCount) over[i] = id - baseCount;
      else if (id) tiles[i] = shared ? shared[id-1] : id;
    }
    const layer = {tiles, insetX, insetY, extra, over};
    patches.push([index, [...frame.slice(0,5), layer], anchor]);
  }
  return patches;
}

// Only the supplemental page changes. A cache miss still has a complete
// stationary drawing of the same action, stance, item and action stage.
export function createMotionPages(assetURL, read, decode) {
  const recent = new Map(), pending = new WeakMap(), users = new WeakMap();
  const budget = 40 * 1024 ** 2;
  let resident = 0;

  function atlasBytes(atlas) {
    return atlas.image.width * atlas.image.height * 4 + (recent.get(atlas)?.bytes || 0);
  }
  function drop(atlas) {
    if (users.has(atlas)) return;
    // An old weapon can leave the held-item cache during a large decode.
    // Never let its late response evict the current weapon's motion page.
    const task = pending.get(atlas);
    if (task) task.discard = true;
    const page = recent.get(atlas);
    if (!page) return;
    for (const [index, cell, anchor] of page.original) {
      atlas.vintageTiles[index] = cell;
      atlas.satchelAnchors[index] = anchor;
    }
    recent.delete(atlas);
    page.image.close?.();
    resident -= page.bytes;
    atlas.motionReady = false;
  }
  function trim() {
    // Allow one oversized page. Concurrent actors pin only the pages
    // currently on screen so two moving reloads cannot evict each other.
    for (const atlas of recent.keys()) {
      if (recent.size <= 1 || resident <= budget) break;
      drop(atlas);
    }
  }
  async function load(atlas, task) {
    const {signal} = task.controller;
    const file = atlas.frames.supplement;
    if (!/^[a-z0-9_]+-[a-z0-9_]+\.motion\.json$/.test(file) ||
        file !== atlas.actorImage.replace(/\.webp$/, '.motion.json'))
      throw Error('Invalid operator motion page');
    const url = assetURL('roster/' + file);
    const manifest = await read(url, signal);
    if (task.discard || signal.aborted) return;
    if (manifest.image !== file.replace(/\.json$/, '.webp'))
      throw Error('Wrong operator motion image for ' + file);
    const src = assetURL(manifest.image, url);
    const image = await decode(src, signal);
    if (task.discard) { image.close?.(); return; }
    let patches;
    try { patches = unpack(atlas, {image, src:src.href}, manifest); }
    catch (error) { image.close?.(); throw error; }
    const original = [];
    for (const [index, cell, anchor] of patches) {
      original.push([index, atlas.vintageTiles[index], atlas.satchelAnchors[index]]);
      atlas.vintageTiles[index] = cell;
      atlas.satchelAnchors[index] = anchor;
    }
    const bytes = image.width * image.height * 4;
    resident += bytes;
    recent.set(atlas, {image, bytes, original});
    atlas.motionReady = true;
    trim();
  }
  function motion(atlas) {
    if (!atlas.frames.supplement) return;
    const page = recent.get(atlas);
    if (page) {
      recent.delete(atlas);
      recent.set(atlas, page);
      return;
    }
    let task = pending.get(atlas);
    if (!task) {
      task = {controller:new AbortController()};
      task.promise = load(atlas, task).catch(error => {
        if (!task.controller.signal.aborted) throw error;
      }).finally(() => pending.delete(atlas));
      pending.set(atlas, task);
    }
    task.discard = false;
    return task.promise;
  }
  function retainMotion(atlas) {
    users.set(atlas, (users.get(atlas) || 0) + 1);
    return motion(atlas);
  }
  function releaseMotion(atlas) {
    const remaining = users.get(atlas) - 1;
    if (remaining) users.set(atlas, remaining);
    else users.delete(atlas);
    trim();
  }
  // Stop a former cast's transfer without evicting finished drawings or
  // disrupting another renderer. A bitmap already decoding can still finish.
  function cancelMotion(atlas) {
    if (!users.has(atlas)) pending.get(atlas)?.controller.abort();
  }
  return {motion, atlasBytes, retainMotion, releaseMotion, cancelMotion, drop};
}
