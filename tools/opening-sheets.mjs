import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { openingRoster } from '../engine/sprites/opening-sheets.js';

// Generate a single small index for the standard poses and their movement
// layers. Uncommon poses, guest actors and weapon pickups still load on demand.
export async function buildOpeningSheets(stage) {
  const root = join(stage, 'assets/vintage');
  const sheets = {}, images = {}, indexed = new Map();
  async function add(name) {
    if (indexed.has(name)) return indexed.get(name);
    const sheet = JSON.parse(await readFile(join(root, name), 'utf8'));
    indexed.set(name,sheet);
    // Keep large tile maps out of the blocking JS import. The roster loader
    // requests each one in parallel, including on locally served builds.
    if (!sheet.tiles) sheets[name] = sheet;
    if (sheet.image) {
      const path = posix.join(posix.dirname(name), sheet.image);
      images[path] = createHash('sha256').update(await readFile(join(root, path))).digest('hex').slice(0,16);
    }
    if (sheet.locomotion) {
      await add(sheet.locomotion.legs + '.json');
      await add(sheet.locomotion.upper + '.json');
    }
    return sheet;
  }
  const roster = await add('roster.json');
  for (const [,path] of openingRoster(roster)) await add(path + '.json');
  const file = join(stage, 'engine/sprites/opening-sheets.js');
  const source = await readFile(file, 'utf8');
  if (!source.includes('openingSheets = {};') || !source.includes('imageVersions = {};'))
    throw Error('Expected an unbuilt opening sheet index');
  await writeFile(file, source
    .replace('openingSheets = {};', () => 'openingSheets = ' + JSON.stringify(sheets) + ';')
    .replace('imageVersions = {};', () => 'imageVersions = ' + JSON.stringify(images) + ';'));
  return Object.keys(sheets).length;
}
