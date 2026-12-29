import { openingRoster, openingSheets, imageVersions } from './opening-sheets.js';
import { createViewCache, roundViewBudget } from './view-cache.js';
import { createMotionPages, tileReferences } from './operator-pages.js';

// These tiles deduplicate pixels of finished poses. The crop and all anchors
// still belong to one complete frame, including on steps and weapon swaps.
const tileSize = 16;

function tiledCell(atlas, index, cell) {
  const encoded = atlas.vintageTiles[index];
  if (Array.isArray(encoded)) return encoded;
  const [rect, left, top, right, bottom, [insetX, insetY] = [0,0]] = cell;
  const columns = Math.ceil((rect[2] + insetX) / tileSize);
  const rows = Math.ceil((rect[3] + insetY) / tileSize);
  const {width, height} = atlas.image;
  const data = atob(encoded);
  if (data.length !== columns * rows * 2 || width % tileSize || height % tileSize ||
      !Number.isInteger(insetX) || insetX < 0 || insetX >= tileSize ||
      !Number.isInteger(insetY) || insetY < 0 || insetY >= tileSize)
    throw Error('Invalid operator tile grid at cell ' + index);
  const tiles = new Uint16Array(columns * rows);
  const count = width * height / (tileSize * tileSize);
  for (let i = 0; i < tiles.length; i++) {
    const id = data.charCodeAt(i*2) | (data.charCodeAt(i*2+1) << 8);
    if (id > count) throw Error('Invalid operator tile ' + id + ' at cell ' + index);
    tiles[i] = id;
  }
  // Decode just the visited poses, without writing into a shared manifest.
  return atlas.vintageTiles[index] = [rect, left, top, right, bottom, {tiles, insetX, insetY}];
}

function drawTiles(ctx, image, w, h, {insetX, insetY}, tiles) {
  const stride = image.width / tileSize;
  const columns = Math.ceil((w + insetX) / tileSize);
  let i = 0;
  for (let y = -insetY; y < h; y += tileSize) {
    const dy = Math.max(0,y), height = Math.min(h, y + tileSize) - dy;
    const end = i + columns;
    for (let x = -insetX; i < end;) {
      const id = tiles[i];
      if (!id) { i++; x += tileSize; continue; }
      const col = (id - 1) % stride, row = Math.floor((id - 1) / stride);
      // Merge adjacent tiles without wrapping either the source or target row.
      let run = 1;
      while (i + run < end && col + run < stride && tiles[i+run] === id + run) run++;
      const dx = Math.max(0,x), width = Math.min(w, x + run * tileSize) - dx;
      ctx.drawImage(image, col * tileSize + dx - x, row * tileSize + dy - y,
        width, height, dx, dy, width, height);
      x += run * tileSize;
      i += run;
    }
  }
}

// Hostage and defusal maps share operator art and request their own roster.
export function createVintageAssets(root, revision) {
  const vintageRoot = new URL(root ?? 'assets/vintage/', location.href);
  const production = root == null;
  if (!vintageRoot.pathname.endsWith('/')) vintageRoot.pathname += '/';
  // A separately mounted build owns all its images, metadata and caches.
  // Resolve shared layers relative to each manifest, but never let a manifest
  // redirect a load to the game's root or another site.
  function assetURL(path, base = vintageRoot) {
    const url = new URL(path, base);
    if (!production) {
      if (!url.href.startsWith(vintageRoot.href) || /[%?#]/.test(url.href.slice(vintageRoot.href.length)))
        throw Error('Invalid sprite path outside the selected build');
      if (revision) url.searchParams.set('v',revision);
    }
    return url;
  }
  const params = new URL(location.href).searchParams;
  const networkMatch = params.has('localMatch');
  const equipment = ['combat_knife','frag_grenade','stun_grenade','smoke_grenade','ballistic_shield','ballistic_vest','vest_helmet','defusal_kit','nvg'];
  const cache = new Map();
  // Rise per horizontal pixel along the illustrated bore, measured on the
  // hip and three-quarter firing keys. All outfits share the gun drawing.
  const barrelSlopes = {
    kz_47:[.33,.53], kestrel_m4:[.31,.65], apex_338:[.59,.60], sentinel_556:[.34,.52],
    rafale_556:[.32,.39], kron_552:[.30,.46], bauer_a77:[.30,.44], bauer_recon:[.45,.45],
    rh_308_auto:[.37,.66], kron_550_dmr:[.41,.50], arden_saw249:[.36,.42],
    m10_micro:[.26,.44], bauer_s9:[.30,.46], rh_sub5:[.29,.50], rh_u45:[.33,.48],
    arden_r90:[.30,.43], moretti_12g:[.45,.59], moretti_auto12:[.38,.53],
    arden_57:[.31,.42], falcon_50:[.40,.51], kron_p28:[.32,.40],
    rh_45_covert:[.30,.33], volk_9x19:[.40,.51], moretti_twin_40:[.36,.47],
  };

  function restingBarrelClip(frames, suppressed, fireClip = 'fire') {
    // Hold the first idle cel as the reference throughout breathing and recoil.
    const idle = suppressed && frames.idleSuppressed ? 'idleSuppressed' : 'idle';
    if (frames[idle]?.[0]?.muzzle) return idle;
    return suppressed && frames.fireSuppressed ? 'fireSuppressed' : fireClip;
  }

  // Move the drawing onto the line through the projected hit. Scale about
  // the new muzzle only if the move would expose a previously cropped edge.
  function alignBarrel(rect, viewport, hudSize, weapon, anchor, clip, target, weight = 1) {
    const slopes = barrelSlopes[weapon];
    if (!slopes || !anchor || !weight) return rect;
    const [cw,ch] = viewport, [hw,hh] = hudSize;
    const {x,y,w,h,margin} = rect;
    const dual = weapon === 'moretti_twin_40';
    const side = dual && anchor[0] < hw/2 ? -1 : 1;
    const mx = x + w*anchor[0]/hw + side*margin, my = y + h*anchor[1]/hh;
    const [tx,ty] = target;
    const frontal = /^(aim|almost)/i.test(clip);
    // The Apex barrel rises more steeply in its recoil drawing than at rest.
    const hipSlope = clip === 'idle' && weapon === 'apex_338' ? .35 : slopes[0];
    const slope = frontal && dual ? (/^aim/i.test(clip) ? 1.38 : .53) : /^half/i.test(clip) ? slopes[1] : hipSlope;
    const gap = Math.max(16*w/hw, (mx-cw/2)*side);
    const aimX = frontal && !dual ? tx : tx + side*gap;
    const aimY = frontal && !dual ? ty + h/hh : ty + gap*slope;
    const moveX = (aimX-mx)*weight, moveY = (aimY-my)*weight;
    const tipX = mx+moveX, tipY = my+moveY;
    let scale = Math.max(1, (ch-tipY)/Math.max(1,y+h-my));
    if (x+w+margin >= cw-1) scale = Math.max(scale, (cw-tipX)/Math.max(1,x+w+margin-mx));
    if (x-margin <= 1) scale = Math.max(scale, tipX/Math.max(1,mx-x+margin));
    return {x:tipX+(x-mx)*scale, y:tipY+(y-my)*scale, w:w*scale, h:h*scale, margin:margin*scale};
  }

  function screenImpact(camera, end, width, height) {
    const center = [width/2,height/2];
    const p = end?.clone().applyMatrix4(camera.matrixWorldInverse);
    if (!p || p.z >= -camera.near) return center;
    p.applyMatrix4(camera.projectionMatrix);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return center;
    return [(1+p.x)*width/2,(1-p.y)*height/2];
  }
  const gaitSheets = new Map();
  const budget = production ? roundViewBudget(globalThis.navigator?.deviceMemory <= 4) : undefined;
  const views = createViewCache(vintageRoot, read, budget, assetURL);
  const recentViews = new Map();
  const pages = createMotionPages(assetURL, read,
    (url, signal) => movementImage(url, {premultiplyAlpha:'none', colorSpaceConversion:'none'}, signal));
  let rosterRequest, c4OverlayRequest;

  async function read(url, signal) {
    const packed = production && openingSheets[url.href.slice(vintageRoot.href.length)];
    if (packed) return packed;
    const response = await fetch(url,{signal});
    if (!response.ok) throw new Error('Missing sprite: ' + url.pathname);
    return response.json();
  }

  // A content change gets a fresh URL even when the user reloads the same
  // mission. Only pre-indexed, public game artwork can skip revalidation.
  function fetchSheet(url, signal) {
    const version = production && imageVersions[url.href.slice(vintageRoot.href.length)];
    if (!version) return fetch(url,{signal});
    const source = new URL(url);
    source.searchParams.set('art',version);
    // Private guest servers may require a fresh grant even on a cache hit.
    return fetch(source,{signal, cache:networkMatch ? 'default' : 'force-cache'});
  }

  function getRoster() {
    rosterRequest ??= read(assetURL('roster.json')).catch(error => { rosterRequest = null; throw error; });
    return rosterRequest;
  }
  async function imageFrom(url, signal) {
    signal?.throwIfAborted?.();
    const image = new Image();
    const cancel = () => image.removeAttribute('src');
    signal?.addEventListener('abort', cancel, {once:true});
    image.src = url.href;
    try { await image.decode(); }
    catch { throw Error('Cannot load sprite: ' + url.pathname); }
    finally { signal?.removeEventListener('abort', cancel); }
    return image;
  }

  // Keep a bounded set of compressed paintings. These use the same versioned
  // URLs as loadHeldActor, including the Sites worker's manifest overrides.
  const packedActors = new Map();
  const packedLimit = globalThis.navigator?.deviceMemory <= 4 ? 12 : 60;
  let packedBytes = 0;
  async function prefetchHeld(key, signal) {
    const url = assetURL('roster/' + key + '.json');
    if (packedActors.has(url.href) || cache.has(url.href)) return;
    const meta = await read(url, signal);
    if (meta.image !== key + '.webp') throw Error('Unexpected operator sheet ' + key);
    const response = await fetchSheet(assetURL(meta.image, url), signal);
    if (!response.ok) throw Error('Missing operator sheet ' + key);
    const blob = await response.blob();
    if (signal?.aborted || packedActors.has(url.href) || cache.has(url.href)) return;
    packedActors.set(url.href, {meta, blob});
    packedBytes += blob.size;
    while (packedBytes > packedLimit * 1024 ** 2) forgetPacked(packedActors.keys().next().value);
  }
  function forgetPacked(name) {
    const previous = packedActors.get(name);
    if (previous) {
      packedBytes -= previous.blob.size;
      packedActors.delete(name);
    }
  }

  async function actorTexture(T, url, signal, packed) {
    if (!window.createImageBitmap) {
      if (!signal) return new T.TextureLoader().loadAsync(url.href);
      const texture = new T.Texture(await imageFrom(url, signal));
      texture.needsUpdate = true;
      return texture;
    }
    let blob = packed?.blob;
    if (!blob) {
      const response = await fetchSheet(url, signal);
      if (!response.ok) throw new Error('Missing actor illustration: ' + url.pathname);
      blob = await response.blob();
    }
    signal?.throwIfAborted?.();
    // Decode the packed sheet before exposing the material to the live renderer.
    const bitmap = await createImageBitmap(blob, {premultiplyAlpha:'none', colorSpaceConversion:'none'});
    const texture = new T.Texture(bitmap);
    texture.flipY = false;
    texture.userData.sourceURL = url.href;
    texture.needsUpdate = true;
    return texture;
  }

  function loadC4Overlay() {
    const url = assetURL('ui/c4-overlay.json');
    c4OverlayRequest ??= read(url).then(async ({ glyphs, led }) => {
      const sources = [assetURL(glyphs.image, url), assetURL(led.image, url)];
      const [glyphImage, ledImage] = await Promise.all(sources.map(url => imageFrom(url)));
      return {glyphs, led, glyphImage, ledImage};
    }).catch(error => { c4OverlayRequest = null; throw error; });
    return c4OverlayRequest;
  }

  function formatC4Timer(seconds) {
    const remaining = Math.max(0, seconds);
    const pad = n => String(n).padStart(2, '0');
    if (remaining < 10) {
      const tenths = Math.floor(remaining * 10);
      return pad(Math.floor(tenths / 10)) + '.' + tenths % 10;
    }
    const whole = Math.ceil(remaining);
    return pad(Math.floor(whole / 60)) + ':' + pad(whole % 60);
  }

  function drawC4Overlay(ctx, overlay, anchor, label, light) {
    const {glyphs, led, glyphImage, ledImage} = overlay;
    if (anchor.display && label) {
      const [width, height] = glyphs.displaySpace;
      const advance = char => char === '.' || char === ':' ? glyphs.separatorAdvance : glyphs.digitAdvance;
      let x = width - glyphs.rightMargin - Array.from(label).reduce((sum, char) => sum + advance(char), 0);
      const drawGlyph = char => {
        const [sx, sy, sw, sh] = glyphs.rects[char];
        ctx.drawImage(glyphImage, sx, sy, sw, sh, x - 2 / glyphs.scale, 0, sw / glyphs.scale, sh / glyphs.scale);
      };
      ctx.save();
      ctx.transform(...anchor.display);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      for (const char of label) {
        if (char !== '.' && char !== ':') drawGlyph('ghost');
        drawGlyph(char);
        x += advance(char);
      }
      ctx.restore();
    }
    if (anchor.led && led.rects[light]) {
      const [x, y, radius] = anchor.led;
      const [sx, sy, sw, sh] = led.rects[light];
      const w = sw * radius / led.coreRadius, h = sh * radius / led.coreRadius;
      ctx.drawImage(ledImage, sx, sy, sw, sh, x - w / 2, y - h / 2, w, h);
    }
  }

  // Chrome may discard an HTMLImageElement's decoded pixels before the first
  // moving frame. Keep the decoded sheet itself as the canvas drawing source.
  async function movementImage(url, options, signal) {
    if (window.createImageBitmap) {
      const response = await fetchSheet(url, signal);
      if (!response.ok) throw Error('Missing movement sheet: ' + url.pathname);
      const blob = await response.blob();
      signal?.throwIfAborted?.();
      try { return await window.createImageBitmap(blob, options); }
      catch { /* Some browsers support the image format only on <img>. */ }
    }
    return imageFrom(url, signal);
  }

  async function readGaitSheet(key) {
    const url = assetURL(key+'.json');
    const sheet = await read(url);
    const src = assetURL(sheet.image,url);
    return {...sheet, src:src.href, image:await movementImage(src)};
  }

  function loadLegs(key) {
    if (!gaitSheets.has(key)) {
      gaitSheets.set(key, readGaitSheet(key).catch(error => { gaitSheets.delete(key); throw error; }));
    }
    return gaitSheets.get(key);
  }

  async function loadActorGait({legs: legKey, upper: topKey}, grid) {
    // The legs are shared by an outfit. The upper belongs to one held sheet
    // and must be collectable with that sheet when the weapon changes.
    const [legs, upper] = await Promise.all([loadLegs(legKey),readGaitSheet(topKey)]);
    const actions = {...grid.actions}, rows = [], satchelAnchors = [];
    for (const [name, tops] of Object.entries(upper.frames)) {
      const gait = name.replace(/^raised([A-Z])/, (_, c) => c.toLowerCase());
      const phases = legs.frames[gait];
      const offsets = legs.upperOffsets[gait];
      const action = {row:grid.rows+rows.length, count:phases.length, fps:{walk:12,run:15,crouchWalk:10}[gait]};
      // Separate pickup props share the hand painted on the neutral upper.
      // Contacts use logical cell pixels, while layer offsets are at 2x.
      const grips = upper.grips?.[name];
      if (grips) action.contacts = offsets.map(dy => grips.map(([x,y]) => [[x, y + dy/2]]));
      actions[name] = action;
      const crowns = upper.satchelAnchors?.[name];
      phases.forEach((feet, phase) => {
        const dy = offsets[phase];
        rows.push({feet,tops,dy});
        if (crowns) satchelAnchors.push(...crowns.map(([x,y]) => [x, y + dy/2]));
      });
    }
    return {legs:legs.image, upper:upper.image, legURL:legs.src, upperURL:upper.src, rows, satchelAnchors, start:grid.rows,
      grid:{...grid, rows:grid.rows+rows.length, actions}};
  }

  function actorCell(atlas, row, column) {
    const g = atlas.frames;
    const gaitRow = atlas.gait?.rows[row - atlas.gait.start];
    if (gaitRow) {
      // Both sheets store native 2x offsets from the operator's center line.
      const foot = gaitRow.feet[column], top = gaitRow.tops[column], dy = gaitRow.dy;
      const left = Math.min(foot[4],top[4]), y = Math.min(foot[5],top[5]+dy);
      const right = Math.max(foot[4]+foot[2],top[4]+top[2]);
      const bottom = Math.max(foot[5]+foot[3],top[5]+dy+top[3]);
      return [[0,0,right-left,bottom-y], (g.cellWidth+left)/2,y/2,(g.cellWidth+right)/2,bottom/2,
        {foot, top, dx:-left, dy:-y, rise:dy}];
    }
    const index = row * g.columns + column;
    const cell = atlas.vintageCells[index];
    if (atlas.vintageTiles && cell) return tiledCell(atlas, index, cell);
    // Unused columns in the rear-pistol row are transparent in the source.
    return cell || [[0,0,1,1],0,0,1,1];
  }

  function createActorSurface(T) {
    // Keep one small GPU texture per actor. A new pose only uploads its own
    // pixels, even when the artist's sheet contains thousands of other cells.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.minFilter = texture.magFilter = T.LinearFilter;
    texture.generateMipmaps = false;
    function draw(atlas, rect, layers) {
      const [, , w, h] = rect;
      if (w > canvas.width || h > canvas.height) {
        texture.dispose();
        canvas.width = canvas.height = 2 ** Math.ceil(Math.log2(Math.max(w,h)));
      }
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const gait = layers?.foot && atlas.gait;
      ctx.imageSmoothingEnabled = !layers?.tiles;
      if (layers?.tiles) {
        drawTiles(ctx, atlas.image, w, h, layers, layers.tiles);
        // Extra tiles occupy only the holes left in the base drawing.
        // Write both passes directly into the actor's existing canvas.
        if (layers.extra) drawTiles(ctx, layers.extra.image, w, h, layers, layers.over);
      } else if (gait) {
        const {foot, top, dx, dy, rise} = layers;
        ctx.drawImage(atlas.gait.legs,foot[0],foot[1],foot[2],foot[3],foot[4]+dx,foot[5]+dy,foot[2],foot[3]);
        ctx.drawImage(atlas.gait.upper,top[0],top[1],top[2],top[3],top[4]+dx,top[5]+dy+rise,top[2],top[3]);
      } else {
        ctx.drawImage(atlas.image,...rect,0,0,w,h);
      }
      texture.userData.sourceURL = gait ? gait.upperURL : atlas.texture.userData.sourceURL || atlas.image.src;
      texture.userData.motionSourceURL = layers?.extra?.src ?? null;
      texture.userData.legSourceURL = gait ? gait.legURL : null;
      texture.needsUpdate = true;
    }
    return {texture,canvas,draw};
  }

  function applyActorFrame(mesh, atlas, row, column, surface) {
    const g = atlas.frames;
    const [rect, x, y, right, bottom, layers] = actorCell(atlas,row,column);
    const [x0, y0, width, height] = rect;
    if (surface) surface.draw(atlas,rect,layers);
    const image = surface ? surface.canvas : atlas.image;
    const sx = surface ? 0 : x0, sy = surface ? 0 : y0;
    const tl = (sx+.5)/image.width, tr = (sx+width-.5)/image.width;
    const tt = 1-(sy+.5)/image.height, tb = 1-(sy+height-.5)/image.height;
    const {uv, position} = mesh.geometry.attributes;
    uv.setXY(0,tl,tt); uv.setXY(1,tr,tt); uv.setXY(2,tl,tb); uv.setXY(3,tr,tb);
    uv.needsUpdate = true;
    const left = x/g.cellWidth-.5, end = right/g.cellWidth-.5;
    const top = .5-y/g.cellHeight, floor = .5-bottom/g.cellHeight;
    position.setXY(0,left,top); position.setXY(1,end,top);
    position.setXY(2,left,floor); position.setXY(3,end,floor);
    position.needsUpdate = true;
    // Every crop fits inside the original quad, including future poses.
    if (!mesh.geometry.boundingSphere) {
      mesh.geometry.computeBoundingSphere();
      mesh.geometry.boundingSphere.center.set(0,0,0);
      mesh.geometry.boundingSphere.radius = Math.SQRT1_2;
    }
  }

  // Each sheet carries its own animation data and links to the shared layers
  // it needs. Actor grids and first-person clips use logical drawing coordinates.
  function load(T, key, view = false, signal) {
    const url = assetURL(key + '.json');
    if (!cache.has(url.href)) {
      const packed = !view && packedActors.get(url.href);
      const promise = (packed ? Promise.resolve(packed.meta) :
        view || !production ? views.metadata(key,signal) : read(url,signal)).then(async meta => {
        const {grid, clips, hudSize, frameDurationsMs, c4Overlay, codeEntry, locomotion} = meta;
        const image = assetURL(meta.image, url);
        const armMask = meta.arms && assetURL(meta.arms, url);
        const gunLayer = meta.gunLayer && assetURL(meta.gunLayer, url);
        const [texture, arms, objectiveOverlay, gait, gunImage] = await Promise.all([
          grid ? actorTexture(T, image, signal, packed) : view && window.createImageBitmap
            ? views.decode(image,signal).then(bitmap => new T.Texture(bitmap))
            : new T.TextureLoader().loadAsync(image.href),
          armMask ? imageFrom(armMask) : null,
          c4Overlay ? loadC4Overlay() : null,
          locomotion ? loadActorGait(locomotion, grid) : null,
          gunLayer ? views.decode(gunLayer,signal) : null
        ]);
        texture.colorSpace = T.SRGBColorSpace;
        texture.minFilter = texture.magFilter = T.LinearFilter;
        texture.generateMipmaps = false;
        if (arms && (arms.width !== texture.image.width || arms.height !== texture.image.height))
          throw Error('Misregistered first-person arm matte for ' + key);
        const frameEnds = {};
        for (const [clip, durations] of Object.entries(frameDurationsMs || {})) {
          let end = 0;
          frameEnds[clip] = durations.map(ms => (end += ms / 1000));
        }
        return {
          texture, image: texture.image, gunImage, arms,
          frames: gait?.grid || grid || clips, gait, hudSize, frameEnds, objectiveOverlay, codeEntry,
          vintageCells: meta.frames, vintageTiles: tileReferences(meta.tiles), actorImage: meta.image,
          vintageGunCells: meta.gunFrames, vintageDensity: meta.density,
          satchelAnchors: meta.satchelAnchors?.concat(gait?.satchelAnchors || []),
          vintageSourceFrames: meta.sourceMatches, vintageTotalFrames: meta.cells
        };
      }).catch(error => {
        cache.delete(url.href);
        if (packed && !signal?.aborted) forgetPacked(url.href);
        throw error;
      });
      cache.set(url.href, promise);
    }
    return cache.get(url.href);
  }

  async function loadRoster(T, includeHostages, includeHeldItems = false, npcSkins = []) {
    const roster = await getRoster();
    const entries = openingRoster(roster).filter(([skin]) =>
      includeHeldItems || roster.OPS.includes(skin) || roster.MRC.includes(skin));
    const starters = entries.map(([name]) => name).filter(isHeldItem);
    if (includeHostages) for (const name of roster.hostages)
      entries.push([name, roster.aliases[name] || 'roster/' + name]);
    for (const skin of new Set(npcSkins)) {
      if (!Object.hasOwn(roster.vintageNPCs, skin)) throw Error('Unknown Vintage NPC: ' + skin);
      entries.push([skin, 'roster/' + skin]);
    }
    const atlases = await Promise.all(entries.map(async ([name, path]) =>
      [name, liveHeld.get(name)?.atlas ?? await load(T, path)]));
    return {roster, atlases: Object.fromEntries(atlases), starters};
  }

  // The renderer and an observer can share a decoded sheet. Keep the current
  // loadouts plus two recent swaps across both. Unarmed fallbacks, including
  // any base alias, stay ready even when every weapon changes at once.
  const liveHeld = new Map(), spareHeld = new Map();
  function isHeldItem(key) {
    return key.includes('-') && !key.endsWith('-unarmed');
  }
  function spare(key, atlas) {
    spareHeld.delete(key);
    spareHeld.set(key, atlas);
    if (spareHeld.size > 2) {
      const oldest = spareHeld.keys().next().value;
      pages.drop(spareHeld.get(oldest));
      spareHeld.delete(oldest);
      // Drop references, never close an image a third-party caller may own.
      cache.delete(assetURL('roster/' + oldest + '.json').href);
    }
  }
  function retainHeldActor(key, atlas = spareHeld.get(key)) {
    const current = liveHeld.get(key);
    if (current) {
      current.users++;
      current.atlas ??= atlas;
      return current.atlas;
    }
    // Reserve a slot before requesting a visible item. Several concurrent
    // decodes can finish in one frame without displacing the recent swaps.
    spareHeld.delete(key);
    liveHeld.set(key, {users:1, atlas});
    return atlas;
  }
  function releaseHeldActor(key) {
    const current = liveHeld.get(key);
    if (--current.users) return;
    liveHeld.delete(key);
    if (current.atlas) spare(key, current.atlas);
  }
  const loadVintageNPC = (T, key, signal) => load(T, 'roster/' + key, false, signal);
  async function loadHeldActor(T, key, signal) {
    const ready = liveHeld.get(key)?.atlas;
    if (ready) return ready;
    const alias = production && !key.includes('-') && (await getRoster()).aliases?.[key];
    const atlas = await load(T, alias || 'roster/' + key, false, signal);
    // A network warm-up, late response or inspector load may have no owner.
    const current = liveHeld.get(key);
    if (current) current.atlas = atlas;
    else if (isHeldItem(key)) spare(key, atlas);
    return atlas;
  }

  async function loadItem(T, id) {
    // Legacy practice fallback for a skin without a painted charge.
    if (id === 'c4') return load(T, 'practice/c4');
    throw Error('No first-person view for ' + id);
  }
  const operatorImage = id => imageFrom(assetURL('uniforms/' + id + '.png'));
  const scopeImage = id => imageFrom(assetURL('ui/' + (id === 'apex_338' ? 'apex_338' : 'rifle') + '-scope.png'));
  const vintagePropURL = id => assetURL('props/' + id + '.webp').href;
  function iconURL(key) {
    return vintagePropURL(key.startsWith('ballistic_shield_') ? 'ballistic_shield' : key);
  }
  const outfits = {c_squadron:'original', free_rifles:'A', gi_7:'B', jackal_crew:'C', sonder_9:'sonder_9', cold_front:'cold_front', navtac:'navtac', red_cell:'red_cell', vip:'vip'};
  const pistols = new Set(['volk_9x19','rh_45_covert','kron_p28','falcon_50','arden_57','moretti_twin_40']);
  const smgShotguns = new Set(['moretti_12g','moretti_auto12','m10_micro','bauer_s9','rh_sub5','rh_u45','arden_r90']);
  const deliveredRifles = new Set(['sentinel_556','rafale_556','kron_552','bauer_a77','bauer_recon','rh_308_auto','kron_550_dmr','arden_saw249']);
  const paintedEquipment = new Set(['combat_knife','frag_grenade','stun_grenade','smoke_grenade']);
  const ballisticShieldCompanions = new Set(['volk_9x19','rh_45_covert','kron_p28','falcon_50','arden_57','combat_knife']);
  function ballisticShieldView(skin, companion, suppressed = false) {
    if (outfits[skin] && ballisticShieldCompanions.has(companion))
      return 'equipment/'+skin+'/ballistic_shield_'+companion+(companion === 'rh_45_covert' && suppressed ? '_suppressed' : '');
    return null;
  }
  function viewKey(skin, id, team, companion = 'kron_p28', suppressed = false) {
    if (id === 'ballistic_shield') return ballisticShieldView(skin, companion, suppressed);
    if (pistols.has(id) && outfits[skin]) return 'pistols/'+outfits[skin]+'/'+id;
    if (smgShotguns.has(id) && outfits[skin]) return 'smg-shotguns/'+outfits[skin]+'/'+id;
    if (outfits[skin] && (deliveredRifles.has(id) || ['kestrel_m4','kz_47','apex_338'].includes(id))) return skin+'/'+id;
    // Practice supports every uniform. Match rules decide who can plant or defuse.
    if (id === 'c4' && outfits[skin]) return 'equipment/'+skin+'/c4';
    // The practice VIP has no team. Only an explicit inspector variant
    // should select the original eight sheets.
    if (id === 'defuse' && outfits[skin]) return 'equipment/'+skin+'/defuse-c4';
    if (id === 'defuse_training' && skin !== 'vip' && outfits[skin]) return 'equipment/'+skin+'/defuse';
    if (skin === 'vip') return ['combat_knife','frag_grenade','stun_grenade','smoke_grenade'].includes(id) ? 'equipment/vip/'+id : null;
    if (paintedEquipment.has(id) && outfits[skin]) return 'equipment/'+skin+'/'+id;
    return null;
  }
  function releaseView(key, atlas) {
    // A spectator or a renderer may still be using the same bitmap. Only
    // drop our reference, and never evict a newer load for the same key.
    if (recentViews.get(key) !== atlas) return;
    recentViews.delete(key);
    cache.delete(assetURL(key + '.json').href);
  }
  async function loadView(T, id, key, signal) {
    const atlas = await load(T,key,true,signal);
    const paintedPistol = pistols.has(id);
    atlas.paintedPistol = paintedPistol;
    atlas.useReloadProgress = paintedPistol || deliveredRifles.has(id);
    recentViews.delete(key);
    recentViews.set(key,atlas);
    if (recentViews.size > 2) releaseView(...recentViews.entries().next().value);
    return atlas;
  }
  return {getRoster, vintagePropURL, actorCell, createActorSurface, applyActorFrame, operatorImage, loadRoster, loadHeldActor, loadItem, loadView, releaseView, prefetchView:views.prefetch, viewMetadata:views.metadata, viewKey, ballisticShieldView, iconURL, equipment, restingBarrelClip, alignBarrel, screenImpact,
    streamOperatorPages:production, motion:pages.motion, atlasBytes:pages.atlasBytes,
    retainMotion:pages.retainMotion, releaseMotion:pages.releaseMotion, cancelMotion:pages.cancelMotion,
    retainHeldActor, releaseHeldActor, prefetchHeld, loadVintageNPC, loadC4Overlay, drawC4Overlay, formatC4Timer, scopeImage};
}

export const VintageAssets = createVintageAssets();
