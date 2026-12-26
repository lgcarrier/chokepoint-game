import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { soundGroup } from '../engine/audio/packs.js';

const run = promisify(execFile);

async function encode(path, bitrate) {
  // These authored banks use 44-byte PCM16 mono WAV headers. A format change
  // needs review because gameplay cues are addressed by exact sample offsets.
  const wav = await readFile(path);
  const rate = wav.readUInt32LE(24), length = wav.readUInt32LE(40);
  if (wav.toString('ascii', 8, 16) !== 'WAVEfmt ' || wav.readUInt16LE(20) !== 1 ||
      wav.readUInt16LE(22) !== 1 || wav.readUInt16LE(34) !== 16 ||
      wav.toString('ascii', 36, 40) !== 'data' || length !== wav.length - 44 ||
      ![24000,48000].includes(rate) || !length || length % 2) throw Error('Unexpected audio format ' + path);
  const frames = length / 2 * (48000 / rate);
  // Keep clips independently decodable. Bitexact disables random Ogg stream IDs
  // so unchanged files keep the same URL across builds with the same encoder.
  const {stdout} = await run('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', path, '-map_metadata', '-1',
    '-c:a', 'libopus', '-b:a', bitrate, '-vbr', 'constrained',
    '-fflags', '+bitexact', '-f', 'ogg', 'pipe:1'
  ], {encoding:'buffer'});
  return [frames, stdout.toString('base64')];
}

// Called only for an opt-in release after copying the ordinary game files.
// Keep all original audio and license notices in the staged build.
export async function buildAudioPacks(stage) {
  const assets = join(stage, 'assets');
  const module = join(stage, 'engine/audio/packs.js');
  const marker = 'const packFiles = null;';
  const source = await readFile(module, 'utf8');
  if (!source.includes(marker)) throw Error('Missing audio pack marker');
  const groups = new Map();
  for (const dir of ['audio','radio']) {
    for (const name of (await readdir(join(assets,dir), {recursive:true})).sort()) {
      const path = dir + '/' + name.replaceAll('\\','/');
      const group = soundGroup(path);
      if (!group) continue;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(path);
    }
  }
  if (groups.size !== 5) throw Error('Expected effects, steps, arsenal and both radio languages');
  const files = [], names = {};
  let bytes = 0, gzipBytes = 0, clips = 0;
  await mkdir(join(assets, 'audio/packs'), {recursive:true});
  for (const [group, paths] of groups) {
    const bitrate = group.startsWith('radio-') ? '32k' : '56k';
    const data = Object.fromEntries(paths.map(path => [path,null]));
    const todo = paths.values();
    async function worker() {
      for (const path of todo) data[path] = await encode(join(assets,path),bitrate);
    }
    await Promise.all([worker(),worker(),worker(),worker()]);
    const body = Buffer.from(JSON.stringify(data));
    if (body.length > 1024 * 1024) throw Error('Audio pack too large: ' + group);
    const id = createHash('sha256').update(body).digest('hex').slice(0,16);
    names[group] = group + '-' + id + '.json';
    const file = 'assets/audio/packs/' + names[group];
    await writeFile(join(stage,file),body);
    files.push(file);
    clips += paths.length;
    bytes += body.length;
    gzipBytes += gzipSync(body).length;
  }
  await writeFile(module,source.replace(marker,'const packFiles = ' + JSON.stringify(names) + ';'));
  return {files, bytes, gzipBytes, clips};
}
