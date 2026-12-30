// Sample light at the eye (also the spectated eye). No framebuffer reads,
// extra lights, gameplay ray targets or changes to exposure of the world.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const contains=(box,p)=>p.x>box.min.x && p.x<box.max.x &&
  p.y>box.min.y && p.y<box.max.y && p.z>box.min.z && p.z<box.max.z;

import {createPainter} from './VintageFinish.js';

export function createEquipmentLighting(G,stats){
  const T=G.THREE;
  const state=stats.equipment={style:'vintage',probes:0,revision:0,propSamples:0,paints:0,
    indoor:false,shaded:false,gain:1,gloss:0,wet:0,keyX:0,keyY:0,tint:[1,1,1]};
  const painter=createPainter(state);
  const sun=new T.Vector3(),key=new T.Vector3(),incident=new T.Vector3();
  const previous=new T.Vector3(Infinity,Infinity,Infinity);
  const lampPoint=new T.Vector3(),axis=new T.Vector3(),toward=new T.Vector3();
  const lampTint=new T.Color(),tint=new T.Color(),smoothTint=new T.Color();
  const local=new T.Vector3(),rotation=new T.Quaternion();
  const fixtures=new Set();
  let boxes,clock=0,nextSample=0,lastPaint=-1,quality;
  let gain=1,gloss=0,wet=0,goal=1,shine=0,damp=0,ambient=1;
  function install(){
    boxes=G.level?.interiorBoxes || [];
    for(const l of G.level?.shedLights||[])if(l?.isLight)fixtures.add(l);
    G.level?.root?.traverse(o=>{
      if((o.isPointLight||o.isSpotLight) && !o.parent?.userData?.flashbangActor &&
        !o.parent?.userData?.flashbangIgnore)fixtures.add(o);
    });
  }
  function blocked(p,direction,distance){
    return G.level?.lightBlocked?.(p,direction,distance) ?? !!G.physics?.raycast?.(p,direction,distance);
  }
  function sample(p,env){
    const light=G.render.sun;
    if(G.render.sunDir)sun.copy(G.render.sunDir).normalize();
    else sun.subVectors(light.position,light.target.position).normalize();
    const indoor=env?.indoor ?? boxes.some(box=>contains(box,p));
    const shade=indoor||sun.y<=0||blocked(p,sun,48);
    const daylight=clamp(G.level?.spriteDaylightAt?.(p) ?? env?.ambientScale ??
      (.23+.77*clamp(light.intensity/2.15)),.12,1.1);
    let best=0,lampDistance=0;
    for(const lamp of fixtures){
      if(!lamp.visible || lamp.intensity<=0 || !lamp.parent)continue;
      lamp.getWorldPosition(lampPoint);
      const d2=p.distanceToSquared(lampPoint);
      const r=Math.min(10,lamp.distance||10);
      if(d2>=r*r)continue;
      let strength=clamp(lamp.intensity/(d2+1.4)*.65)*(1-d2/(r*r));
      toward.subVectors(lampPoint,p).normalize();
      if(lamp.isSpotLight){
        lamp.target.getWorldPosition(axis);
        axis.sub(lampPoint).normalize();
        const cutoff=Math.cos(lamp.angle);
        const inner=Math.cos(lamp.angle*(1-lamp.penumbra));
        strength*=clamp((-toward.dot(axis)-cutoff)/Math.max(.001,inner-cutoff));
      }
      if(strength<=best)continue;
      best=strength;
      lampDistance=Math.sqrt(d2);
      lampTint.copy(lamp.color);
      incident.copy(toward);
    }
    // Test just the dominant source, stopping short of its own housing.
    if(best>0 && lampDistance>.2 && blocked(p,incident,lampDistance-.2))best=0;
    const direct=shade?0:clamp(daylight*light.intensity/2.25);
    const sky=indoor ? .72 : shade ? .845 : 1;
    goal=clamp(Math.pow(daylight,.34)*sky + .14*best,.55,1.035);
    shine=.09+.81*direct+.38*best;
    damp=indoor?0:clamp(G.level?.wetnessAt?.(p) ?? G.render.post?.wet ?? 0);
    key.copy(sun);
    if(best>0)key.lerp(incident,best/(best+direct+.08)).normalize();
    tint.setRGB(.9,.96,1.06).lerp(light.color,.63*direct);
    if(best>0)tint.lerp(lampTint,.48*best);
    // Work in display space for the illustrations. Preserve luminance, constrain
    // the colour shift from saturated practicals and leave the ink blacks intact.
    const luma=Math.max(.15,.213*tint.r+.715*tint.g+.072*tint.b);
    for(const c of ['r','g','b'])tint[c]=clamp(1+(tint[c]/luma-1)*.28,.88,1.12);
    previous.copy(p);
    state.indoor=indoor;state.shaded=shade;
    state.probes++;
  }
  function update(dt,env){
    const camera=G.camera,p=camera.position;
    const delta=clamp(dt||0,0,.1);
    clock+=delta;
    ambient=env?.ambientScale??1;
    const move=p.distanceToSquared(previous);
    const cut=move>36;
    if(cut || clock>=nextSample){
      sample(p,env);
      nextSample=clock+(move>.003 ? .085 : .15);
    }
    const a=cut?1:1-Math.exp(-delta*(goal>gain?7:10));
    gain+=a*(goal-gain);
    gloss+=a*(shine-gloss);
    wet+=a*(damp-wet);
    smoothTint.lerp(tint,a);
    local.copy(key).applyQuaternion(rotation.copy(camera.quaternion).invert());
    const rgb=state.tint;
    // A stationary player does not repaint an HD cell every frame. The
    // unquantized accumulators still converge at the same rate at all FPS.
    const flash=stats.combat?.glow||0;
    const changed=Math.abs((state.flash||0)-flash)>.02 || (!flash&&state.flash);
    if(cut || changed || quality!==G.quality.name || clock-lastPaint>=1/36){
      const dirty=quality!==G.quality.name || Math.abs(rgb[0]-smoothTint.r)>.004 ||
        Math.abs(rgb[1]-smoothTint.g)>.004 || Math.abs(rgb[2]-smoothTint.b)>.004;
      if(dirty||changed||Math.abs(state.gain-gain-.28*flash)>.005||Math.abs(state.gloss-gloss-.35*flash)>.01||
        Math.abs(state.keyX-local.x)>.025||Math.abs(state.keyY-local.y)>.025||
        Math.abs(state.wet-wet)>.02){
        quality=G.quality.name;
        smoothTint.toArray(rgb);
        state.flash=flash;
        rgb[0]+=.15*flash;rgb[2]-=.12*flash;
        state.gain=gain+.28*flash;state.gloss=gloss+.35*flash;state.wet=wet;
        state.keyX=local.x;state.keyY=local.y;
        state.revision++;
        lastPaint=clock;
      }
    }
  }
  function trackProp(mesh,minimum=.49){
    // Drops and thrown items sample their own position, never the viewer's.
    // The objective's live LED and text retain a conservative brightness floor.
    let next=0;
    const p=new T.Vector3();
    const before=mesh.onBeforeRender;
    mesh.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
      before.call(this,renderer,scene,camera,geometry,material,group);
      if(clock<next||!boxes)return;
      next=clock+.22;
      p.setFromMatrixPosition(mesh.matrixWorld);
      p.y+=.17;
      const shaded=boxes.some(b=>contains(b,p));
      const day=clamp(G.level?.spriteDaylightAt?.(p)??ambient);
      const intensity=clamp((shaded ? .70 : 1)*day,minimum,1);
      mesh.material.color.setRGB(intensity,intensity,intensity*(shaded?1.04:1));
      state.propSamples++;
    };
  }
  return {install,update,trackProp,
    get revision(){return state.revision;},
    paint:(...args)=>painter.paint(G.quality.name,...args),
    dispose(){painter.dispose();}
  };
}
