// Pack the local notices with the menu. The credits dialogue never needs a
// network call to a third party, even to show the recording catalogue.
import {readFile} from 'node:fs/promises';

export async function buildNotices() {
  const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
  const [notes,three,webgl] = await Promise.all([
    read('THIRD_PARTY_NOTICES.md'),read('vendor/three/LICENSE'),read('rendering/smaa/LICENSE.txt')
  ]);
  const smaa = notes.split('## SMAA v2.8 license')[1];
  const attribution = smaa?.match(/^Uses SMAA\..+$/m)?.[0];
  const licence = smaa?.split('```text\n')[1]?.split('\n```')[0];
  if (!attribution || !licence || !three.trim() || three!==webgl)
    throw Error('Review SMAA and Three.js notices before packaging the credits');

  const groups = {'Footsteps':'steps','Weapon fire and handling':'weapons','Ricochets':'ricochets'};
  const sounds = [];
  const ids = new Set();
  for (const row of notes.split('## Freesound recordings')[1].split('</details>')[0].split('\n')) {
    if (!row.startsWith('| ') || row.startsWith('| Sound effects |')) continue;
    const [,category,artist,sources] = row.split('|').map(cell=>cell.trim());
    const name = artist.replace(/^\[([^\]]+)\]\(.+\)$/,'$1');
    const tracks = [];
    for (const [,id,url] of sources.matchAll(/\[(\d+)\]\((https:\/\/freesound\.org\/people\/[^/]+\/sounds\/\1\/)\)/g)) {
      if (ids.has(id)) throw Error('Duplicate recording '+id);
      ids.add(id);
      tracks.push({id,url});
    }
    if (!Object.hasOwn(groups,category) || !name || !tracks.length || tracks.length!==sources.split(',').length)
      throw Error('Unrecognised Freesound credit for '+artist);
    sounds.push({group:groups[category],name,tracks});
  }
  if (!sounds.length) throw Error('Missing Freesound credits');
  const data = {three,attribution,smaa:licence,sounds};
  return '// Generated from THIRD_PARTY_NOTICES.md and the bundled licences.\nexport default '+JSON.stringify(data,null,2)+';\n';
}
