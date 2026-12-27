import { createTakeLoader } from './inspector-catalog.js';

const $ = id => document.getElementById(id);
const seconds = n => n.toFixed(3)+' s';

// Inspect the actual unnormalized mono samples. Paint peaks only on load or
// resize, then move a separate playhead without re-reading PCM every frame.
function waveform() {
  const box = $('waveform'), canvas = box.querySelector('canvas'), ruler = $('ruler');
  let buffer;
  function draw() {
    const width = box.clientWidth, height = box.clientHeight;
    if (!width || !height) return;
    const ratio = devicePixelRatio || 1;
    canvas.width = width*ratio;
    canvas.height = height*ratio;
    ruler.replaceChildren();
    if (!buffer) return;
    const g = canvas.getContext('2d');
    g.scale(ratio,ratio);
    const divisions = width < 560 ? 4 : 8;
    g.fillStyle = '#242a30';
    for (let i=0; i<=divisions; i++) {
      g.fillRect(Math.round(i*width/divisions),0,1,height);
      const tick = document.createElement('span');
      tick.textContent = Math.round(1000*buffer.duration*i/divisions)+(i === divisions ? ' ms' : '');
      ruler.append(tick);
    }
    const middle = height/2;
    g.fillRect(0,middle, width,1);
    g.fillStyle = '#ffc05c';
    const data = buffer.getChannelData(0);
    for (let x=0; x<width; x++) {
      let lo = 0, hi = 0;
      const end = Math.floor((x+1)*data.length/width);
      for (let i=Math.floor(x*data.length/width); i<end; i++) {
        lo = Math.min(lo,data[i]);
        hi = Math.max(hi,data[i]);
      }
      g.fillRect(x,middle*(1-hi),1,Math.max(1,(hi-lo)*middle));
    }
  }
  new ResizeObserver(draw).observe(box);
  return next => { buffer = next; draw(); };
}

export function createPlayer({ended, failed, interrupt}) {
  // Browsing and drawing a waveform must not require audio permission.
  const load = createTakeLoader(new OfflineAudioContext(1,1,48000));
  const draw = waveform();
  let ctx, gain, source, buffer, started, frame, selection, request = 0, offset = 0;
  const looping = () => $('loop').ariaPressed === 'true';
  const rate = () => Number($('speed').value);

  function unlock() {
    if (!ctx) {
      ctx = new AudioContext();
      gain = ctx.createGain();
      gain.gain.value = Number($('volume').value)/100;
      gain.connect(ctx.destination);
    }
    return ctx.resume();
  }
  function position() {
    if (!source) return offset;
    const t = offset+(ctx.currentTime-started)*source.playbackRate.value;
    return source.loop ? t%buffer.duration : Math.min(t,buffer.duration);
  }
  function paint() {
    const t = position(), fraction = buffer ? t/buffer.duration : 0;
    $('cursor').style.left = (fraction*100)+'%';
    $('seek').value = fraction;
    $('clock').textContent = buffer ? t.toFixed(3)+' / '+seconds(buffer.duration) : '—';
    if (source) frame = requestAnimationFrame(paint);
  }
  function pause() {
    ++request;
    if (selection) selection.play = false;
    if (source) {
      offset = position();
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
      cancelAnimationFrame(frame);
    }
    $('play').ariaLabel = 'Play';
    $('play').querySelector('use').setAttribute('href','#start');
    paint();
  }
  function start() {
    if (offset >= buffer.duration) offset = 0;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate();
    source.loop = looping();
    source.connect(gain);
    source.onended = () => {
      pause();
      offset = buffer.duration;
      paint();
      ended();
    };
    started = ctx.currentTime;
    source.start(started,offset);
    $('play').ariaLabel = 'Pause';
    $('play').querySelector('use').setAttribute('href','#pause');
    paint();
  }
  async function select(take, play) {
    pause();
    buffer = null;
    offset = 0;
    const ticket = selection = {play};
    draw(null);
    paint();
    $('seek').disabled = $('pass').disabled = $('play').disabled = true;
    $('player').ariaBusy = 'true';
    $('load').hidden = false;
    $('load').textContent = 'Loading…';
    try {
      // Activate from the gesture, before awaiting a possibly cold download.
      const [clip] = await Promise.all([load(take),play && unlock()]);
      if (ticket !== selection) return;
      buffer = clip;
      draw(buffer);
      $('seek').disabled = $('pass').disabled = $('play').disabled = false;
      $('load').hidden = true;
      if (ticket.play) start();
      else paint();
    } catch (error) {
      if (ticket !== selection) return;
      $('load').textContent = 'Could not play this take. '+error.message+' Select it to retry.';
      failed();
    } finally {
      if (ticket === selection) $('player').ariaBusy = 'false';
    }
  }
  function seek(t) {
    const playing = !!source;
    pause();
    offset = t;
    if (playing && offset < buffer.duration) start();
    else paint();
  }
  $('seek').oninput = () => {
    interrupt();
    seek(Number($('seek').value)*buffer.duration);
  };
  $('speed').onchange = () => { if (source) seek(position()); };
  $('volume').oninput = () => {
    if (gain) gain.gain.setTargetAtTime(Number($('volume').value)/100,ctx.currentTime,.01);
    $('percent').textContent = $('volume').value+'%';
  };
  $('loop').onclick = () => {
    interrupt();
    if (source) {
      offset = position();
      started = ctx.currentTime;
      source.loop = !looping();
    }
    $('loop').ariaPressed = String(!looping());
  };
  $('play').onclick = async () => {
    interrupt();
    if (source) return pause();
    const ticket = ++request;
    try {
      await unlock();
      if (request === ticket) start();
    } catch (error) {
      if (request === ticket) failed(error.message);
    }
  };
  return {select,pause};
}
