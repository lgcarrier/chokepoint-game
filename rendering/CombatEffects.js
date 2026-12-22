import {finishAtlas, createSurfaceProbe, createProjection, response} from './ImpactSurfaces.js';

export const budgets={
  low:{marks:64,lights:1,density:.30},
  medium:{marks:128,lights:3,density:.65},
  high:{marks:256,lights:6,density:1}
};
// Linear depth in metres. At 50 m even the densest clear weather preserves
// over 97% contrast. Existing map and weather fog own their visibility curve.
const air={harbour:.00235,sandstone:.0026,limestone:.00245,alpine:.0022,frost:.0028,
  marsh:.0032,dusk:.00245,terminal:.0022,tarmac:.00205,kowloon:.003,canopy:.00285,monsoon:.0027};
const clamp=x=>Math.max(0,Math.min(x,1));

// Cull only the new cosmetic particles of a single impact. The host owns
// the free list. Neither tactical smoke nor the tracer pool passes through here.
export function thin(pool,start,density){
  if(density===1)return;
  let next=start,keep=1;
  for(let j=start;j<pool.n;j++){
    const id=pool.order[j];
    if(keep>=1){pool.order[next++]=id;keep--;}
    else pool.free[pool.freeTop++]=id;
    keep+=density;
  }
  pool.n=next;
}

export function createCombatEffects(G,profile,stats){
  const T=G.THREE;
  const info=stats.combat={marks:0,impacts:0,blasts:0,flashes:0,active:0,glow:0,
    surfaces:{},peakLights:0,normalMap:false};
  const point=new T.Vector3(),normal=new T.Vector3(),direction=new T.Vector3();
  const down=new T.Vector3(0,-1,0),probe=new T.Vector3(),botMuzzle=new T.Vector3();
  const scatter=new T.Vector4(),project=createProjection(G);
  const mist=new T.FogExp2(0xb9cbd0,air[profile]);
  let pool=[],marks,lit,add,chips,smoke,storage,limit,findKind;
  let firstLit,firstAdd,firstChip,firstMark,kind,exploding;
  function quality(q){
    const previous=limit;
    limit=budgets[q.name]||budgets.high;
    info.budget=limit;
    if(!marks)return;
    if(previous!==limit && marks.count){
      // Retain the newest entries in chronological order when a live
      // adaptive change resizes the ring, including after wraparound.
      const count=Math.min(marks.count,limit.marks);
      for(const attr of [marks.pos,marks.nor,marks.uv,marks.col,marks.baseA]){
        const array=attr.array||attr, stride=attr.array?4*attr.itemSize:1;
        const old=array.slice();
        array.fill(0);
        for(let j=0;j<count;j++){
          const k=(marks.next-count+j+marks.cap)%marks.cap;
          array.set(old.subarray(k*stride,(k+1)*stride),j*stride);
        }
        if(attr.array)attr.needsUpdate=true;
      }
      info.marks=marks.count=count;marks.next=count%limit.marks;
    }
    marks.cap=limit.marks;
    marks.mesh.geometry.setDrawRange(0,6*marks.cap);
    const mat=marks.mesh.material,nrm=q.name==='low'?null:marks.atlas.nrm;
    if(mat.normalMap!==nrm){mat.normalMap=nrm;mat.needsUpdate=true;}
    info.normalMap=!!nrm;
    let active=0;
    for(const l of pool)if(l.userData.busy&&!l.userData.persistent && ++active>limit.lights)release(l);
  }
  quality(G.quality);

  function bindFX(batch,litMesh,plume,sparks,debris){
    marks=batch;lit=plume;add=sparks;chips=debris;
    const mat=marks.mesh.material;
    mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2;
    mat.normalScale.set(.84,.84);
    quality(G.quality);
    // Light the existing soft smoke lobes from the dominant blast or muzzle.
    // Evaluate at particle centres, preserving their soft depth and opacity.
    smoke=litMesh.material;
    smoke.uniforms.uCombat={value:scatter};
    smoke.vertexShader='uniform vec4 uCombat; varying float vScatter;\n'+smoke.vertexShader.replace(
      'vec3 center = aPos.xyz;',`vec3 center = aPos.xyz;
        vec3 delta = center - uCombat.xyz;
        vScatter = uCombat.w / (1.0 + dot(delta,delta)*.85);`);
    smoke.fragmentShader='varying float vScatter;\n'+smoke.fragmentShader.replace(
      'vec3 col = vCol.rgb * (amb + sun);',
      'vec3 col = vCol.rgb * (amb + sun + vScatter * vec3(1.,.46,.15) * (.35 + thin));');
    storage={sun:smoke.uniforms.uSun.value.clone(),lo:smoke.uniforms.uAmbLo.value.clone(),
      hi:smoke.uniforms.uAmbHi.value.clone()};
  }
  function atmosphere(env){
    const scene=G.scene;
    if(scene.fog && scene.fog!==mist){info.fog='authored';return;}
    scene.fog=mist;
    const horizon=G.render.sky?.material.uniforms.uHorAway?.value;
    if(horizon)mist.color.setRGB(horizon.x??horizon.r,horizon.y??horizon.g,horizon.z??horizon.b);
    else mist.color.setHex(0xc5d0d2).multiplyScalar(env?.ambientScale??1);
    mist.color.multiplyScalar(.73);
    mist.density=air[profile]*(limit===budgets.low?.8:1);
    info.fog=mist.density;
  }
  function install(){
    findKind=createSurfaceProbe(G);
    atmosphere();
    G.events?.on('match:botShot',botShot);
  }
  function begin(p,n,surface,dir){
    firstLit=lit.n;firstAdd=add.n;firstChip=chips.next;firstMark=marks.next;
    point.copy(p);normal.copy(n);direction.copy(dir);
    kind=surface||'concrete';
    if(findKind && point.distanceToSquared(G.camera.position)<40*40)kind=findKind(point,normal,kind);
    exploding=false;
  }
  function blast(p,y,scale){
    probe.copy(p);probe.y=y+.09;
    const floor=G.fxRay?G.fxRay(probe,down,.18):G.physics?.raycast?.(probe,down,.18);
    probe.y=y;
    begin(probe,floor?.normal||normal.set(0,1,0),floor?.surface||'concrete',down);
    if(normal.y<0)normal.negate();
    exploding=true;
    info.blasts++;info.lastScale=scale;
  }
  function finish(){
    if(kind==='enemy'||kind==='water')return;
    const {chip,plume}=response(kind);
    const density=limit.density;
    thin(lit,firstLit,density);
    thin(add,firstAdd,density);
    // Keep fast fragments visually distinct from the much longer shot trails.
    if(exploding)for(let j=firstAdd;j<add.n;j++){
      const k=add.order[j];
      if(add.mode[k]===1)add.stretch[k]*=.52;
    }
    for(let j=firstLit;j<lit.n;j++){
      const k=lit.order[j];
      if(lit.shade[k]>1.5)continue; // emissive fire
      lit.r[k]*=plume[0];lit.g[k]*=plume[1];lit.b[k]*=plume[2];
      if(exploding){
        // Lift and thin the debris plume only. The smoke grenade emits
        // through another API and keeps its original opacity and lifetime.
        lit.a[k]*=.72;
        lit.life[k]*=.84;
        lit.vy[k]+=.36;
      }else{
        // Glancing hits send particles down the face instead of along its normal.
        const d=direction.dot(normal);
        lit.vx[k]+=(direction.x-normal.x*d)*1.45;
        lit.vy[k]+=(direction.y-normal.y*d)*1.45;
        lit.vz[k]+=(direction.z-normal.z*d)*1.45;
      }
    }
    const colors=chips.mesh.instanceColor.array;
    let keep=1;
    for(let j=firstChip;j!==chips.next;j=(j+1)%chips.cap){
      if(keep<1)chips.life[j]=0;
      else {
        keep--;
        for(let c=0;c<3;c++)colors[3*j+c]=exploding?chip[c]*.23:colors[3*j+c]*chip[c];
      }
      keep+=density;
    }
    if(firstMark!==marks.next){
      project(marks,firstMark,point,normal,kind,exploding);
      info.marks=marks.count;
    }
    if(!exploding){
      info.impacts++;
      info.surfaces[kind]=(info.surfaces[kind]||0)+1;
    }
  }
  // Borrow the existing six slots. Preserve the host's persistent fire and
  // flashlight leases. Keeping the light count constant avoids shader churn.
  function bindLights(lights,host){
    pool=lights;
    host.flash=flash;
    host.update=advance;
  }
  function release(light){
    light.intensity=0;light.userData.busy=false;light.userData.ttl=0;
  }
  function flash(p,color=0xffc880,power=30,radius=10,ttl=.06){
    const blast=power>=55;
    const indoors=G.level?.interiorBoxes?.some(b=>p.x>b.min.x&&p.x<b.max.x&&
      p.z>b.min.z&&p.z<b.max.z&&p.y>b.min.y&&p.y<b.max.y);
    // The stock blast has two simultaneous lobes. Merge their short peak
    // and long amber tail into one slot, including on Low.
    let free,weak,active=0;
    for(const l of pool){
      const s=l.userData;
      if(s.persistent)continue;
      if(!s.busy){free??=l;continue;}
      if(blast&&s.blast&&l.position.distanceToSquared(p)<.0001 && ttl>.3){
        s.tail=power;s.ttl=s.dur=ttl;return;
      }
      active++;
      if(!weak || l.intensity<weak.intensity)weak=l;
    }
    const l=active>=limit.lights?weak:free||weak;
    if(!l || (l.userData.busy && l.intensity>power*1.25))return;
    const s=l.userData;
    s.busy=true;s.blast=blast;s.tail=0;
    s.ttl=s.dur=blast?ttl:Math.max(ttl,.062);
    s.peak=power*(blast?.88:indoors?.86:.68);
    l.position.copy(p);l.color.set(color);
    l.distance=Math.min(radius,blast?(indoors?11:19):(indoors?4.8:6.5));
    l.intensity=s.peak;
    info.flashes++;
  }
  function botShot(e){
    if(!e.origin||e.silenced||e.weapon==='combat_knife')return;
    botMuzzle.copy(e.origin);
    if(e.direction)botMuzzle.addScaledVector(e.direction,Math.min(.48,(e.distance??1)*.6));
    flash(botMuzzle,0xffbd78,18,5,.06);
  }
  function advance(dt){
    for(const l of pool){
      const s=l.userData;
      if(!s.busy||s.persistent)continue;
      s.ttl-=dt;
      if(s.ttl<=0){release(l);continue;}
      const age=s.dur-s.ttl;
      if(s.tail){
        l.intensity=(s.peak-s.tail)*Math.exp(-age*38)+s.tail*(s.ttl/s.dur)**2;
        l.color.setRGB(1,.26+.49*Math.exp(-age*24),.06+.36*Math.exp(-age*24));
      }else l.intensity=s.peak*(s.ttl/s.dur)**1.65;
    }
  }
  function update(dt,env){
    atmosphere(env);
    let hot=0,glow=0,active=0;
    scatter.set(0,0,0,0);
    for(const l of pool){
      if(!l.userData.busy||l.userData.persistent)continue;
      active++;
      const p=l.position,d=p.distanceToSquared(G.camera.position);
      const strength=l.intensity/(2+d);
      if(strength>hot){
        hot=strength;scatter.set(p.x,p.y,p.z,Math.min(5,l.intensity*.065));
      }
      // Do not brighten a spectator's weapon across a wall.
      if(d<Math.min(49,l.distance*l.distance) && strength>glow){
        const r=Math.sqrt(d);
        if(r>.9){
          probe.subVectors(p,G.camera.position).normalize();
          if(G.fxRay?G.fxRay(G.camera.position,probe,r-.08):G.physics?.raycast?.(G.camera.position,probe,r-.08))continue;
        }
        glow=strength;
      }
    }
    info.glow=clamp(glow*.062);
    info.active=active;info.peakLights=Math.max(info.peakLights,active);
    if(smoke){
      const u=smoke.uniforms,sun=G.render.sun;
      u.uSun.value.copy(storage.sun).multiplyScalar(clamp(sun.intensity/2.5));
      if(G.render.sunDir)u.uSunDir.value.copy(G.render.sunDir).normalize();
      const ambient=env?.ambientScale??clamp(.42+.58*sun.intensity/2.4);
      u.uAmbLo.value.copy(storage.lo).multiplyScalar(ambient);
      u.uAmbHi.value.copy(storage.hi).multiplyScalar(ambient);
    }
  }
  function reset(){
    for(const l of pool)if(!l.userData.persistent)release(l);
    info.marks=info.active=info.glow=0;
    scatter.set(0,0,0,0);
  }
  function dispose(){
    G.events?.off?.('match:botShot',botShot);
    if(G.scene.fog===mist)G.scene.fog=null;
    reset();
  }
  return {quality,finishAtlas,bindFX,begin,finish,blast,install,bindLights,flash,advance,update,reset,dispose};
}
