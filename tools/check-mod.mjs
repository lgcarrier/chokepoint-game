import { stat, readFile } from 'node:fs/promises';
import { File } from 'node:buffer';
import { basename } from 'node:path';
import '../mods.js';

try {
  const path = process.argv[2];
  if (!path || process.argv.length!==3) throw new Error('Usage: node tools/check-mod.mjs PATH.cpmap');
  const { maxBytes, preview } = globalThis.ChokepointMods;
  const info = await stat(path);
  if (!info.isFile() || info.size>maxBytes) throw new Error('Expected a file of up to 96 MiB');
  const entry = await preview(new File([await readFile(path)],basename(path)));
  console.log(entry.id,'v'+entry.version,'by',entry.author);
  console.log(entry.variants.map(v=>v.label).join(' / '));
  console.log('SHA-256',entry.hash);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
