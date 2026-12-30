import { VintageAssets } from './atlas.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { crosshairGap, showHipCrosshair } from '../combat/firearms.js';

// The projectile is already in the world at the start of throw recovery.
// Skip the two closed-hand drawings and play the open palm/follow-through
// over the same clock in local and observed first-person views.
export function throwProgress(atlas,progress) {
  const ends = atlas.frameEnds.throw;
  if (!atlas.vintageGunCells || !ends || ends.length <= 2) return progress;
  const release = ends[1]/ends.at(-1);
  return release + (1-release)*Math.max(0,progress);
}

// Drawing a firearm while carrying the bomb still shows the gun's sight.
// Only the operator actually planting or defusing has occupied hands.
export function objectiveItem(actor, objective) {
  if (!actor || !objective || objective.actor !== actor.id) return null;
  if (objective.action === 'plant') return 'c4';
  if (objective.action === 'defuse') return 'defuse';
  return null;
}

// The abort strip mirrors the first poses of the reach. Releasing use
// early must not pull the hands up to working height for a single frame.
export function defuseAbortTime(atlas, prefix, progress) {
  const full = atlas.frameEnds[prefix+'_full'], abort = atlas.frameEnds[prefix+'_abort'];
  const time = progress * full.at(-1);
  for (let i = 0; i < abort.length - 1; i++) {
    if (time < full[i]) return abort[abort.length - 2 - i];
  }
  return 0;
}

// One layout for the local HUD, first-person observers and Frimas.
export function createHipReticle() {
  const element = document.createElement('div');
  element.className = 'h-cross';
  element.hidden = true;
  for (const part of ['t','b','l','r','dot']) {
    const mark = document.createElement('i');
    mark.className = 'c-' + part;
    element.append(mark);
  }
  let previous, gap;
  function update(type, spread, fov, height, sprinting) {
    if (previous !== type) {
      previous = type;
      element.dataset.reticle = type;
      element.hidden = type === 'none';
    }
    if (type !== 'dynamic') return;
    const next = crosshairGap(spread, fov, height, sprinting);
    if (next !== gap) {
      gap = next;
      element.style.setProperty('--spread-gap', gap + 'px');
    }
  }
  return {element, update};
}

export function configureScope(scope, selected, baked) {
  scope.toggleAttribute('data-moretti_twin_40-apex_338', baked && selected === 'apex_338');
  scope.toggleAttribute('data-painted-sniper', baked && (selected === 'bauer_recon' || selected === 'rh_308_auto' || selected === 'kron_550_dmr'));
}

// Front-post corrections in the 216-high HUD artwork, shared across outfits.
// Put the tip just below the aim line. The S-9 has a solid housing in place
// of a rear aperture, so keep its entire top edge below the dot.
const sightOffsets = {
  volk_9x19:[0,.5], rh_45_covert:[-.5,0], kron_p28:[0,1], falcon_50:[1,1], arden_57:[3,3],
  moretti_12g:[4,.75], moretti_auto12:[5.5,-.75], m10_micro:[1,2], bauer_s9:[0,15],
  rh_sub5:[-1,-1], rh_u45:[-.5,.5], arden_r90:[0,-3], sentinel_556:[-2,-2],
  rafale_556:[0,1], kz_47:[3.5,-2.5], kestrel_m4:[0,3], arden_saw249:[0,3],
};

export function alignSight(rect,id,weight,suppressed) {
  const offset = sightOffsets[id];
  if (!offset || !weight) return;
  const unit = rect.h/216 * weight;
  const dx = offset[0]*unit;
  const dy = (suppressed && id==='rh_45_covert' ? -1 : offset[1])*unit;
  // When lifting a sight, enlarge around the center to keep the sleeve
  // against the bottom of the viewport.
  const lift = Math.max(0,-dy);
  const side = lift*rect.w/rect.h;
  rect.x += dx-side;
  rect.y += dy-lift;
  rect.w += 2*side;
  rect.h += 2*lift;
}

// The game selects a pose from its combat clocks. The inspector selects one
// from its timeline. Both send the same logical HUD cell through this renderer.
// The viewport, HUD rectangle and projected sprite bounds are in canvas pixels.
export function createGearRenderer(overlay, operator, diagnostics, lighting) {
  // Offsets on a 384 x 216 HUD. Keep the grip anchored through recoil and reload.
  const paintedRifleOffsets = {
    kz_47:[16,0], kestrel_m4:[24,0], apex_338:[22,0], sentinel_556:[18,0], rafale_556:[16,0],
    kron_552:[12,0], bauer_a77:[20,0], bauer_recon:[14,0], rh_308_auto:[22,0], kron_550_dmr:[20,0], arden_saw249:[28,0]
  };
  const hipOffsets = {
    moretti_twin_40:[0,24], moretti_auto12:[28,18], rh_45_covert:[0,20], moretti_12g:[16,4]
  };
  const paintedRh45CovertOffset = [26,21];
  const ctx = overlay.getContext('2d');
  // Crop from the decoded sheets in software. Sending a full multi-megapixel
  // gun and sleeve atlas to the GPU on a swap can stall the next few frames.
  // Only the small composed pose needs to cross into the accelerated overlay.
  const pose = document.createElement('canvas'), poseCtx = pose.getContext('2d',{willReadFrequently:true});
  let lastFrame, lastSkin, lastAtlas, lastPaint, paintedPixels = 0;
  let firingPose = null;

  return function paintFrame({
    width, height, selected, atlas, key, clip, index, aimWeight = 0,
    showingDefuse = false, objectiveText = '', objectiveLight = null,
    silenced = false, companion, shot, camera, dt = 0, speed = 0, idleAge = 0
  }) {
    const baked = !!key, paintedPistol = !!atlas.paintedPistol;
    const clips = atlas.frames, frames = clips[clip] || clips.idle;
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width; overlay.height = height;
      lastPaint = null;
    }
    const f = frames[index];
    const logicalWidth = atlas.hudSize?.[0] || f.w, logicalHeight = atlas.hudSize?.[1] || f.h;
    const fullWidth = Math.round(height * logicalWidth / logicalHeight);
    // Reserve the sightline during hip actions, including the widest recoil
    // and reload cels. Raised sights use their authored screen-center pivot.
    const firearm = !showingDefuse && Object.hasOwn(CP_WEAPON_DATA.guns,selected);
    const fitWidth = Math.min(width,fullWidth);
    // The defuse cels include both sleeves. Draw them at one operator-relative
    // scale through the entire gesture, including when the brick is farther away.
    const defuseHands = showingDefuse && !!atlas.objectiveOverlay;
    const hipWidth = fitWidth * (firearm || defuseHands ? .80 : 1);
    const offset = paintedPistol && selected === 'rh_45_covert' ? paintedRh45CovertOffset :
      firearm && ((baked && paintedRifleOffsets[selected]) || hipOffsets[key || selected]);
    const offsetScale = fitWidth / 384 * (1-aimWeight);
    // The ballistic_shield and off-hand share one full-screen composition. Keep the glass
    // centered and allow a 4:3 crop before scaling down for narrower displays.
    const paintedBallisticShield = baked && selected === 'ballistic_shield' && !showingDefuse;
    let w = paintedBallisticShield ? Math.min(Math.max(width,fullWidth),Math.round(width*4/3)) :
      Math.round(hipWidth+(fullWidth-hipWidth)*aimWeight);
    let h = Math.round(w * logicalHeight / logicalWidth);
    let x = paintedBallisticShield || showingDefuse || selected === 'c4' || (paintedPistol && selected === 'moretti_twin_40') ? Math.round((width-w)/2) :
      Math.round((width-w)*(1-.5*aimWeight) + (offset ? offset[0]*offsetScale : 0));
    const bob = speed && aimWeight===0 ? Math.round(height/360*Math.min(speed, 4)*Math.sin(idleAge*9)*.45) : 0;
    overlay.toggleAttribute('data-aimed',!showHipCrosshair(aimWeight));
    let y=(paintedBallisticShield && h>height ? Math.round((height-h)/2) : height-h)+Math.abs(bob)+(offset ? Math.round(offset[1]*offsetScale) : 0);
    const dual = paintedPistol && baked && selected === 'moretti_twin_40';
    let margin = dual ? Math.round((width-w)/2*(1-aimWeight)) : 0;
    if (firearm || (paintedBallisticShield && (clip === 'idle' || clip === 'fire'))) {
      const gun = paintedBallisticShield ? companion : selected;
      const base = {x,y,w,h,margin}, viewport = [width,height], size = [logicalWidth,logicalHeight];
      if (aimWeight) alignSight(base,gun,aimWeight,silenced);
      const referenceClip = VintageAssets.restingBarrelClip(clips,silenced,
        gun === 'moretti_twin_40' ? 'fireLeft' : 'fire');
      // The lowered shield and its pistol share one registered pose. The
      // suppressor tip sits behind the shield, so framing from it hides the crosshair.
      const resting = paintedBallisticShield ? base :
        VintageAssets.alignBarrel(base,viewport,size,gun,clips[referenceClip]?.[0]?.muzzle,
          referenceClip,[width/2,height/2],1-aimWeight);
      if (shot?.item === selected && shot.weapon === gun) {
        camera.updateMatrixWorld();
        const hand = dual && ((paintedPistol ? shot.ammo : shot.sequence)%2 ? 'left' : 'right');
        const tip = f.muzzles?.[hand] || f.muzzle;
        const impact = VintageAssets.screenImpact(camera,shot.end,width,height);
        const stage = /^raise/i.test(clip) ? (aimWeight >= .8 ? 'aim' : aimWeight >= .25 ? 'half' : 'fire') : clip;
        const fired = VintageAssets.alignBarrel(base,viewport,size,gun,tip,stage,impact);
        firingPose = {atlas,clip,age:0, x:fired.x-resting.x,y:fired.y-resting.y,
          w:fired.w-resting.w,h:fired.h-resting.h,margin:fired.margin-resting.margin};
      }
      ({x,y,w,h,margin} = resting);
      if (firingPose?.atlas === atlas && firingPose.clip === clip && firingPose.age < .1) {
        const weight = 1-firingPose.age/.1;
        x+=weight*firingPose.x; y+=weight*firingPose.y;
        w+=weight*firingPose.w; h+=weight*firingPose.h; margin+=weight*firingPose.margin;
        firingPose.age+=dt;
      } else firingPose=null;
    }
    const left = Math.round((f.ox || 0)*w/logicalWidth), top = Math.round((f.oy || 0)*h/logicalHeight);
    const right = Math.round(((f.ox || 0)+f.w)*w/logicalWidth), bottom = Math.round(((f.oy || 0)+f.h)*h/logicalHeight);
    const rect=diagnostics.hudRect;
    rect.x=x; rect.y=y; rect.width=w; rect.height=h;
    const dx=x+left, dy=y+top, dw=right-left, dh=bottom-top;
    // Composite at sprite resolution first so filtering keeps hand edges aligned
    // and never samples neighboring cells from a tightly packed atlas.
    const cellKey = [f.x,f.y,f.w,f.h].join(',');
    const hdCell = atlas.vintageCells?.[cellKey];
    const gunCell = clip === 'throw' ? null : atlas.vintageGunCells?.[cellKey];
    const density = atlas.vintageDensity || (hdCell ? hdCell[0][2] / (hdCell[3]-hdCell[1]) : 1);
    const state = diagnostics.vintage;
    state.registered = !!atlas.vintageCells;
    state.activeView = baked ? key : selected;
    state.density = density;
    state.sourceFrames = atlas.vintageSourceFrames || 0;
    state.totalFrames = atlas.vintageTotalFrames || 0;
    state.canvas[0] = width; state.canvas[1] = height;
    const samePose = f === lastFrame && operator.skin === lastSkin && atlas === lastAtlas;
    diagnostics.frame = (showingDefuse ? 'defuse' : selected) + '/' + clip + '/' + index;
    // Keep the registered HD drawing on the canvas between animation frames.
    // Projected positions still update each frame while aiming or walking.
    const split = dual ? Math.max(0, Math.min(f.w, logicalWidth/2-(f.ox || 0))) : null;
    const leftWidth = dual ? Math.round(split*dw/f.w) : 0;
    if (diagnostics.spriteBounds) {
      const bounds = diagnostics.spriteBounds;
      bounds.length = 0;
      if (!dual) bounds.push([dx,dy,dw,dh]);
      else {
        if (split) bounds.push([dx-margin,dy,leftWidth,dh]);
        if (split<f.w) bounds.push([dx+leftWidth+margin,dy,dw-leftWidth,dh]);
      }
    }
    const poseSnapshot = (firearm || selected === 'ballistic_shield')
      ? {item:selected, frame:f, x, y, w, h, logicalWidth, logicalHeight, dx, dy, dw, dh, split, leftWidth, margin, paintedPistol, aimWeight}
      : null;
    const revision = lighting?.revision;
    if (samePose && !atlas.objectiveOverlay && lastPaint && revision===lastPaint.revision &&
        dx===lastPaint.dx && dy===lastPaint.dy && dw===lastPaint.dw && dh===lastPaint.dh && margin===lastPaint.margin) {
      diagnostics.armPixels = paintedPixels;
      return poseSnapshot;
    }
    ctx.clearRect(0,0,width,height);
    lastPaint = {dx,dy,dw,dh,margin,revision};
    if (!samePose) {
      if (pose.width !== density*f.w || pose.height !== density*f.h) {
        pose.width = density*f.w; pose.height = density*f.h;
      } else poseCtx.clearRect(0,0,pose.width,pose.height);
      if (atlas.vintageCells) {
        if (gunCell && atlas.gunImage) {
          const [gs,gx,gy,gr,gb] = gunCell;
          poseCtx.drawImage(atlas.gunImage,...gs,gx*density,gy*density,(gr-gx)*density,(gb-gy)*density);
        }
        if (hdCell) {
          const [source,x,y,right,bottom] = hdCell;
          poseCtx.drawImage(atlas.image,...source,x*density,y*density,(right-x)*density,(bottom-y)*density);
        }
      } else poseCtx.drawImage(atlas.image,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
      paintedPixels = baked ? 0 : operator.paintArms(poseCtx,selected,atlas,f,0,0,f.w,f.h);
      lastFrame = f; lastSkin = operator.skin; lastAtlas = atlas;
    }
    // Light the registered cell only. Sights, counters and the live objective
    // display retain their authored coordinates and display brightness.
    const painted = lighting ? lighting.paint(pose,atlas,f,hdCell,gunCell,density,
      showingDefuse ? 'defuse' : selected) : pose;
    if (dual) {
      // The supplied pair has a transparent center throughout its clips. Keep
      // each cropped wrist on its own screen edge as the aspect ratio changes.
      if (split) ctx.drawImage(painted,0,0,split*density,pose.height,dx-margin,dy,leftWidth,dh);
      if (split<f.w) ctx.drawImage(painted,split*density,0,(f.w-split)*density,pose.height,dx+leftWidth+margin,dy,dw-leftWidth,dh);
    } else ctx.drawImage(painted,dx,dy,dw,dh);
    if (atlas.objectiveOverlay && f.c4 && (objectiveText || objectiveLight)) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w/logicalWidth,h/logicalHeight);
      VintageAssets.drawC4Overlay(ctx, atlas.objectiveOverlay, f.c4, objectiveText, objectiveLight);
      ctx.restore();
      diagnostics.objectiveOverlay = {label:objectiveText, light:objectiveLight};
    }
    diagnostics.armPixels = paintedPixels;
    return poseSnapshot;
  };
}
