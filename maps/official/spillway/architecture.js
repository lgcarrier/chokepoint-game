import {roadworks} from './roadworks.js';
import {buildStation} from './station.js';
import {serviceRoutes} from './service-routes.js';
import {mineralFinish} from './finish.js';
import {gateHoists} from './hoists.js';
import {headworks} from './civil.js';
import {buildPowerhouse} from './powerhouse.js';
import {buildMachinery} from './machinery.js';
import {eachFace} from './layout.js';
import {matchMaterial} from '../../shared/industrial-materials.js';
import {isotopeFinishes} from '../isotope/isotope-finishes.js';

export function materials(G) {
  const T=G.THREE, finish=id=>matchMaterial(G,id,false);
  const cast={paving:finish('concrete_dirty')};
  isotopeFinishes(T,cast);
  const paint=(color,roughness=.64,metalness=.18)=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true});
  const kit={wall:cast.concrete,concrete:cast.paving,asphalt:finish('asphalt'),steel:finish('steel_galv'),
    dark:finish('steel_dark'),yellow:finish('paint_yellow'),teal:finish('paint_teal'),wood:finish('wood_pallet'),
    red:paint(0xbd3526),white:paint(0xd7d2c2),black:paint(0x23292e,.45,.45),glass:paint(0x365262,.19,.54),
    lamp:new T.MeshStandardMaterial({color:0xfff1d8,emissive:0xffedc4,emissiveIntensity:2.5}),
    grate:cast.deck,trim:matchMaterial(G,'concrete_dirty',true),hazard:finish('hazard_stripes')};
  // Vertical shutter ties and subtle mineral staining stay in world space.
  kit.wall.customProgramCacheKey=()=>'spillway-shutters-v1';
  kit.wall.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 shutter;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nshutter=vec3(uv,abs(normal.y));');
    shader.fragmentShader='varying vec3 shutter;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 ties=abs(fract(shutter.xy/1.8)-.5)*1.8-.64;
      float tie=1.-smoothstep(.018,.022+length(fwidth(shutter.xy)),length(ties));
      float run=texture2D(map,shutter.xy*vec2(.39,.055)).r;
      float grain=texture2D(map,shutter.xy*vec2(.061,.034)).b;
      diffuseColor.rgb*=mix(vec3(.75+.36*run+.39*grain-.48*tie),vec3(1.),shutter.z);
    `);
  };
  kit.meshFence=finish('chainlink');
  kit.trim.color.setRGB(.26,.31,.33);
  kit.yellow.color.setHex(0xf7b52e);
  kit.teal.color.setHex(0x297481);
  kit.steel.color.multiplyScalar(.74);
  kit.spray=kit.hall=kit.tunnel=kit.concrete;
  return kit;
}

const up=[0,1,0];
const lift=([x,y,z],h)=>[x,y+h,z];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);

// One finish across all 35 cm bands. Extrude along the local normal so
// doorway returns, sloping approaches and the faceted parapets all match.
function structure(layout,kit,mesh) {
  const {face,box,beam}=mesh;
  let runs=0;
  function trim(a,b,n) {
    const k=.022/Math.hypot(...n);
    const shift=p=>p.map((v,i)=>v+n[i]*k);
    const l=shift(a),r=shift(b);
    face(kit.trim,[l,r,lift(r,.35),lift(l,.35)],n);
    face(kit.trim,[l,r,b,a].map(p=>lift(p,.35)),up,1.18);
    runs++;
  }
  for(const slab of layout.slabs) {
    if(slab.kind==='hull'||slab.id==='hall-roof')continue;
    eachFace(slab,(p,n,side)=>{
      const surface=side==='top'?kit[slab.material]:kit.wall;
      face(surface,p,n,side==='bottom'?.69:1);
      if(side==='side'&&slab.kind==='wall')trim(p[0],p[1],n);
    });
    if(slab.id==='baffle') {
      const [[x,y,z],,[X,,Z]]=slab.top;
      box(kit.hazard,x-.012,y-.19,z-.012,X+.012,y-.047,Z+.012);
    }
    if(!slab.stairs)continue;
    const [[x,a,z],,[X,b,Z]]=slab.top;
    const alongX=slab.axis===0,steps=Math.ceil(Math.abs(a-b)/.178);
    for(let i=0;i<steps;i++) {
      const t=i/steps,u=(i+1)/steps;
      const left=alongX?x+(X-x)*t:x,right=alongX?x+(X-x)*u:X;
      const near=alongX?z:z+(Z-z)*t,far=alongX?Z:z+(Z-z)*u;
      const top=a+(b-a)*(a>b?t:u)+.006;
      box(kit.trim,left,top-Math.abs(b-a)/steps-.009,near,right,top,far,{top:kit[slab.material]});
      const m=i%6===0||i===steps-1?kit.yellow:kit.steel;
      if(alongX)box(m,right-.05,top,near,right,top+.009,far);
      else box(m,left,top,far-.05,right,top+.009,far);
    }
  }
  // Additional contacts on the hall's raised entry and both sides of the
  // lower ramp, whose return jambs touch two different floors.
  trim([68,4,40],[68,4,45],[1,0,0]);
  trim([67.55,4,50],[67.55,4,56],[-1,0,0]);
  trim([67.55,4,50],[68,4,50],[0,0,-1]);
  trim([67.55,4,45],[68,4,45],[0,0,1]);
  for(const {a,b,height} of layout.rails) {
    const count=Math.ceil(dist(a,b)/2.45);
    for(let i=0;i<=count;i++) {
      const foot=mix(a,b,i/count);
      beam(kit.dark,lift(foot,height),lift(foot,1.23),.044);
      beam(kit.steel,lift(foot,height),lift(foot,height+.06),.093);
    }
    for(const h of [.85,1.235])beam(a[0]>=68&&a[2]>=40?kit.yellow:h>1?kit.steel:kit.dark,lift(a,h),lift(b,h),.039,.041,8);
  }
  return {height:.35,walls:layout.walls.length,runs};
}

function markRoads(T,layout,k,m) {
  function line(a,b,width,mat) {
    const u=(a[2]-b[2])*width/(2*dist(a,b)),v=(b[0]-a[0])*width/(2*dist(a,b));
    const pt=(p,s)=>[p[0]+s*u,p[1]+.014,p[2]+s*v];
    m.face(mat,[pt(a,-1),pt(b,-1),pt(b,1),pt(a,1)],up);
  }
  const sections=[...layout.roads,[[[30,12,18],[30,12,26]],[[38,14,18],[38,14,26]],[[70,14,18],[70,14,26]]],
    [[[70,14,11],[70,14,18]],[[88,14,11],[88,14,18]]]];
  for(const [section,cuts] of sections.entries()){
    let station=0;
    for(let i=1;i<cuts.length;i++){
      const [a,edge]=cuts[i-1],[c,d]=cuts[i];
      // The inspection landing steps in at X 32. Carry the paint along
      // the real slab edge, never across the open stairwell.
      const b=section===1&&a[0]===32?[32,4,56]:edge;
      for(const side of [0,1]){
        const s=side?1:-1;
        line(mix(a,b,side-s*.56/dist(a,b)),mix(c,d,side-s*.56/dist(c,d)),.098,k.white);
      }
      const from=mix(a,b,.5),to=mix(c,d,.5),len=dist(from,to);
      for(let j=Math.floor(station/5)*5;j<station+len;j+=5) {
        const t=Math.max(0,(j-station)/len),u=Math.min(1,(j+2.38-station)/len);
        if(t<u)line(mix(from,to,t),mix(from,to,u),.123,k.white);
      }
      station+=len;
    }
  }
  for(let x=52.1;x<56.8;x+=.72)line([x,14,18.6],[x,14,20.45],.37,k.white);
  for(const {min,max} of Object.values(layout.sites)) {
    const corners=[[min.x,min.z],[min.x,max.z],[max.x,max.z],[max.x,min.z]].map(([x,z])=>[x,min.y+.08,z]);
    corners.forEach((a,i)=>{
      const b=corners[(i+1)%4];
      for(let j=0;j<14;j++)if(j%2===0||j===13)line(mix(a,b,j/14),mix(a,b,(j+1)/14),.115,k.yellow);
    });
  }
  for(const [x,z,r] of [[78,44,3.25],[88,44,3.25]]) {
    const at=t=>[x+r*Math.cos(t*Math.PI/32),0,z+r*Math.sin(t*Math.PI/32)];
    for(let i=0;i<64;i++)line(at(i),at(i+1),.145,k.red);
  }
  for(let x=31.5;x<62;x+=4)line([x,-8,100.7],[x,-8,105.45],.09,k.white);
  for(const x of [47,54])line([x,-8,90.7],[x,-8,96],.1,k.yellow);
  for(const z of [50.3,54.9])line([33,-2,z],[59,-2,z],.077,k.yellow);
  // A single bilingual sign atlas keeps lettering crisp on approach.
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=2048;
  const c=sheet.getContext('2d');
  for(const [i,glyph] of ['A','B'].entries()){
    c.save();c.translate(512+i*1024,512);c.strokeStyle=c.fillStyle='#bd301f';c.lineWidth=46;
    c.beginPath();c.arc(0,0,439,0,2*Math.PI);c.stroke();
    c.font='900 690px sans-serif';c.textAlign='center';c.fillText(glyph,0,237);c.restore();
  }
  const signs=[['A','POSTE ÉLECTRIQUE','SUBSTATION'],['B','SALLE DES MACHINES','TURBINE HALL'],
    ['01','POSTE DE COMMANDE','CONTROL STATION'],['02','CONDUITES FORCÉES','PENSTOCK GALLERY'],
    ['03','PONT DE SERVICE','SERVICE BRIDGE'],['B','TUNNEL D’ACCÈS','ACCESS TUNNEL'],
    ['← A','ROUTE OUEST','WEST ROAD'],['↑ B','CENTRALE','POWERHOUSE']];
  signs.forEach(([key,fr,en],i)=>{
    c.save();c.translate(i%2*1024,1024+Math.floor(i/2)*256);
    c.fillStyle='#132734';c.fillRect(0,0,1024,256);
    c.fillStyle='#eff0d7';c.fillRect(7,7,1010,242);c.fillStyle='#15434a';c.fillRect(13,13,998,230);
    c.fillStyle='#efb531';c.fillRect(13,13,248,230);
    c.font='900 160px sans-serif';c.textAlign='center';c.fillStyle='#202a2d';c.fillText(key,137,183,222);
    c.textAlign='left';c.fillStyle='#fbf6dc';c.font='bold 76px sans-serif';c.fillText(fr,295,115,685);
    c.fillStyle='#b4d7cd';c.font='bold 53px sans-serif';c.fillText(en,297,193,685);c.restore();
  });
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'spillway-markings',map,alphaTest:.46,roughness:.75,emissiveMap:map,emissive:0x505050});
  function chart(points,n,i,h,v) {
    const x=i%2*.5,l=x+.001,r=x+.499,b=v-h+.001,t=v-.001;
    m.face(mat,points,n,1,[[l,b],[r,b],[r,t],[l,t]]);
  }
  function sign(i,x,y,z,w,nx=0,nz=1){
    const p=(s,v)=>[x+nz*s*w/2,y+v*w/8,z-nx*s*w/2];
    chart([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[nx,0,nz],i,.125,.5-Math.floor(i/2)*.125);
  }
  sign(0,22.45,15.15,18.48,6.2);
  sign(6,49.3,15.66,17.575,4.55,0,-1);
  sign(5,64.2,15.66,17.575,5.3,0,-1);
  sign(1,82,6.08,61.774,7,0,-1);
  sign(1,67.225,8.3,47.5,4.8,-1,0);
  sign(2,57.9,16.89,6.06,5.32);
  sign(3,50.75,2.18,56.03,4.9);
  sign(4,54.5,17.66,17.35,3.9,0,-1);
  sign(5,90,18.44,17.45,4.8,0,-1);
  sign(6,38,-6,90.45,5.5);
  sign(7,54.8,-6.47,90.05,2.25);
  sign(0,23,13.86,44.16,4);
  sign(1,89.5,4.47,33.16,4.1,0,-1);
  sign(3,56.6,.68,47.45,4.7);
  sign(1,59.47,2.32,52.5,3.82,-1,0);
  for(const [i,[x,y,z]] of [[18,12.02,33],[83,.02,51]].entries()){
    const p=(a,b)=>[x+a*2.6,y,z+b*2.6];
    chart([p(-1,1),p(1,1),p(1,-1),p(-1,-1)],up,i,.5,1);
  }
}

function equipment(G,layout,k,m) {
  const T=G.THREE,{box,beam,lathe}=m;
  const crate=G.props.build('crate_wood',{seed:314,color:'brown',wear:.52});
  const bounds=new T.Box3().setFromObject(crate);
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  for(const {x,y,z,w,h,d,kind} of layout.props) {
    if(kind==='crate') {
      crate.scale.set(w/size.x,h/size.y,d/size.z);
      const scale=crate.scale;
      crate.position.set(x-center.x*scale.x,y-bounds.min.y*scale.y,z-center.z*scale.z);
      m.model(crate);
    }
    if(kind==='console') {
      const side=z>50?-1:1;
      box(k.dark,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2);
      const panel=(mat,X,Y,width,height,t)=>box(mat,X-width/2,Y,z+side*(d/2+t)-.015,X+width/2,Y+height,z+side*(d/2+t)+.015);
      for(let j=0;j<5;j++){
        const a=x+w*(j-2)/5;
        panel(k.teal,a,y+.1,w/5-.045,1.56,.02);
        panel(k.black,a,y+.92,.68,.54,.04);
        panel(k.glass,a,y+.97,.57,.44,.06);
        for(let i=-2;i<=2;i++)panel(i===0?k.red:i===1?k.lamp:k.dark,a+i*.124,y+.72,.069,.065,.066);
        for(let i=0;i<5;i++)panel(k.dark,a,y+.21+i*.061,.65,.025,.044);
      }
    }
  }
  for(const [x,source,z] of layout.lamps) {
    // Recess the last tunnel fitting into its ceiling strap. Keep the
    // light source below it, clear of the descending B sightline.
    const y=source+(z===33&&x===90?.29:0);
    box(k.dark,x-.96,y+.04,z-.19,x+.96,y+.14,z+.19);
    box(k.lamp,x-.87,y-.025,z-.135,x+.87,y+.04,z+.135);
    if(y===7.48)for(const dx of [-.7,.7])beam(k.dark,[x+dx,y,z],[x+dx,12,z],.025);
    if(z===52)for(const dx of [-.7,.7])beam(k.dark,[x+dx,y,z],[x+dx,3.3,z],.025);
  }
  for(const [x,y,z,dir] of [[46.4,14,18.4,1],[68.9,14,25,-1],[74,14,11.4,1],[12.5,4,56,1],
    [29.4,12,32,-1],[6.8,12,35,1],[11.6,-3,76,1],[17,-8,97,1],[60.8,-8,95,-1],
    [32,-8,105,1],[47,-2,61,1],[25,4,59,1],[43.5,4,55.6,1],[15.9,12,28.11,1],[23.5,12,33,-1],[63,4,55.6,-1],
    [56.25,9,35.5,1],[55.7,-5,76,-1]]) {
    lathe(k.dark,x,y,z,[[0,.18],[.25,.18],[.32,.1],[5.7,.054]],10);
    beam(k.steel,[x,y+5.6,z],[x+dir*1.5,y+5.95,z],.055,.055,8);
    const u=x+dir*1.65;
    box(k.dark,u-.57,y+5.79,z-.2,u+.57,y+6,z+.2);
    box(k.lamp,u-.5,y+5.74,z-.16,u+.5,y+5.79,z+.16);
    layout.lamps.push([u,y+5.74,z]);
  }
}

function buildings(k,m) {
  const {box,beam,lathe}=m;
  // Control station glazing, operations tower, communications and plant.
  box(k.dark,45.7,20.51,1.7,70.3,20.83,6.3);
  buildStation(k,m);
  for(const x of [47,62,65,68]) {
    box(k.steel,x,20.83,2.8,x+1.7,21.87,4.7);
    for(let i=0;i<8;i++)box(k.dark,x+.11,20.96+i*.104,4.7,x+1.59,21.01+i*.104,4.76);
  }
  for(let i=0;i<16;i++)box(k.glass,46.14+i*1.49,18.28,6,47.53+i*1.49,19.95,6.11);
  box(k.dark,45.96,18.1,6,70,18.29,6.32);
  for(const [x,y,z,w] of [[53.1,14,6,2.65],[65,14,6,4.7],[48.7,14,9,3.8],[35,-8,90.4,4.7]]) {
    box(k.dark,x-w/2,y,z,x+w/2,y+2.72,z+.07);
    for(let i=0;i<18;i++)box(k.teal,x-w/2+.12,y+.11+i*.137,z+.07,x+w/2-.12,y+.23+i*.137,z+.115);
    box(k.dark,x-w/2-.25,y+2.78,z,x+w/2+.25,y+2.94,z+.95);
    box(k.lamp,x-.54,y+2.72,z+.31,x+.54,y+2.78,z+.52);
  }
  for(const x of [51.8,57.2])box(k.steel,x-.12,16.4,17.61,x+.12,17.5,17.98);
  // Glazed inspection slots, service ribs, handrails and waterproof seams.
  for(const x of [86.48,93.52]) {
    for(const h of [.92,1.22])beam(k.yellow,[x,14+h,18],[x,h,34],.05,.05,10);
    for(let z=19;z<34;z+=2){
      const y=14-(z-18)*.875;
      beam(k.dark,[x,y+.1,z],[x,y+1.22,z],.041);
      const u=x<90?86.29:93.71;
      box(k.dark,u-.11,y-.15,z-.09,u+.11,y+5.12,z+.09);
    }
  }
  for(let z=19;z<34;z+=2) {
    const y=18.86-(z-18)*.875;
    box(k.steel,86.3,y-.09,z-.1,93.7,y+.14,z+.1);
  }
  for(const x of [87.6,92.4])box(k.hazard,x-.12,14,17.69,x+.12,18.1,17.82);
  box(k.dark,86,17.86,17.49,94,19.2,18);
  for(const [x0,x1,z] of [[15,19.5,44],[49,53.5,90],[49,53,56],[87,92,34]]) {
    const y=z===44?12:z===90?-8:z===56?-2:0;
    for(const x of [x0,x1]) {
      box(k.dark,x-.09,y,z-.18,x+.09,y+2.88,z+.12);
      box(k.hazard,x-.096,y+.36,z-.19,x+.096,y+1.46,z+.13);
      box(k.lamp,x-.076,y+2.65,z-.21,x+.076,y+2.84,z+.14);
    }
  }
  for(const x of [32.5,38,43.6,48.2,53.2,59.5]) {
    box(k.dark,x-.04,-2.55,55.7,x+.38,3.37,56.075);
    box(k.trim,x-.14,-2.69,55.4,x+.48,-1.65,56.15);
    box(k.wall,x-.22,2.7,55.23,x+.56,3.31,56.12);
  }
  box(k.wall,25,-14,53,27,3.3,57);
  // Seat the downstream pier in the 52 cm slab. Its old flat cap rose
  // above the west end of the 1:4 ramp and looked like a solid step.
  box(k.wall,62,-14,48,64,-1.51,54);
  for(let z=61;z<90;z+=7) {
    const y=-2-Math.max(0,z-62)*6/28;
    box(k.wall,46.1,y-1.32,z-.34,55.9,y-.51,z+.34);
    for(const x of [46.8,55.2])box(k.wall,x-.47,-14,z-.4,x+.47,y-1.12,z+.4);
  }
  for(const x of [33.3,58.5])box(k.wall,x-.51,-14,49,x+.51,-2.48,54.5);
  for(let z=50;z<=54;z+=4)box(k.dark,32,-2.78,z,60,-2.58,z+.23);
}

// Local occlusion under equipment is baked into one transparent material.
// Keep the mask on the supporting storey and off the neighbouring ramps.
function contacts(T,layout,root) {
  const mask=document.createElement('canvas');
  mask.width=mask.height=128;
  const c=mask.getContext('2d'),g=c.createRadialGradient(64,64,12,64,64,64);
  g.addColorStop(0,'rgba(6,10,15,.8)');g.addColorStop(.66,'rgba(6,10,15,.6)');g.addColorStop(1,'rgba(6,10,15,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),transparent:true,opacity:.81,depthWrite:false});
  const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const props=layout.props.filter(p=>p.kind!=='pipe'&&!layout.props.some(q=>q!==p&&q.x===p.x&&q.z===p.z&&q.y<p.y));
  const shadows=new T.InstancedMesh(geometry,mat,props.length),transform=new T.Matrix4();
  shadows.name='spillway-contact';
  props.forEach(({kind,x,y,z,w,d},i)=>{
    const r=kind==='turbine'?1.32:1.54;
    shadows.setMatrixAt(i,transform.makeScale(w*r,1,d*r).setPosition(x,y+.006,z));
  });
  root.add(shadows);
}

// The crane rails bear on the vertical frames. The cable trays turn down
// behind the control desks, clear of the door and both catwalk openings.
function serviceDetails(k,{box,beam,lathe}) {
  for(const x of [68.16,95.84])for(let i=0;i<=6;i++){
    const z=34.32+i*27.36/6;
    if(x<70&&z>44&&z<55)continue;
    const y=x<70&&z>40?4:0;
    box(k.dark,x-.09,y,z-.21,x+.09,7.78,z+.21);
    for(const d of [-.21,.21])box(k.steel,x-.15,y,z+d-.035,x+.15,7.78,z+d+.035);
    box(k.trim,x-.17,y,z-.33,x+.17,y+.35,z+.33);
    for(let h=y+.7;h<7;h+=1.95)box(k.yellow,x-.13,h,z-.18,x+.13,h+.08,z+.18);
  }
  for(const [a,b,z] of [[68,86.95,34.08],[92.05,96,34.08],[68,96,61.92]]){
    box(k.teal,a,2.12,z-.035,b,2.39,z+.035);
    box(k.yellow,a,2.45,z-.04,b,2.51,z+.04);
    for(let x=a+.72;x<b;x+=4.4){
      box(k.steel,x-.12,.35,z-.08,x+.12,7.88,z+.08);
      box(k.trim,x-.14,0,z-.1,x+.14,.35,z+.1);
    }
  }
  for(const z of [34.27,61.73]){
    for(const h of [4.36,4.62,4.86])beam(h>4.7?k.red:k.steel,[68,h,z],[96,h,z],.092,.092,10);
    for(let x=69;x<96;x+=2.4)box(k.dark,x,4.18,z-.14,x+.075,5,z+.14);
    for(const x of z>50?[89,90,91]:[73,74,75]){
      beam(k.teal,[x,1,z],[x,4.27,z],.09,.09,10);
      for(let y=1;y<4.2;y+=.68)lathe(k.steel,x,y,z,[[0,.117],[.085,.117]],10);
    }
  }
  for(const z of [39,48,57]){
    box(k.dark,95.7,2,z-1.93,95.99,4.1,z+1.93);
    for(let j=0;j<12;j++)box(k.steel,95.61,2.15+j*.15,z-1.83,95.73,2.215+j*.15,z+1.83);
    box(k.teal,95.77,1.79,z-2.04,96,2,z+2.04);
  }
  for(const z of [40.3,45,49.72]) {
    box(k.dark,68.1,3.37,z-.11,73,3.68,z+.11);
    beam(k.steel,[68.12,1.75,z],[72.1,3.47,z],.104);
    box(k.dark,68.03,.35,z-.18,68.34,3.63,z+.18);
  }
  // A raised datum and bonded conduits along the penstock wall.
  for(const h of [1.14,1.41,1.61])beam(h===1.14?k.teal:k.dark,[32.4,h,47.59],[59.6,h,47.59],.064,.064,10);
  for(let x=33;x<=59;x+=2.54)box(k.steel,x,1,47.42,x+.064,1.78,47.69);
  for(const [a,b] of [[32.6,43.8],[53.6,59.6]]){
    for(const y of [-.58,-.25])beam(k.steel,[a,y,55.8],[b,y,55.8],.046,.046,8);
  }
  // Transformer bays and porcelain bus supports.
  for(const x of [9.8,17.6,27.3]){
    lathe(k.steel,x,12,20,[[0,.29],[.38,.29],[.45,.13],[5.6,.13]],10);
    for(let j=0;j<4;j++)lathe(k.black,x,17.6+j*.132,20,[[0,.18],[.076,.12]],10);
  }
  for(const h of [15.5,16.1,16.7]){
    beam(k.steel,[9.8,h,20],[27.3,h,20],.046,.046,8);
    for(const x of [9.8,17.6,27.3]){
      beam(k.dark,[x-.15,h,20],[x+.15,h,20],.108,.108,8);
    }
  }
  // Bond each tap to the centre porcelain bushing at the tank top.
  for(const x of [13,23]){
    beam(k.steel,[x,16.1,20],[x,16.1,25.32],.039,.039,8);
    beam(k.steel,[x,16.1,25.32],[x,15.98,25.32],.061,.061,8);
  }
  for(let z=19;z<43;z+=2.4)box(k.dark,6.49,14.3,z-.04,6.59,15.16,z+.04);
  for(const h of [14.54,14.81,15.1])beam(k.steel,[6.54,h,19],[6.54,h,43],.028);
  // Site and gate boards are supported on both sides, above useful sightlines.
  for(const x of [20.35,24.55])box(k.dark,x-.055,14.12,18.31,x+.055,15.84,18.44);
  box(k.dark,19.3,14.33,18.34,25.6,15.97,18.46);
  box(k.dark,67.25,7.67,45.03,67.55,8.93,49.97);
  box(k.dark,87.39,3.93,33.18,91.61,5.02,33.56);
  box(k.dark,52.42,17.14,17.42,56.58,18.18,17.59);
  box(k.dark,35.14,-6.75,90.29,40.86,-5.24,90.43);
  for(const x of [56.2,61.8])for(const h of [0,1]){
    const z=26.15+h*18.3,y=14-(z-26)*10/19;
    box(k.dark,x-.13,y,z-.15,x+.13,y+1.4,z+.15);
    box(k.yellow,x-.15,y+.82,z-.16,x+.15,y+1.16,z+.16);
  }
}

export function architecture(G,layout,kit,mesh,root) {
  mineralFinish(G.THREE,layout,kit);
  contacts(G.THREE,layout,root);
  serviceDetails(kit,mesh);
  const baseboards=structure(layout,kit,mesh);
  buildings(kit,mesh);
  serviceRoutes(kit,mesh);
  headworks(layout,kit,mesh);
  gateHoists(G,layout,kit,mesh,root);
  roadworks(kit,mesh,layout);
  buildPowerhouse(G,root,kit,mesh);
  equipment(G,layout,kit,mesh);
  buildMachinery(G,layout,kit,mesh);
  markRoads(G.THREE,layout,kit,mesh);
  return {baseboards};
}
