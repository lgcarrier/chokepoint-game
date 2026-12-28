// The cab glazing stays opaque like the vehicle colliders. Reflect a belt of
// bare maples in the glass with the engine's own sky probe above the branches.
function windshield(T,m,random){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  const g=c.createLinearGradient(0,0,0,512);
  for(const [t,col] of [[0,'#364754'],[.28,'#8fa6b1'],[.65,'#d7d4bd'],[.69,'#526375'],[1,'#1d2a32']])
    g.addColorStop(t,col);
  c.fillStyle=g;c.fillRect(0,0,1024,512);
  function twig(x,y,angle,r,d){
    const X=x+Math.sin(angle)*r,Y=y-r*Math.cos(angle);
    c.lineWidth=d*d*.24+.75;
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    if(d===0)return;
    twig(X,Y,angle-.04+random()*.23,r*.77,d-1);
    twig(X,Y,angle+.36+random()*.53,r*.67,d-1);
    twig(X,Y,angle-.66+random()*.28,r*.59,d-1);
  }
  c.strokeStyle='#172328d9';
  for(let i=0;i<10;i++)twig(i*110+random()*103,420,.52*random()-.29,53+random()*82,5);
  const haze=c.createLinearGradient(0,200,0,481);
  haze.addColorStop(0,'#b7c8d500');haze.addColorStop(.49,'#bed1cf5f');haze.addColorStop(.7,'#1b2c3bb5');
  c.fillStyle=haze;c.fillRect(0,201,1024,311);
  for(let i=0;i<6800;i++){
    c.fillStyle=i%2?'#ece1cd36':'#091d2925';c.fillRect(random()*1024,random()*512,random()*2,1+random()**6*21);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  m.map=map;m.roughness=.18;m.metalness=.34;m.color.setHex(0x769ab1);
}

export function vehicleFinishes(T,k){
  let seed=967;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  windshield(T,k.glass,random);
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#20474c';g.fillRect(0,0,1024,512);
  g.strokeStyle='#efc47e';g.lineWidth=8;g.strokeRect(14,13,996,339);
  g.lineWidth=2;g.strokeRect(24,23,976,319);
  g.fillStyle='#a83b2b';g.beginPath();g.arc(179,181,122,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle='#fff0c4';g.beginPath();
  const side=[[0,-99],[16,-65],[40,-81],[28,-18],[56,-48],[63,-28],[94,-35],[83,-5],
    [99,1],[46,42],[55,58],[6,51],[4,97]];
  for(const [x,y] of side)g.lineTo(179+x,181+y);
  for(const [x,y] of side.reverse())g.lineTo(179-x,181+y);
  g.fill();g.textAlign='center';
  g.font='bold 100px Georgia';g.fillText('ÉRABLIÈRE',642,181,586);
  g.fillStyle='#edcc87';g.fillRect(384,212,520,4);
  g.font='bold 48px Georgia';g.fillText('CABANE À SUCRE',645,278);
  g.fillStyle='#ffe6af';g.fillRect(0,368,1024,144);
  g.fillStyle='#293944';g.font='bold 116px Helvetica';
  g.fillText('QC   1957',238,483,430);g.fillText('QC   1968',770,483,430);
  for(let i=0;i<9700;i++){
    g.fillStyle=i%3?'#140c042e':'#f6ecce36';
    g.fillRect(random()*1024,random()*512,1+13*random()**4,1.4);
  }
  const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  k.fleetSign=new T.MeshStandardMaterial({name:'sugar-fleet-lettering',roughness:.49,map,
    emissiveMap:map,emissive:0xffdd99,emissiveIntensity:.11});
  k.fleet=k.iron.clone();k.fleet.name='sugar-fleet';k.fleet.color.setHex(0x28424b);
  k.fleet.roughness=.44;
}

// Spray from the drive wheels gathers at the sills and in the tyre grooves.
// Mask and pigment are sampled in metres, including along angled mudguards.
export function roadFilm(material,gravel){
  material.customProgramCacheKey=()=>'sugar-road-film';
  material.onBeforeCompile=shader=>{
    shader.uniforms.sugarRoad={value:gravel};
    shader.vertexShader='varying vec3 farmPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfarmPanel=position;');
    shader.fragmentShader='uniform sampler2D sugarRoad; varying vec3 farmPanel;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 uvFilm=vec2(dot(farmPanel.xz,vec2(1.,.84)),farmPanel.y+.26*farmPanel.z);
        float drops=texture2D(sugarRoad,uvFilm*2.7).r;
        float clay=texture2D(sugarRoad,uvFilm*.48).g;
        float mud=smoothstep(.39,.85,.58*clay+.42*drops+.33-.37*farmPanel.y);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.73+.71*clay),vec3(.23,.156,.084)*(.3+.9*drops),mud*.9);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.72,mud);`);
  };
}
