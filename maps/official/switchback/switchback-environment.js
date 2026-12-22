import { Mn, Pr, en, skySource } from '../../../engine/world.js';

// Warm raking light from the west separates the firs from the east cliff.
function switchbackConfigure() {
  Mn.dir.set(-.62,.54,.57).normalize();Mn.color.set(0xffe1ba);Mn.intensity=5.21;
  en.zenith.set(0x5796cb);en.horizon.set(0xffdfb3);en.horizonAway.set(0xc1d2da);en.fog.set(0xb7c9d6);
  for(const preset of Object.values(Pr))preset.rain=0;
  skySource.fragment=`precision highp float;
    varying vec3 vDir;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    uniform float uEnv;
    float sbHash(vec2 p){
      vec3 f=fract(p.xyx*vec3(.1031,.11369,.13787));
      f+=dot(f,f.yzx+19.19);return fract((f.x+f.y)*f.z);
    }
    float sbVapor(vec2 p){
      vec2 cell=floor(p),t=fract(p);t=t*t*(3.-2.*t);
      return mix(mix(sbHash(cell),sbHash(cell+vec2(1.,0.)),t.x),
        mix(sbHash(cell+vec2(0.,1.)),sbHash(cell+1.),t.x),t.y);
    }
    void main(){
      vec3 d=normalize(vDir);float sun=max(0.,dot(d,uSunDir));
      float az=.5+.5*dot(normalize(d.xz+vec2(.00001)),normalize(uSunDir.xz));
      vec3 sky=mix(mix(uHorAway,uHor,pow(az,2.)),uZen,pow(max(0.,d.y),.52));
      vec2 p=d.xz/(.14+max(0.,d.y))*vec2(2.24,3.8);
      float n=.52*sbVapor(p)+.25*sbVapor(p*2.11)+.13*sbVapor(p*4.35)
             +.066*sbVapor(p*9.1)+.034*sbVapor(p*18.5);
      float cover=smoothstep(.468,.73,n)*smoothstep(.035,.24,d.y);
      sky=mix(sky,mix(vec3(1.21,1.28,1.36),vec3(1.7,1.45,1.12),az),cover*.85);
      sky+=uSunCol*(.07*pow(sun,12.)+.22*pow(sun,112.)+(1.-uEnv)*9.*smoothstep(.99988,.99997,sun));
      gl_FragColor=vec4(sky,1.);
    }`;
}
function switchbackGround(G) {
  return {stub:false,kind:'alpine',wetnessAt:()=>0,isPuddle:()=>false,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'dirt',
    update(){G.render.post.wet=0;G.mats.uniforms.wet.value=0;}};
}
function switchbackBackdrop(G) {
  const T=G.THREE,root=new T.Group();
  root.name='switchback-alpine-valley';G.scene.add(root);
  const positions=[],colors=[],indices=[];
  function vertex(x,y,z,color) {
    const i=positions.length/3;
    positions.push(x,y,z);colors.push(color.r,color.g,color.b);
    return i;
  }
  // Three continuous valleys with different ridge lines. The nearest skirt
  // extends under the playable escarpment so the horizon has no exposed seam.
  for(let layer=0;layer<3;layer++){
    const rings=14,segments=360,offset=positions.length/3;
    const near=[55,112,183][layer],far=[155,222,310][layer];
    for(let ring=0;ring<=rings;ring++)for(let i=0;i<=segments;i++){
      const a=2*Math.PI*(i%segments)/segments,u=ring/rings;
      const peak=.56+.24*Math.sin(4*a+.9*layer)+.19*Math.cos(9*a+1.1*layer)+.07*Math.sin(19*a+.6*layer);
      const north=(1-Math.sin(a))/2,crest=(.72+.08*Math.cos(a*7+.4*layer));
      const profile=Math.max(0,1-Math.abs(u-crest)/(u<crest?crest:1-crest));
      const r=near+(far-near)*u+6*u*Math.cos(a*5+layer);
      let y=-8+profile*(layer*10+10+(north*.68+.32)*peak*(18+layer*17))+
        profile*(1.7*Math.cos(a*25+u*3)+.95*Math.cos(a*45+u*7));
      // Inside the estate the two-metre ground mesh owns the surface.
      // Sink the distant ridgeline until it clears the forested perimeter.
      const edgeDistance=Math.max(Math.abs(Math.cos(a)*r),Math.abs(Math.sin(a)*r));
      const beyond=Math.max(0,Math.min(1,(edgeDistance-82)/20));
      y=-18+(y+18)*(beyond*beyond*(3-2*beyond));
      const ridge=12*Math.cos(a*11+layer)+7*Math.sin(a*25+u*3)+3*Math.cos(a*66+u*12)+1.65*Math.cos(a*119+u*9);
      if(layer>0)y+=profile*(layer===2?38:16)+profile*ridge*(layer===2?1.38:.78);
      const c=new T.Color([0x59694b,0x858b77,0xa2a8a0][layer]);
      c.lerp(new T.Color([0x8d9781,0xb2b0a0,0xc4c7c0][layer]),profile*(.35+.6*peak));
      c.multiplyScalar(.83+.15*Math.sin(a*15+u*7)+.08*Math.cos(a*46-u*14));
      if(layer>0){
        const crag=.54+.21*Math.cos(a*75+u*14)+.17*Math.cos(a*166-u*9)+.15*Math.sin(a*27-u*2);
        const snow=Math.min(1,Math.max(0,(y-65+ridge*.32+crag*21)/12));
        c.setRGB(.157,.21,.27).lerp(new T.Color(0xf7f1dc),snow);
        c.multiplyScalar(.57+crag*.64);
      }
      vertex(50+Math.cos(a)*r,y,50+Math.sin(a)*r,c);
      if(ring&&i){
        const j=offset+ring*(segments+1)+i;
        indices.push(j-segments-2,j-1,j,j-segments-2,j,j-segments-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const hills=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
  // Distant perspective is baked by range to retain a legible snowline.
  hills.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 ridgeP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n ridgeP=position;');
    shader.fragmentShader=`
      varying vec3 ridgeP;
      float ridgeHash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1233,.1189,.1312));
        v+=dot(v,v.yzx+17.8);return fract((v.x+v.z)*v.y);
      }
      float ridgeField(vec2 p){
        vec2 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
        return mix(mix(ridgeHash(a),ridgeHash(a+vec2(1.,0.)),t.x),
          mix(ridgeHash(a+vec2(0.,1.)),ridgeHash(a+1.),t.x),t.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=ridgeP-vec3(50.,0.,50.);
      float range=length(p.xz);
      vec2 uv=vec2(dot(p.xz,vec2(.74,.66))+.28*p.y,p.y*.58);
      float folds=ridgeField(uv*.085)*.52+ridgeField(uv*.24)*.25+ridgeField(uv*.6)*.15+ridgeField(uv*1.33)*.08;
      float strata=ridgeField(uv*.38+folds*2.);
      float shade=mix(.57,1.24,smoothstep(.36,.64,folds))*(.87+.25*strata);
      vec3 norm=normalize(cross(dFdx(p),dFdy(p)));
      float lit=dot(norm,normalize(vec3(-.62,.54,.57)));
      float snow=smoothstep(0.,.11,.82*abs(norm.y)+folds*.89+(p.y-62.)*.016-.96);
      vec3 rock=mix(vec3(.127,.17,.235),vec3(.62,.72,.81),snow)*shade;
      rock*=.72+.38*lit;
      vec3 stone=mix(diffuseColor.rgb,rock,smoothstep(28.,55.,p.y)*.87);
      diffuseColor.rgb=mix(stone,vec3(.48,.59,.70),.06+.43*smoothstep(90.,320.,range));
    `);
  };
  hills.material.customProgramCacheKey=()=>'switchback-snowline';
  root.add(hills);
  // Continue the estate terrain over its exact perimeter. The forest beyond
  // the playable bounds hides the join against the two distant mountain chains.
  const land=G.level.layout.landscape;
  const [west,north,east,south]=land.terrainBounds||[-10,-10,108,106];
  function foothill(x,z) {
    const bx=Math.max(west,Math.min(east,x)),bz=Math.max(north,Math.min(south,z));
    const distance=Math.hypot(x-bx,z-bz),t=Math.min(1,distance/34);
    const edge=land.heightAt?land.heightAt(bx,bz):0;
    const relief=3.8*Math.sin(x*.088+z*.071)+2.9*Math.cos(z*.14-x*.046)+2.1*Math.sin(x*.23)*Math.sin(z*.17);
    const hill=(z<16?12:0)-.22*Math.min(75,Math.max(z-67,0))+relief;
    return edge+(hill-edge)*(t*t*(3-2*t));
  }
  const ground=[],tone=[],forest=[],forestTone=[];
  const point=(x,z)=>[x,foothill(x,z)-.035,z];
  const dirt=new T.Color(),fir=new T.Color();
  function groundQuad(a,b,c,d) {
    for(const p of [a,b,c,a,c,d]){
      ground.push(...p);
      const g=.5+.27*Math.sin(p[0]*.16+p[2]*.19)+.23*Math.cos(p[0]*.32-p[2]*.24);
      dirt.setRGB(.106+g*.083,.136+g*.081,.069+g*.046);
      tone.push(dirt.r,dirt.g,dirt.b);
    }
  }
  // Keep the original two-metre perimeter vertices for a watertight join.
  function apron(axis,edge,from,to,sign){
    for(let a=from;a<to;a+=2)for(const [lo,hi] of [[0,4],[4,10],[10,18],[18,30],[30,48],[48,76],[76,108]]){
      const at=(s,d)=>axis==='x'?point(edge+sign*d,s):point(s,edge+sign*d);
      groundQuad(at(a,lo),at(Math.min(a+2,to),lo),at(Math.min(a+2,to),hi),at(a,hi));
    }
  }
  apron('x',west,north,south,-1);apron('x',east,north,south,1);
  apron('z',north,west-108,east+108,-1);apron('z',south,west-108,east+108,1);
  // The distant apron uses longer spans than the playable ground. Place
  // trees on its drawn triangles and leave exposed mountain faces bare.
  const bins=new Map(),size=12;
  function indexFace(source,i,j,k,mountain){
    const ax=source[i],az=source[i+2],bx=source[j],bz=source[j+2],cx=source[k],cz=source[k+2];
    const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
    if(Math.abs(det)<1e-7)return;
    const f={ax,az,bx,bz,cx,cz,ay:source[i+1],by:source[j+1],cy:source[k+1],det,mountain};
    for(let u=Math.floor(Math.min(ax,bx,cx)/size);u<=Math.floor(Math.max(ax,bx,cx)/size);u++){
      for(let v=Math.floor(Math.min(az,bz,cz)/size);v<=Math.floor(Math.max(az,bz,cz)/size);v++){
        const key=u+','+v;
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(f);
      }
    }
  }
  for(let i=0;i<ground.length;i+=9)indexFace(ground,i,i+3,i+6,false);
  for(let i=0;i<indices.length;i+=3)indexFace(positions,3*indices[i],3*indices[i+1],3*indices[i+2],true);
  function forestSurface(x,z){
    let groundY=-Infinity,rockY=-Infinity;
    const cell=bins.get(Math.floor(x/size)+','+Math.floor(z/size));
    for(const f of cell||[]){
      const u=((x-f.ax)*(f.cz-f.az)-(z-f.az)*(f.cx-f.ax))/f.det;
      const v=((f.bx-f.ax)*(z-f.az)-(f.bz-f.az)*(x-f.ax))/f.det;
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const y=f.ay+u*(f.by-f.ay)+v*(f.cy-f.ay);
      if(f.mountain)rockY=Math.max(rockY,y);else groundY=Math.max(groundY,y);
    }
    return {groundY,rockY};
  }
  let seed=19752;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<3400;i++){
    const x=west-76+random()*(east-west+152),z=north-76+random()*(south-north+152);
    if(x>west+.1&&x<east-.1&&z>north+.1&&z<south-.1)continue;
    const {groundY,rockY}=forestSurface(x,z);
    if(!Number.isFinite(groundY)||rockY>groundY-.12)continue;
    const base=groundY-.10,h=3.4+random()**.7*7.8,r=h*(.125+random()*.10),twist=random()*3;
    if([[r,0],[-r,0],[0,r],[0,-r]].some(([dx,dz])=>forestSurface(x+dx,z+dz).rockY>base+h*.11))continue;
    const value=.65+random()*.44;
    for(let j=0;j<4;j++) {
      const t=j/4,spread=r*(1-.79*t),low=base+h*(.14+t*.76),tip=base+h*(.49+t*.68);
      for(let k=0;k<6;k++){
        const a=twist+k*Math.PI/3+t,b=a+Math.PI/3;
        forest.push(x+spread*Math.cos(a),low+.09*h*random(),z+spread*Math.sin(a),
          x,tip,z,x+spread*Math.cos(b),low+.065*h*random(),z+spread*Math.sin(b));
        const v=value*(.74+.23*Math.cos(a+.65)+random()*.14+.1*t);
        fir.setRGB(.057*v,.100*v,.056*v);
        for(let n=0;n<3;n++)forestTone.push(fir.r,fir.g,fir.b);
      }
    }
  }
  for(const [pos,colour,name] of [[ground,tone,'forest-floor'],[forest,forestTone,'distant-firs']]){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.name='switchback-'+name;root.add(m);
  }
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
function switchbackLighting(G,root,layout) {
  const T=G.THREE;
  Object.assign(G.render.tune,{volSigma:.0011,volFarHaze:.075,volInteriorDustDensity:.24,aoRadius:.66,aoStrength:.79,
    aoIntensity:1.06,grain:.0016,ca:.00009,lookSat:1.12,bloom:.022,flare:0,vignette:.07});
  G.render.sun.shadow.normalBias=.047;G.render.sun.shadow.bias=-.00030;
  root.add(new T.HemisphereLight(0xd6e4f2,0x8f836d,.46));
  const fixtures=[
    [39.8,8.94,28.61,0xff762e,12,4.3],
    [49.45,9.97,34.93,0xffb15a,10,4.8],[54.55,9.97,34.93,0xffb15a,10,4.8],
    ...layout.manor.lamps.map(({position,style})=>[...position,style==='strip'?0xffe8c5:0xffd39a,style==='strip'?33:47,15]),
    ...layout.manor.boilers.map(({x,y,z})=>[x,y+1.35,z+2,0xff8d44,44,9]),
    ...layout.landscape.lamps.map(p=>[...p,0xffdbab,30,11])];
  const lamps=Array.from({length:3},()=>{const light=new T.PointLight(0xffdfb5,0,14,2);root.add(light);return light;});
  let last=null;
  function update() {
    const p=G.camera.position;
    if(last&&last.distanceToSquared(p)<.38)return;
    if(!last)last=new T.Vector3();last.copy(p);
    const near=fixtures.map(f=>({f,d:(p.x-f[0])**2+(p.y-f[1])**2*3+(p.z-f[2])**2}))
      .sort((a,b)=>a.d-b.d);
    for(let i=0;i<lamps.length;i++){
      const {f,d}=near[i],l=lamps[i];l.position.set(f[0],f[1],f[2]);l.color.setHex(f[3]);
      l.intensity=d<440?f[4]:0;l.distance=f[5];
    }
  }
  update();
  return {lamps,update};
}

export { switchbackBackdrop, switchbackConfigure, switchbackGround, switchbackLighting };
