import {createChasmMesher} from '../../shared/chasm-art.js';
import {createNocturneMaterials} from '../../shared/nocturne-materials.js';
import {boards,indoorLight} from './finishes.js';
import {dressCellar} from './cellar.js';
import {dressTimber} from '../gorge/finishes.js';
import {buildLandscape} from './landscape.js';
import {buildTimber} from './timber.js';
import {vehicleFinishes} from './fleet.js';
import {buildProps} from './props.js';

const up=[0,1,0],down=[0,-1,0];
function materials(G){
  const T=G.THREE,k=createNocturneMaterials(G,true);
  k.siding=boards(T,true);
  k.deck=boards(T,false);
  k.deck.color.setRGB(1,.91,.82);
  k.cobble.color.setRGB(.84,.82,.78);
  k.wood.color.setRGB(.96,.78,.63);
  k.darkWood=k.wood.clone();
  k.darkWood.color.setRGB(.34,.265,.226);
  k.limestone.color.setRGB(1.03,1.07,1.11);
  k.darkStone.color.setRGB(.38,.42,.49);
  const pigment=(color,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({
    color,roughness,metalness,vertexColors:true,side:T.DoubleSide,...extra});
  const metal=G.mats.get('steel_galv');
  k.steel=pigment(0xc3cdd1,.68,.76,{normalMap:metal.normalMap,roughnessMap:metal.roughnessMap,normalScale:new T.Vector2(.12,.12)});
  k.rust=pigment(0x88452d,.72,.28,{roughnessMap:metal.roughnessMap});
  k.snow=pigment(0xe5edf2,.86,0,{bumpMap:k.gravel.map,bumpScale:.003});
  for(const id of ['deck','siding','darkWood','steel','rust','snow']){
    k[id].name='sugar-'+id;
    k[id].userData.cpFinish=['steel','rust'].includes(id)?'steel':'wood';
  }
  vehicleFinishes(T,k);
  return k;
}

const rect=(x,z,X,Z,y)=>[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];
// Contact strips share the post and stone batches. Follow the treads on the
// inside face of the stringer and the upper yard on its reverse.
export function buildWalls(l,k,{box,face}){
  const bands=[];
  for(const w of l.walls){
    const {min:[x,y,z],max:[X,Y,Z],building}=w;
    const stone=w.surface==='stone',base=stone?k.darkStone:k.darkWood;
    box(stone?k.limestone:k.siding,x,y,z,X,Y,Z);
    if(['rail','partition','stringer'].includes(building)){
      box(base,x-.042,Y-.052,z-.042,X+.042,Y+.04,Z+.042);
      if(!stone){
        const n=Math.max(1,Math.round(Math.max(X-x,Z-z)/1.45));
        for(let i=0;i<=n;i++){
          const a=X-x>Z-z?x+(X-x)*i/n:(x+X)/2;
          const b=X-x>Z-z?(z+Z)/2:z+(Z-z)*i/n;
          box(k.wood,a-.12,.35,b-.12,a+.12,Y+.09,b+.12,{shade:.73});
        }
      }
    }
    const s=l.stairs.find(stair=>stair.id===w.stair);
    for(const axis of [0,2])for(const sign of [-1,1]){
      const along=2-axis,plane=(sign>0?w.max:w.min)[axis],n=[0,0,0];
      n[axis]=sign;
      const inner=s&&s.axis===along&&Math.abs(plane-(sign>0?s.min:s.max)[axis])<.01;
      const count=inner?20:1;
      for(let i=0;i<count;i++){
        const t=(i+.5)/count;
        const height=s?(inner?s.ya+(s.yb-s.ya)*t:0):y;
        const p=(j,h)=>{
          const v=[0,height+h,0];v[axis]=plane+sign*.012;
          v[along]=w.min[along]+(w.max[along]-w.min[along])*j/count;
          return v;
        };
        const strip=[p(i,0),p(i+1,0),p(i+1,.35),p(i,.35)];
        face(base,strip,n,.73);
        bands.push({id:w.id,strip});
      }
    }
  }
  for(const {min,max,building} of l.headers)box(building==='cellar'?k.limestone:k.siding,...min,...max);
  for(const {min,max} of l.posts){
    // Shed posts meet siding flush on two faces. Bring the timber proud
    // of the boards to leave a consistent reveal at grazing angles.
    box(k.wood,min[0]-.014,min[1],min[2]-.014,max[0]+.014,max[1],max[2]+.014);
    box(k.darkWood,min[0]-.02,0,min[2]-.02,max[0]+.02,.35,max[2]+.02);
    box(k.iron,min[0]-.024,.31,min[2]-.024,max[0]+.024,.35,max[2]+.024);
  }
  return bands;
}

function yard(l,k,{box,beam,face}){
  for(const {x,z,X,Z} of l.floors)face(k.deck,rect(x,z,X,Z,0),up);
  for(const {x,z,X,Z} of l.fences){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/3.2);
    for(let j=0;j<=n;j++){
      const a=x+(X-x)*j/n,b=z+(Z-z)*j/n;
      box(k.wood,a-.13,0,b-.13,a+.13,1.54,b+.13);
      box(k.darkWood,a-.138,0,b-.138,a+.138,.35,b+.138);
      box(k.snow,a-.126,1.54,b-.126,a+.126,1.57,b+.126);
    }
    for(const h of [.37,.81,1.27])beam(k.wood,[x,h,z],[X,h,Z],.056,.069);
  }
}

function cellar(l,k,{box,beam,face,lathe},lids,lamps){
  const y=-3.2;
  face(k.cobble,rect(36,58,60,76,y),up,.71);
  lids.box(k.darkWood,36,-.2,58,60,-.012,76);
  for(const [x,z,X,Z] of [[36,67,36.35,70.2],[46,75.65,49.4,76],[54,58,57.4,58.35]])
    lids.box(k.darkStone,x,-.2,z,X,0,Z);
  // Through mortises and reinforced transverse joists under the stone crown.
  for(const z of [59,61.25,63.5,65.75,66.86,69.62,70.25,72.5,74.75]){
    lids.box(k.wood,36,-.44,z-.135,60,-.2,z+.135);
    for(const x of [36.51,59.49])lids.box(k.darkWood,x-.16,-.66,z-.2,x+.16,-.42,z+.2);
  }
  for(const [x,z] of [[40,68.4],[47,63],[47.4,73],[55.6,61],[55,72]]){
    lids.lathe(k.iron,x,-.66,z,[[.12,.21],[.16,.18],[.24,.055],[.46,.055]],12);
    lids.lathe(k.lantern,x,-.67,z,[[0,.049],[.05,.089],[.13,.085]],12);
    lamps.push({x,y:-.76,z,color:0xffc590,power:.68});
  }
  for(const {min,max,axis,ya,yb} of l.stairs){
    // 20 cut stones approximate the continuous collision slope to ±8 cm.
    for(let i=0;i<20;i++){
      const a=min.slice(),b=max.slice(),step=(max[axis]-min[axis])/20;
      a[axis]+=step*i;b[axis]=a[axis]+step;
      b[1]=ya+(yb-ya)*(i+.5)/20;a[1]=b[1]-.23;
      box(k.limestone,...a,...b,{shade:.74+(i%3)*.073});
      const lip=(yb>ya?a:b)[axis];
      a[axis]=lip-.02;b[axis]=lip+.02;a[1]=b[1]-.05;b[1]+=.004;
      box(k.darkStone,...a,...b);
    }
  }
  // Dressed voussoirs rise above a 2.2 m clear throat at each landing.
  for(const {min,max,building} of l.headers){
    if(building!=='cellar')continue;
    const axis=max[0]-min[0]>.6?0:2,depth=2-axis;
    const point=(angle,h,s)=>{
      const p=[0,-.97+(.34+h)*Math.sin(angle),0];
      p[depth]=(s>0?max:min)[depth]+s*(.063+.014*Math.cos(angle*16));
      p[axis]=(min[axis]+max[axis])*.5+((max[axis]-min[axis])*.5+h)*Math.cos(angle);
      return p;
    };
    for(let i=0;i<17;i++){
      const a=Math.PI*i/17,b=Math.PI*(i+.97)/17;
      const f=(u,v)=>point(u,v,-1),g=(u,v)=>point(u,v,1);
      face(k.darkStone,[f(a,0),g(a,0),g(b,0),f(b,0)],down);
      for(const [s,p] of [[1,g],[-1,f]]){
        const n=[0,0,0];n[depth]=s;
        face(k.limestone,[p(a,0),p(b,0),p(b,.32),p(a,.32)],n,.76+.2*(i%2));
      }
    }
  }
  // Stainless return lines, gate valves and pipe hangers serve the lower tanks.
  for(const [x,feed] of [[37.3,62],[38.1,64.3]]){
    beam(k.steel,[x,-.72,59],[x,-.72,75],.084,.084,10);
    for(let z=60;z<76;z+=2.5)beam(k.iron,[x,-.84,z],[x,-.21,z],.022);
    beam(k.steel,[x,-.72,feed],[40,-.72,feed],.06,.06,8);
    lathe(k.steel,40,-.91,feed,[[0,.08],[.19,.08]],12);
  }
  // Follow the distribution pipes from the west landing to the stopcocks.
  // Both lines cross the aisle above 2.3 m, under the joists.
  for(const [z,h] of [[66.1,-1.63],[67.3,-1.92]]){
    beam(k.steel,[38.1,-.72,z],[50.91,-.72,z],.073,.073,12);
    for(const x of [40.8,45.3,48.8]){
      lathe(k.iron,x,-.86,z,[[0,.022],[.66,.022]],8);
      beam(k.brass,[x-.055,-.72,z],[x+.055,-.72,z],.094,.094,12);
    }
    lathe(k.steel,50.91,y,z,[[0,.065],[2.49,.065]],12);
    for(const at of [-3.19,h-.22,h+.17,-.84])lathe(k.iron,50.91,at,z,[[0,.096],[.067,.096]],12);
    beam(k.brass,[50.78,h,z],[51,h,z],.082,.082,12);
    const rim=i=>[50.79,h+.238*Math.cos(i*Math.PI/10),z+.238*Math.sin(i*Math.PI/10)];
    for(let i=0;i<20;i++){
      beam(k.tomato,rim(i),rim(i+1),.024,.024,6);
      if(i%5===0)beam(k.tomato,[50.79,h,z],rim(i),.018);
    }
  }
  box(k.iron,49.83,y,65.4,50.42,y+.008,68.04);
  for(let i=0;i<32;i++)box(k.steel,49.86,y+.008,65.44+i*.08,50.39,y+.018,65.47+i*.08,{shade:.55});
}

// Fingerboards on the approach from the lodge, with adjustable arms on
// the two outside bays of the firewood drying rack.
function directions(T,k,{beam,box,face}){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const g=canvas.getContext('2d');
  g.fillStyle='#284d4d';g.fillRect(0,0,512,256);
  g.fillStyle='#8b3425';g.fillRect(512,0,512,256);
  g.fillStyle=g.strokeStyle='#ffe7b7';g.lineWidth=6;
  g.strokeRect(12,12,488,232);g.strokeRect(524,12,488,232);
  g.textAlign='center';g.textBaseline='middle';g.font='900 210px Helvetica';
  g.fillText('← B',256,142);g.fillText('A →',768,142);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'sugar-porcelain-enamel',roughness:.46,map});
  box(k.darkWood,38,.35,42.93,52,.57,43.04);
  box(k.darkWood,38,3.18,42.91,52,3.44,43.04);
  for(const x of [38.18,42.48,47.52,51.82]){
    box(k.wood,x-.12,.35,42.855,x+.12,3.35,43.045);
    for(const y of [.5,3.13])beam(k.iron,[x,y,42.85],[x,y,42.824],.052,.052,8);
  }
  for(const [x,X] of [[38.28,42.38],[47.62,51.72]]){
    beam(k.wood,[x,.54,42.96],[X,3.21,42.96],.067,.104);
    beam(k.wood,[X,.54,42.96],[x,3.21,42.96],.067,.104);
  }
  box(k.darkWood,42.73,1.49,42.84,47.27,2.77,43.05);
  face(mat,[[47.2,1.58,42.833],[42.8,1.58,42.833],[42.8,2.68,42.833],[47.2,2.68,42.833]],
    [0,0,-1],1,[[0,0],[1,0],[1,1],[0,1]]);
}

// Soft occlusion under heavy props, also visible in low-quality modes
// without screen-space contact shadows. Split at the removable yard slab.
function groundContacts(T,l,draw,lids){
  const side=128,alpha=new Uint8Array(side*side*4);
  for(let i=0;i<side*side;i++){
    const x=(i%side-63.5)/64,y=((i>>7)-63.5)/64;
    const edge=Math.max(0,1-(x**4+y**4)**.25);
    alpha[4*i+3]=Math.round(255*Math.min(1,edge*3.4));
  }
  const map=new T.DataTexture(alpha,side,side);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const shadow=new T.MeshBasicMaterial({name:'sugar-contact',map,color:0x000000,opacity:.37,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  for(const {x,y,z,w,d,kind} of l.props){
    if(y>0)continue;
    const batch=y===0&&x>=36&&x<=60&&z>58&&z<76?lids:draw;
    const patch=(X,Z,u,v)=>batch.face(shadow,rect(X-u,Z-v,X+u,Z+v,y+.01),up,1,[[0,0],[0,1],[1,1],[1,0]]);
    patch(x,z,w*.59+.08,d*.6+.11);
    if(kind==='table')for(const a of [-1,1])for(const b of [-1,1])patch(x+a*1.09,z+b*.63,.29,.23);
  }
}

function markings(T,l,draw){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');
  g.fillStyle=g.strokeStyle='#b82d1c';g.lineWidth=26;g.font='900 380px Arial';
  g.textAlign='center';g.textBaseline='middle';
  for(const [i,id] of ['A','B'].entries()){
    g.beginPath();g.arc(256+i*512,256,229,0,2*Math.PI);g.stroke();
    g.fillText(id,256+i*512,275);
  }
  // Irregular paint loss, worn off at the floorboard joints.
  g.globalCompositeOperation='destination-out';
  for(let i=0;i<18000;i++)g.fillRect(512+512*Math.sin(i*414.17),256+256*Math.cos(i*5.83),1+i%6,1);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const paint=new T.MeshStandardMaterial({name:'sugar-site-paint',map,roughness:.73,alphaTest:.38,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  for(const [i,[x,,z]] of Object.values(l.goals).entries()){
    const u=i/2;
    draw.face(paint,rect(x-1.86,z-1.86,x+1.86,z+1.86,.008),up,1,[[u,1],[u,0],[u+.5,0],[u+.5,1]]);
  }
}

export function buildArt(G,root,l){
  const T=G.THREE,k=materials(G),draw=createChasmMesher(T,k),lids=createChasmMesher(T,k);
  const roofs=new T.Group();roofs.name='sugar-shack-roofs';root.add(roofs);
  buildLandscape(G,root,l,k,draw);
  const bands=buildWalls(l,k,draw);
  yard(l,k,draw);
  directions(T,k,draw);
  groundContacts(T,l,draw,lids);
  // Two flagstone hearths protect the planks under the fireboxes.
  for(const x of [21,29]){
    draw.face(k.darkStone,rect(x-2.97,21.11,x+2.97,25.68,.003),up);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const X=x-2.96+i*.986,Z=21.12+j*1.136;
      draw.face(k.plaster,rect(X,Z,X+.975,Z+1.126,.005),up,.44+.08*Math.sin(i*14+j));
    }
  }
  const {rainFaces}=buildTimber(G,root,l,k,draw,lids);
  const props=buildProps(G,root,l,k,draw);
  cellar(l,k,draw,lids,props.lampSites);
  dressCellar(T,l,k,draw,props.lampSites);
  indoorLight(T,l,k,props.lampSites);
  markings(T,l,draw);
  draw.build(root);lids.build(roofs);
  root.traverse(o=>{
    if(o.material?.name==='sugar-contact')o.castShadow=o.receiveShadow=false;
    if(o.material===k.wood||o.material===k.darkWood||o.material?.userData?.sugarJoinery)dressTimber(T,o.geometry);
  });
  const deck=root.getObjectByName('sugar-shack-cellar-top');
  const cutaway=on=>{roofs.visible=deck.visible=!on;props.cutaway(on);};
  return {kit:k,rainFaces,lampSites:props.lampSites,bands,cutaway,update:props.update};
}
