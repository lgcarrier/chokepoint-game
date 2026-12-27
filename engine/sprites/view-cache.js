// Keep possible pickups in their compressed form. The player and any
// spectator share pending requests, including shared gun layers across skins.
export function createViewCache(root, read, budget = (globalThis.navigator?.deviceMemory <= 4 ? 12 : 24) * 1024 ** 2,
  resolve = (path, base) => new URL(path, base)) {
  const descriptions = new Map(), pending = new Map(), blobs = new Map();
  let bytes = 0;
  const address = key => resolve(key + '.json', root);

  function metadata(key) {
    if (!descriptions.has(key)) {
      const request = read(address(key)).catch(error => {
        descriptions.delete(key);
        throw error;
      });
      descriptions.set(key, request);
    }
    return descriptions.get(key);
  }

  function compressed(url, priority) {
    const id = url.href;
    if (blobs.has(id)) return Promise.resolve(blobs.get(id));
    if (!pending.has(id)) {
      const request = fetch(url, {priority}).then(async response => {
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
    }
    return pending.get(id);
  }

  async function prefetch(key) {
    const meta = await metadata(key);
    const urls = [meta.image, meta.gunLayer].filter(Boolean).map(file => resolve(file,address(key)));
    await Promise.all(urls.map(url => compressed(url, 'low')));
  }

  async function decode(url) {
    if (window.createImageBitmap) {
      const blob = await compressed(url, 'auto');
      try { return await window.createImageBitmap(blob); }
      catch {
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
