import { createChasmMesher } from '../../shared/chasm-art.js';
import { roadFilm } from './fleet.js';
import { van, tractor } from './vehicles.js';
import { tank, boilers } from './boilers.js';
import { garlands, gallery, placeSettings } from './dining.js';
import { sugarPrints } from './sugar-prints.js';

const sides=[-1,1], tau=Math.PI*2;
const up=[0,1,0];

function texture(T,size,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  paint(canvas.getContext('2d'),size);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

// Sixteen sawn maple ends share one atlas. Bark, off-centre annual rings,
// radial splits and saw marks remain readable from the lane.
function endGrain(c) {
  let seed=49;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<16;j++) {
    c.save();
    c.translate((j%4)*256,Math.floor(j/4)*256);
    c.fillStyle=j%2?'#51311d':'#3c2619';
    c.fillRect(0,0,256,256);
    c.beginPath();
    for(let i=0;i<72;i++){
      const a=i*tau/72,r=107+random()*6+3*Math.sin(a*7+j);
      c.lineTo(128+r*Math.cos(a),128+r*Math.sin(a));
    }
    c.clip();
    // Dark, rain-stained heartwood surrounded by a paler sapwood collar.
    const aged=j%4===0,lightness=aged?41+random()*8:54+random()*21;
    const heart=c.createRadialGradient(126,118,9,128,128,111);
    const pigment=(s,l)=>'hsl('+(aged?26:33)+','+s+'%,'+(lightness+l)+'%)';
    heart.addColorStop(0,pigment(39,-18));
    heart.addColorStop(.58,pigment(48,-6));
    heart.addColorStop(.78,pigment(43,5));
    heart.addColorStop(1,pigment(31,-6));
    c.fillStyle=heart;
    c.fillRect(0,0,256,256);
    for(let i=0;i<320;i++){
      c.fillStyle=i%2?'#fff8e213':'#431c0e14';
      c.fillRect(random()*256,0,.3+random()*1.6,256);
    }
    c.translate(112+random()*32,112+random()*32);
    c.rotate(random()*tau);
    for(let r=3;r<147;r+=3+random()*3){
      c.beginPath();
      for(let i=0;i<=48;i++){
        const a=i*tau/48,rad=r*(1+.023*Math.sin(5*a))+.88*random();
        c.lineTo(rad*Math.cos(a),rad*.931*Math.sin(a));
      }
      c.strokeStyle=random()<.42?'#65280583':'#70330d54';
      c.lineWidth=.8+random()*2;
      c.stroke();
    }
    for(let i=0;i<3;i++){
      c.rotate(1+random()*2);
      c.beginPath();c.moveTo(99*random(),0);c.lineTo(89,-3);
      c.lineTo(139,-1);c.lineTo(139,3);c.lineTo(89,-1);
      c.fillStyle='#553424ac';c.fill();
    }
    c.restore();
  }
}

function gingham(c,n) {
  c.fillStyle='#b42b1f';c.fillRect(0,0,n,n);
  for(let i=0;i<n;i+=64) {
    for(const [offset,width,color] of [[0,29,'#290f12a5'],[37,2,'#ffdbacbe'],[50,4,'#2d151297']]){
      c.fillStyle=color;
      c.fillRect(i+offset,0,width,n);c.fillRect(0,i+offset,n,width);
    }
  }
  c.fillStyle='#ffe4bf2f';
  for(let i=0;i<n;i+=3) {c.fillRect(i,0,1,n);c.fillRect(0,i,n,1);}
}

function palette(G,k) {
  const T=G.THREE;
  const finish=(name,color,roughness,metalness=0,extras={})=>new T.MeshStandardMaterial({
    name:'sugar-shack-'+name,color,roughness,metalness,side:T.DoubleSide,vertexColors:true,...extras
  });
  const paint=G.mats.get('paint_green');
  const enamel={normalMap:paint.normalMap,roughnessMap:paint.roughnessMap,normalScale:new T.Vector2(.2,.2)};
  const cloth=texture(T,512,gingham);
  cloth.wrapS=cloth.wrapT=T.RepeatWrapping;
  const kit={
    ...k,prints:sugarPrints(T),
    green:finish('orchard-enamel',0x487c43,.68,.22,enamel),
    yellow:finish('wheel-enamel',0xfcb543,.61,.24,enamel),
    black:finish('van',0x202a34,.52,.45,enamel),
    rubber:finish('rubber',0x222122,.92,0,{bumpMap:k.gravel.map,bumpScale:.0011}),
    cut:finish('end-grain',0xffffff,.94,0,{map:texture(T,1024,endGrain)}),
    cloth:finish('table-runner',0xffffff,.9,0,{map:cloth}),
    stick:finish('maple-stick',0xffda8f,.71),
    syrup:finish('amber',0xdb7116,.16,.04,{emissive:0x8e3b09,emissiveIntensity:.24})
  };
  for(const m of [kit.green,kit.yellow,kit.rubber,kit.fleet])roadFilm(m,k.gravel.map);
  return kit;
}

// Interlock whole rounds and split billets. The half logs share annual
// rings but have separate lengths and flat, pale cleaved faces.
function logs(k,{box,face},{x,y,z,w,h,d}) {
  let seed=Math.round(x*5137+z*92773);
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rack=w>=4.9,scale=.354+.067*random(),split=.12+random()*.56;
  const cols=Math.round((w-.18)/scale),rows=Math.round(h/(scale*.91));
  const a=(w-.18)/cols,b=h/(rows+.15),tone=.62+random()*.37;
  box(k.darkWood,x-w/2+.31,y+.17,z-d/2+.33,x+w/2-.31,y+h-b-.17,z+d/2-.33,{shade:.24});
  for(let j=0;j<rows;j++) {
    const n=cols-j%2,top=j===rows-1;
    const start=top?Math.floor(random()*2.4):0,end=top?n-Math.floor(random()*2.4):n;
    for(let i=start;i<end;i++) {
      const X=x+a*(i-(n-1)*.5+.096*(random()-.5)),Y=y+b*(j+.575+(j?.114*(random()-.5):0));
      const variant=Math.floor(random()*16),radius=.924+.118*random();
      const halves=random()<split,angle=random()*tau,count=halves?8:7;
      const length=halves?5:count;
      for(let part=0;part<(halves?2:1);part++){
        const points=[],uv=[];
        for(let m=0;m<length;m++){
          const t=angle+part*Math.PI+tau*m/count,c=Math.cos(t),s=Math.sin(t);
          const gap=halves?.009:0;
          points.push([X+c*a*.528*radius-gap*Math.sin(angle+part*Math.PI),
            Y+s*b*.611*radius+gap*Math.cos(angle+part*Math.PI)]);
          uv.push([(variant%4+.5+.49*c)/4,(Math.floor(variant/4)+.5+.49*s)/4]);
        }
        const [lo,hi]=sides.map(side=>{
          const reach=.17*random()**1.7;
          const end=points.map(([u,v])=>[u,v,z+side*(d/2-(rack?.074:0)-reach)]);
          face(k.cut,end,[0,0,side],tone*(1.13-reach*2.21)*(.72+.36*random()),uv);
          return end;
        });
        for(let m=0;m<length;m++){
          const l=(m+1)%length,cleft=halves&&l===0;
          const normal=[lo[l][1]-lo[m][1],lo[m][0]-lo[l][0],0];
          face(cleft?k.wood:k.darkWood,[lo[m],lo[l],hi[l],hi[m]],normal,.56+.73*random());
        }
      }
    }
  }
  // A pair of side cleats holds each pile. Tall stacks get upright stakes
  // on the long faces too, tied to the skids by iron straps.
  for(const s of sides){
    const v=z+s*(d/2-.048),posts=rack?[-1,0,1]:[-1,1];
    for(const t of posts){
      const u=x+t*(w/2-.091),Z=rack?v:z+s*(d/2-.164),H=y+h-.026-random()*.123;
      box(k.wood,u-.085,y,Z-.043,u+.085,H,Z+.043,{shade:.69});
      for(const top of [H-.16,y+.075]) {
        box(k.iron,u-.091,top,Z-.047,u+.091,top+.061,Z+.047);
        const rivet=(du,dy)=>[u+du,top+.03+dy,Z+s*.049];
        face(k.steel,[rivet(-.017,0),rivet(0,.017),rivet(.017,0),rivet(0,-.017)],[0,0,s]);
      }
    }
    const U=x+s*(w/2-.061);
    for(const Y of [y+.071,y+h-.24])box(k.darkWood,U-.06,Y,z-d/2+.086,U+.06,Y+.088,z+d/2-.086);
    if(rack)box(k.darkWood,x-w/2+.11,y,v-.038,x+w/2-.11,y+.129,v+.038);
  }
}

// Reuse the bracing pattern from Gorge's shipping cases. The brown
// slatted panels and forged fasteners use the barn's material batches.
function crate(k,{box,beam,face},{x,y,z,w,h,d}) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  box(k.wood,a+.066,y+.025,c+.066,b-.066,y+h-.024,e-.066,{shade:.72});
  for(const X of [a+.052,b-.052]) {
    for(const Z of [c+.052,e-.052]) box(k.wood,X-.052,y,Z-.052,X+.052,y+h,Z+.052);
    for(const v of [y+.064,y+h-.066]) box(k.wood,X-.051,v-.063,c+.08,X+.051,v+.063,e-.08);
    beam(k.wood,[X,y+.119,c+.125],[X,y+h-.125,e-.125],.041,.059);
  }
  for(const Z of [c+.052,e-.052]) {
    const s=Z<z?-1:1;
    for(const v of [y+.064,y+h-.066]) box(k.wood,a+.08,v-.063,Z-.051,b-.08,v+.063,Z+.051);
    beam(k.wood,[a+.129,y+.132,Z],[b-.128,y+h-.132,Z],.041,.062);
    for(const u of [a+.059,b-.059]) for(const v of [y+.062,y+h-.062]) {
      const p=(dx,dy)=>[u+dx,v+dy,Z+s*.055];
      face(k.iron,[p(-.022,0),p(0,-.022),p(.022,0),p(0,.022)],[0,0,s]);
    }
  }
  for(let i=0;i<6;i++) {
    const v=c+.11+(d-.22)*i/6,V=v+(d-.22)/6-.009;
    face(k.wood,[[a+.112,y+h,v],[a+.112,y+h,V],[b-.112,y+h,V],[b-.112,y+h,v]],up,.72+.117*(i%3));
  }
}

function barrels(k,{face},{x,y,z,w,h,d}) {
  const n=14,r=.245*Math.min(w,d);
  for(const a of sides) for(const b of sides) {
    const X=x+a*w*.229,Z=z+b*d*.25,phase=x+z+a+b;
    const row=[[0,.87],[.087,.915],[.116,.924],[.298,.975],[.323,.985],
      [.5,1],[.677,.985],[.702,.975],[.884,.924],[.913,.915],[1,.87]];
    const point=(i,v,t)=>[X+r*t*Math.sin(phase+tau*i/n),y+v*h,Z+r*t*Math.cos(phase+tau*i/n)];
    for(let i=0;i<n;i++) {
      const ang=phase+tau*(i+.5)/n,shade=.59+.33*Math.cos(5.59*i+phase)**2;
      for(let j=1;j<row.length;j++) {
        const hoop=[2,4,7,9].includes(j);
        const p=(i,j)=>point(i,...row[j]);
        face(hoop?k.iron:k.wood,[p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j)],
          [Math.sin(ang),0,Math.cos(ang)],hoop?1:shade);
      }
    }
    face(k.wood,Array.from({length:n},(_,i)=>point(i,1,.87)),up,.74);
    face(k.darkWood,Array.from({length:8},(_,i)=>[X+.186+.042*Math.cos(tau*i/8),y+h+.003,Z+.042*Math.sin(tau*i/8)]),up);
  }
}

function table(k,draw,p) {
  const {box,beam}=draw,{x,y,z,w,h,d}=p;
  const top=y+h;
  for(let i=0;i<5;i++){
    const v=z-.44+i*.176;
    box(k.wood,x-w/2,top-.105,v,x+w/2,top,v+.169,{shade:.89+.083*(i%3)});
  }
  for(const s of sides) {
    const X=x+s*(w/2-.42),Z=z+s*(d/2-.14);
    box(k.wood,x-w/2,y+.436,Z-.14,x+w/2,y+.51,Z+.14);
    box(k.darkWood,X-.063,y+.337,z-.78,X+.063,y+.436,z+.78);
    for(const t of sides){
      beam(k.wood,[X,y+.033,z+t*.693],[X,top-.057,z+t*.135],.063,.079);
      beam(k.iron,[X-.076,y+.392,z+t*.482],[X+.076,y+.392,z+t*.482],.027,.027,6);
    }
    beam(k.wood,[X,y+.357,z],[x+s*.45,top-.09,z],.039,.046);
  }
  placeSettings(k,draw,p);
}

function trough(k,{box,beam,face},{x,y,z,w,h,d}) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,top=y+h;
  box(k.wood,a,top-.31,c,b,top-.09,e);
  box(k.snow,a+.056,top-.097,c+.056,b-.056,top-.009,e-.056);
  for(const v of [c+.032,e-.032]) box(k.wood,a,top-.116,v-.032,b,top,v+.032);
  for(const u of [a+.075,b-.075]) {
    box(k.wood,u-.075,top-.116,c+.065,u+.075,top,e-.065);
    for(const v of [c+.109,e-.109]){
      box(k.wood,u-.071,y,v-.071,u+.071,top-.26,v+.071);
      beam(k.darkWood,[u,y+.33,v],[u+Math.sign(x-u)*.64,top-.29,v],.034,.048);
      box(k.iron,u-.073,y,v-.073,u+.073,y+.087,v+.073);
    }
    beam(k.darkWood,[u,y+.34,c+.109],[u,y+.34,e-.109],.042);
    for(const height of [top-.16,top-.269])beam(k.brass,[u,height,e],[u,height,e+.012],.021,.021,6);
  }
  box(k.darkWood,a+.18,top-.302,e,b-.18,top-.118,e+.021);
  const point=(u,t)=>[x+u,top+t,e+.024];
  face(k.prints.material,[point(-1.51,-.291),point(1.51,-.291),point(1.51,-.129),point(-1.51,-.129)],
    [0,0,1],1,k.prints.charts.taffy);
  // Maple taffy poured onto packed snow, with wooden rolling sticks.
  for(let i=-4;i<=4;i++) {
    const X=x+i*.35,length=.576+.052*Math.sin(15*X);
    const syrup=t=>[X+.036*Math.sin(t*8+i),top-.006,z-.38+t*length];
    for(let j=0;j<8;j++) beam(k.syrup,syrup(j/8),syrup((j+1)/8),.042,.014);
    const [u,,v]=syrup(1),angle=.75+.18*Math.cos(X*7);
    const at=t=>[u+t*Math.cos(angle),top+.042+t*.076,v+.023+t*Math.sin(angle)];
    beam(k.stick,at(-.068),at(.252),.015,.006);
    for(let j=-2;j<=2;j++){
      const r=.039+.009*Math.cos(j+X)+.004*Math.sin(i*6.8);
      beam(k.syrup,at(j*.026-.014),at(j*.026+.014),r,r,11);
    }
  }
}

// Taffy tools hang on the blind stretch of wall between the pavilion's
// double doors and the corner post. The shallow hooks mirror the sash depth.
function taffyRack(k,{face,box,beam}){
  box(k.darkWood,84.98,1.35,42.03,86.62,2.46,42.119);
  const p=(x,y)=>[x,y,42.122];
  face(k.prints.material,[p(85.03,1.4),p(86.57,1.4),p(86.57,2.41),p(85.03,2.41)],
    [0,0,1],1,k.prints.charts.roll);
  for(const y of [1.319,2.448])box(k.wood,84.92,y,42.025,86.68,y+.059,42.16);
  box(k.darkWood,86.84,2.21,42.035,88.43,2.386,42.114);
  for(let i=0;i<4;i++){
    const x=87.052+.386*i,y=1.55+.105*(i%2);
    const pin=(v,a,b,r,m)=>beam(m,[x,v,a],[x,v,b],r,r,16);
    pin(2.3,42.09,42.175,.027,k.iron);
    pin(2.3,42.173,42.194,.042,k.brass);
    beam(k.iron,[x,y+.11,42.15],[x,2.323,42.15],.024);
    beam(k.wood,[x,2.002,42.15],[x,2.242,42.15],.043,.029,8);
    if(i===1){
      box(k.wood,x-.079,y-.08,42.137,x+.079,y+.205,42.165);
    }else{
      const r=i===2?.116:.16;
      pin(y,42.073,42.159,r,k.iron);
      pin(y,42.157,42.178,r*.97,k.brass);
      pin(y,42.176,42.183,r*.86,k.steel);
    }
  }
}

export function buildProps(G,root,layout,kit,draw) {
  const T=G.THREE,k=palette(G,kit);
  const upper=new T.Group(),stacks=createChasmMesher(T,k);
  upper.name='sugar-shack-chimneys-and-cellar-deck-props';
  const {min,max}=layout.cellar;
  const models={tank,table,trough,logs,barrels,crate,tractor,van};
  // In the cutaway the cordwood and crates go with their supporting slab.
  for(const p of layout.props) {
    const onDeck=p.y>=max[1]&&p.x>=min[0]&&p.x<=max[0]&&p.z>=min[2]&&p.z<=max[2];
    models[p.kind]?.(k,onDeck?stacks:draw,p);
  }
  taffyRack(k,draw);
  gallery(k,draw,layout);
  garlands(k,stacks,layout);
  const {lampSites,vapor,update}=boilers(G,layout,k,draw,stacks);
  stacks.build(upper);
  upper.add(vapor);
  root.add(upper);
  return {lampSites,update,cutaway(on){upper.visible=!on;}};
}
