import { connectRadioFilters, prepareRadioClip } from '../radio.js';
import { loadSound } from './packs.js';

// Render the radio signal once per file so the waveform, seeks and repeated
// listens include exactly the same leading and trailing static.
async function renderRadio(ctx, raw) {
  const clip = prepareRadioClip(ctx, raw);
  const offline = new OfflineAudioContext(1, clip.length, clip.sampleRate);
  const source = offline.createBufferSource();
  source.buffer = clip;
  source.connect(connectRadioFilters(offline, offline.destination).input);
  source.start();
  return offline.startRendering();
}

export function createRadioLoader(ctx, base = new URL('assets/radio/', document.baseURI)) {
  const files = new Map(), radio = new Map();
  return async ({file}, mode) => {
    if (!files.has(file)) {
      files.set(file, loadSound(ctx, new URL(file, base)).then(raw => {
        if (raw.numberOfChannels !== 1 || !raw.length) throw Error('Unexpected audio data in '+file);
        return raw;
      }).catch(error => { files.delete(file); throw error; }));
    }
    const raw = await files.get(file);
    if (mode !== 'radio') return raw;
    if (!radio.has(file)) {
      radio.set(file, renderRadio(ctx, raw).catch(error => { radio.delete(file); throw error; }));
    }
    return radio.get(file);
  };
}
