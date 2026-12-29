// The optional release build fills in content-addressed pack names. A regular
// build continues to use the standalone WAV files without probing the server.
const packFiles = null;

// Solo can prepare both radio languages before a title-screen language change.
export const hasRadioPacks = !!(packFiles?.['radio-en'] && packFiles?.['radio-fr']);

// Never wait indefinitely for optional audio. Abort the remaining transfers
// and stop queued work so a slow server cannot move loading into a round.
export async function boundedAudioPreload(work, cancel, timeout = 15000) {
  let timer;
  const deadline = new Promise(resolve => {
    timer = setTimeout(() => {
      cancel();
      resolve();
    }, timeout);
  });
  try {
    await Promise.race([work, deadline]);
  } catch (error) {
    cancel();
    console.warn('Audio preload incomplete', error);
  } finally {
    clearTimeout(timer);
  }
}

// Music, local map audio and map-specific ambience stay on their own paths.
export function soundGroup(path) {
  if (/^audio\/footsteps\/[a-z_]+\/[lr]\d+\.wav$/.test(path)) return 'steps';
  if (/^audio\/proving\/arsenal\/[a-z0-9_]+\.wav$/.test(path)) return 'arsenal';
  if (/^audio\/(handling\/handling|proving\/(weapons|impacts))\.wav$/.test(path)) return 'effects';
  if (/^radio\/(OPS|MRC)\/[a-z0-9_]+\.wav$/i.test(path)) return 'radio-en';
  if (/^radio\/fr-CA\/(OPS|MRC)\/[a-z0-9_]+\.wav$/i.test(path)) return 'radio-fr';
}

function bytesOf(base64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(base64).buffer;
  const raw = atob(base64), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

export function createSoundLoader(files) {
  const mixers = new WeakMap();
  async function packed(ctx, url, signal) {
    const base = new URL('assets/', document.baseURI);
    if (!url.href.startsWith(base.href)) return;
    const path = url.pathname.slice(base.pathname.length);
    const file = files[soundGroup(path)];
    if (!file) return;
    if (!mixers.has(ctx)) {
      const supported = !!document.createElement('audio').canPlayType('audio/ogg; codecs="opus"');
      mixers.set(ctx, { supported, downloads: new Map() });
    }
    const mixer = mixers.get(ctx);
    if (!mixer.supported) return;
    if (!mixer.downloads.has(file)) {
      const cache = new URL(document.baseURI).searchParams.has('localMatch') ? 'default' : 'force-cache';
      const request = fetch(new URL('audio/packs/' + file, base), {signal, cache})
        .then(response => response.ok ? response.json() : null)
        .catch(() => null);
      mixer.downloads.set(file, request);
    }
    const entry = (await mixer.downloads.get(file))?.[path];
    if (!entry || signal?.aborted) return;
    const [frames, data] = entry;
    const decode = () => ctx.decodeAudioData(bytesOf(data));
    // Some browsers advertise Opus on <audio> but reject it in Web Audio.
    // Let one actual decode establish support before queuing the other clips.
    let buffer;
    if (!mixer.probe) {
      const first = decode();
      mixer.probe = first.then(() => true, () => (mixer.supported = false));
      buffer = await first;
    } else {
      if (!await mixer.probe || signal?.aborted) return;
      buffer = await decode();
    }
    // A decoder which leaves codec padding would shift the authored take offsets.
    if (buffer.numberOfChannels === 1 && Number.isSafeInteger(frames) &&
        Math.abs(buffer.length - frames * buffer.sampleRate / 48000) <= 1) return buffer;
  }

  return async function load(ctx, url, signal) {
    signal?.throwIfAborted?.();
    if (files) {
      try {
        const buffer = await packed(ctx, url, signal);
        if (buffer) return buffer;
      } catch { /* Damaged clip or unsupported decoder. Use the original file. */ }
    }
    signal?.throwIfAborted?.();
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error(url.pathname + ' HTTP ' + response.status);
    const bytes = await response.arrayBuffer();
    signal?.throwIfAborted?.();
    return ctx.decodeAudioData(bytes);
  };
}

export const loadSound = createSoundLoader(packFiles);
