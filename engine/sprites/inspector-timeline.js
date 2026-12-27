import { createStage } from './inspector-stage.js';
import { findCutEdges } from './inspector-edges.js';

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2,'0');
const seconds = ms => (ms/1000).toFixed(2)+'s';
const canvas = () => document.createElement('canvas');

function drawGuides(layer, diagnostics, lines, width, height) {
  if (layer.hidden) return;
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext('2d');
  ctx.lineWidth = 3;
  ctx.setLineDash([11,8]);
  const rect = diagnostics.hudRect;
  ctx.strokeStyle = '#452f77';
  ctx.strokeRect(rect.x,rect.y,rect.width,rect.height);
  ctx.strokeStyle = '#058676';
  for (const box of diagnostics.spriteBounds) ctx.strokeRect(...box);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#222a32';
  const cx = width/2, cy = height/2;
  ctx.beginPath();
  ctx.moveTo(cx-18,cy); ctx.lineTo(cx+18,cy);
  ctx.moveTo(cx,cy-18); ctx.lineTo(cx,cy+18);
  ctx.stroke();
  for (const {x1,y1,x2,y2} of lines) {
    ctx.beginPath();
    ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
    ctx.strokeStyle = '#301a0e'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = '#ff953f'; ctx.lineWidth = 6; ctx.stroke();
  }
}

function createPane(id) {
  const surface = $(id), scan = canvas();
  scan.getContext('2d', {willReadFrequently:true});
  const draw = createStage(surface.querySelector('canvas'), surface.querySelector('.cp-scope'));
  const scanScope = document.createElement('div');
  scanScope.className = 'cp-scope';
  const renderScan = createStage(scan, scanScope);
  return {surface, draw, scan, scanScope, renderScan, lines:surface.lastElementChild};
}

export function createTimeline(onSeek) {
  const strip = $('filmstrip');
  const primary = createPane('screen');
  let secondary, panes = [], view, action, width, height, ends, frames;
  let position = 0, frame = -1, playId = 0, scanId = 0, lastTime;
  const timeAt = i => ends[i-1] || 0;

  function pause() {
    if (!playId) return;
    cancelAnimationFrame(playId);
    playId = 0;
    $('play').querySelector('use').setAttribute('href','#start');
    $('play').setAttribute('aria-label','Play');
    onSeek(frame);
  }
  function stop() {
    pause();
    cancelAnimationFrame(scanId);
    scanId = 0;
  }
  function guides(show) {
    $('lines').hidden = $('candidate-lines').hidden = !show;
    $('guides').setAttribute('aria-pressed',String(show));
    if (frame >= 0) for (const pane of panes) paintGuides(pane);
  }
  function paintGuides({lines,diagnostics,edges}) {
    if (diagnostics) drawGuides(lines,diagnostics,edges[frame] || [],width,height);
  }
  function drawFrame(draw, source, i) {
    const index = source.action.frameMap?.[i] ?? i;
    return draw(source.outfit, source.view || view, source.action, index, width, height);
  }
  function render(i, ms) {
    position = ms;
    const scrub = $('scrub');
    scrub.value = String(ms);
    scrub.style.setProperty('--pct', 100*ms/action.duration+'%');
    $('time').textContent = seconds(ms)+' / '+seconds(action.duration);
    if (frame === i) return;
    frames[frame]?.removeAttribute('aria-current');
    frame = i;
    for (const pane of panes) {
      const {surface, source} = pane;
      pane.diagnostics = drawFrame(pane.draw,source,i);
      surface.dataset.caption = panes.length === 2 ? source.name :
        [source.name,CPIdentity.unit(view.skin),view.name,action.name,'#'+(i+1),surface.dataset.ratio].join(' · ');
      paintGuides(pane);
    }
    $('frame').textContent = 'Frame '+pad(i+1)+' / '+pad(action.count);
    frames[i].setAttribute('aria-current','true');
    const offset = frames[i].offsetLeft;
    if (offset < strip.scrollLeft || offset+frames[i].offsetWidth > strip.scrollLeft+strip.clientWidth)
      strip.scrollLeft = offset - (strip.clientWidth-frames[i].offsetWidth)/2;
    $('prev').disabled = i === 0;
    $('next').disabled = i === action.count-1;
  }
  function seek(index) {
    pause();
    const i = Math.max(0,Math.min(index,action.count-1));
    render(i,timeAt(i));
    onSeek(i);
  }
  function seekTime(ms) {
    const i = ends.findIndex(end => end > ms);
    render(i < 0 ? ends.length-1 : i,ms);
  }
  function tick(now) {
    const ms = position + (now-lastTime)*Number($('speed').value);
    lastTime = now;
    if (ms >= action.duration && $('loop').ariaPressed !== 'true') {
      seekTime(action.duration);
      pause();
      return;
    }
    seekTime(ms % action.duration);
    playId = requestAnimationFrame(tick);
  }
  function togglePlay() {
    if (playId) return pause();
    if (action.count === 1) return;
    if (position >= action.duration) seek(0);
    $('play').querySelector('use').setAttribute('href','#pause');
    $('play').setAttribute('aria-label','Pause');
    lastTime = performance.now();
    playId = requestAnimationFrame(tick);
  }
  // Inspect every cel, including those skipped by fast playback. Use a
  // separate, native-size surface so scanning cannot move the visible pose.
  function scanClip(start) {
    let processed = 0;
    strip.setAttribute('aria-busy','true');
    const order = ends.map((_,i) => i).sort((a,b) => Math.abs(start-a) - Math.abs(start-b));
    const hits = [];
    const cuts = $('cuts');
    function analyze() {
      const i = order[processed];
      const flagged = [];
      for (const pane of panes) {
        const {scan, scanScope, source} = pane;
        drawFrame(pane.renderScan,source,i);
        // The filmstrip follows the candidate when comparing both sources.
        if (pane === panes.at(-1)) {
          const thumb = frames[i].querySelector('canvas');
          thumb.getContext('2d').drawImage(scan,0,0,thumb.width,thumb.height);
          thumb.style.opacity = scan.style.opacity;
          if (!scanScope.hidden) frames[i].append(scanScope.cloneNode());
        }
        pane.edges[i] = scan.style.opacity === '0' ? [] : findCutEdges(scan);
        if (pane.edges[i].length) {
          pane.hits++;
          flagged.push(source.name);
        }
        if (frame === i) paintGuides(pane);
      }
      frames[i].removeAttribute('aria-busy');
      if (flagged.length) {
        frames[i].classList.add('cut');
        frames[i].title += ' · Possible cut in '+flagged.join(' and ');
        hits.push(i);
      }
      const complete = ++processed === action.count;
      cuts.disabled = !hits.length;
      let label = complete ? 'No cuts detected' : 'Checking edges…';
      if (action.id === 'after_throw') label = 'Empty after throw';
      if (action.scopeKind === 'sniper') label = 'Scope overlay';
      if (hits.length) label = 'Possible cut · '+hits.length+(hits.length === 1 ? ' frame' : ' frames');
      if (hits.length && panes.length === 2)
        label = panes.map(p => p.source.name+' '+p.hits).join(' · ');
      cuts.querySelector('span').textContent = label;
      if (!complete) scanId = requestAnimationFrame(analyze);
      else {
        scanId = 0;
        strip.setAttribute('aria-busy','false');
      }
    }
    cuts.onclick = () => {
      hits.sort((a,b) => a-b);
      guides(true);
      seek(hits.find(i => i > frame) ?? hits[0]);
    };
    analyze();
  }

  function load(sources, nextView, start, ratio) {
    stop();
    view = nextView;
    // One shared clock and frame index keep both sides locked, even at 2×.
    action = sources.at(-1).action;
    const [w,h] = ratio.split(':').map(Number);
    height = 1080;
    width = Math.round(height*w/h);
    if (sources.length === 2) secondary ??= createPane('candidate-screen');
    else secondary = null;
    panes = sources.map((source, index) => {
      const pane = index ? secondary : primary;
      pane.surface.style.setProperty('--aspect',width/height);
      pane.surface.dataset.ratio = ratio;
      return {...pane, source, edges:[], hits:0};
    });
    $('dimensions').textContent = width+' × '+height;
    let total = 0;
    ends = action.durations.map(ms => total += ms);
    $('scrub').max = total;
    $('play').disabled = action.count === 1;
    frame = -1;
    frames = ends.map((_,i) => {
      const button = document.createElement('button');
      button.title = 'Frame '+(i+1)+' · '+Math.round(action.durations[i])+' ms';
      button.setAttribute('aria-busy','true');
      button.setAttribute('aria-label','Frame '+(i+1));
      const image = canvas();
      image.width = Math.round(96*w/h);
      image.height = 96;
      const label = document.createElement('small');
      label.textContent = pad(i+1);
      button.append(image,label);
      button.onclick = () => seek(i);
      return button;
    });
    strip.replaceChildren(...frames);
    strip.scrollLeft = 0;
    seek(start);
    scanClip(frame);
  }
  $('play').onclick = togglePlay;
  $('prev').onclick = () => seek(frame-1);
  $('next').onclick = () => seek(frame+1);
  $('loop').onclick = () => $('loop').ariaPressed = String($('loop').ariaPressed !== 'true');
  $('guides').onclick = () => guides($('lines').hidden);
  $('scrub').oninput = () => { pause(); seekTime(+$('scrub').value); onSeek(frame); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  return {load, stop, pause, get frame() { return frame; }};
}
