import {createChasmMesher} from '../../shared/chasm-art.js';
import {hillNoise,thawGround,thawSurface} from './thaw.js';
import {firs,forestKit} from './woodland.js';

export {thawSurface};
const tau=2*Math.PI;
const {sin,cos}=Math;
const up=[0,1,0];

function hillside(x,z){
  const distance=Math.max(0,Math.abs(x-50)-50,Math.abs(z-50)-50);
  const roll=hillNoise(x*.023,z*.023)+.39*hillNoise(x*.056,z*.056);
  return Math.min(29,distance*.34)*roll*Math.min(1,distance*.038);
}

// Evaluate the actual triangle under each non-playable root, including those
// planted on the steep slopes of the opposite ridge.
function height(x,z){
  const i=Math.floor(x/5)*5,j=Math.floor(z/5)*5;
  const u=(x-i)/5,v=(z-j)/5;
  const a=hillside(i,j),b=hillside(i+5,j),c=hillside(i+5,j+5),d=hillside(i,j+5);
  return u>v?a*(1-u)+b*(u-v)+c*v:a*(1-v)+d*(v-u)+c*u;
}

function drifts(draw,snow,x,y,z,r,seed){
  function edge(j,t){
    const a=tau*j/15;
    const w=t*r*(1+.14*sin(a*3+seed)+.15*cos(a*5)+.07*sin(a*7+seed));
    return [x+w*sin(a),y+r*(t===1?-.011:.084+.033*sin(4*a+seed)),z+w*.59*cos(a)];
  }
  for(let j=0;j<15;j++){
    const p=edge(j,.68),q=edge(j+1,.68);
    draw.face(snow,[edge(j,1),edge(j+1,1),q,p],up,.86);
    draw.face(snow,[p,q,[x,y+r*.16,z]],up,.99);
  }
}

function enamelStamp(T){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const c=canvas.getContext('2d');c.translate(96,96);
  c.fillStyle='#eee1c0';c.strokeStyle='#8f3426';c.lineWidth=7;
  c.beginPath();c.arc(0,0,89,0,tau);c.fill();c.stroke();
  c.fillStyle='#a23520';
  c.fill(new Path2D('M-4 66 L-2 37 -33 42 -29 30 -65 3 -53 -2 -59 -24 -39 -20 -34 -31 -19 -10 -24 -50 -12 -44 0 -67 12 -44 24 -50 19 -10 34 -31 39 -20 59 -24 53 -2 65 3 29 30 33 42 2 37 4 66Z'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'sugar-bucket-enamel',map,alphaTest:.5,roughness:.39});
}

function sapSystem(T,kit,draw,trees,layout){
  const {lathe,beam}=draw;
  const blue=new T.MeshStandardMaterial({name:'sugar-saplines',color:0x146b9c,
    roughness:.224,vertexColors:true});
  const stamp=enamelStamp(T);
  const lines=Array.from({length:9},()=>[]);
  for(const tree of trees){
    const {x,y=0,z,r}=tree;
    // Tie the lines down the rows, never across the centre of the lanes.
    const row=x<0?4:z>100?5:x<12?0:x<24&&z>44&&z<82?1:x>89?2:z>90?3:
      z<15?6:x>28&&x<36&&z>45?7:x>65&&x<74&&z>45&&z<80?8:-1;
    if(row<0)continue;
    const az=row===0||row===4?0:row===3||row===5?-Math.PI/2:row===6?Math.PI/2:Math.PI;
    const side=cos(az),front=sin(az),H=y+1.41+.09*sin(x+z);
    lines[row].push({x,z,r,H});
    lathe(blue,x,H-.024,z,[[0,r+.018],[.011,r+.026],[.038,r+.026],[.049,r+.018]],12);
    if(row===4||row===5)continue;
    const X=x+(r+.164)*side,Z=z+(r+.164)*front;
    beam(kit.steel,[x,H,z],[X+.032*side,H,Z+.032*front],.026,.026,7);
    beam(kit.brass,[x+r*side,H,z+r*front],[X-.07*side,H,Z-.07*front],.049,.049,8);
    lathe(kit.brass,X,H-.127,Z,[[0,.024],[.088,.024],[.092,.039],[.157,.039]],8);
    // Tapered galvanized pail. The rolled conical lid catches bark dust
    // and rain while the brass spile drains through its centre.
    lathe(kit.steel,X,H-.469,Z,[[0,.104],[.022,.109],[.169,.134],[.175,.139],[.18,.136],
      [.278,.151],[.289,.161],[.298,.16],[.3,.173],[.316,.173],[.363,.044]],16);
    // Curve the enamel mark over the same taper, above the bottom seam.
    const point=(t,h)=>{
      const angle=az+(t-.5)*1.017+.69*side,rad=.115+.019*h;
      return [X+rad*cos(angle),H-.43+.12*h,Z+rad*sin(angle)];
    };
    for(let i=0;i<4;i++){
      const a=i/4,b=a+.25;
      draw.face(stamp,[point(a,0),point(b,0),point(b,1),point(a,1)],[side,0,front],1,[[a,0],[b,0],[b,1],[a,1]]);
    }
    lathe(kit.iron,X,H-.465,Z,[[0,.108],[.007,.111]],12);
    for(const s of [-1,1]){
      const lug=[X-.154*front*s,H-.204,Z+.154*side*s];
      const elbow=[X-.126*front*s,H-.034,Z+.126*side*s];
      beam(kit.iron,[X-.146*front*s,H-.204,Z+.146*side*s],lug,.013,.013,6);
      beam(kit.iron,lug,elbow,.006);
      beam(kit.iron,elbow,[X,H+.023,Z],.006);
    }
  }
  // Leave a gap in a run wherever a fence or log stack breaks the row.
  const obstacles=layout.boxes.filter(b=>b.kind!=='maple'&&b.max[1]>.81&&b.min[1]<1.61)
    .map(b=>new T.Box3(new T.Vector3(...b.min),new T.Vector3(...b.max)).expandByScalar(.18));
  const hit=new T.Vector3();
  for(const [i,row] of lines.entries()){
    const axis=i===3||i===5||i===6?'x':'z';
    row.sort((a,b)=>a[axis]-b[axis]);
    for(let j=1;j<row.length;j++){
      const prev=row[j-1],next=row[j],dx=next.x-prev.x,dz=next.z-prev.z,length=Math.hypot(dx,dz);
      if(length>17||Math.abs(axis==='x'?dz:dx)>8.3)continue;
      // The tube starts sagging at the tie on the bark. A centre-to-centre
      // curve would leave the trunk below its anchor on the tight turns.
      const tie=({x,z,H,r},s)=>[x+s*(r+.02)*dx/length,H,z+s*(r+.02)*dz/length];
      const a=tie(prev,1),b=tie(next,-1);
      const ray=new T.Ray(new T.Vector3(a[0],1,a[2]),new T.Vector3(dx,0,dz).normalize());
      if(obstacles.some(box=>ray.intersectBox(box,hit)&&hit.distanceTo(ray.origin)<length))continue;
      const steps=Math.ceil(length*.69)+2;
      const p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5);
      mid.y-=Math.min(.077*length,.71);
      const line=new T.QuadraticBezierCurve3(p,mid,q);
      draw.model(new T.Mesh(new T.TubeGeometry(line,steps,.021,8),blue));
      for(const t of [0,1]){
        const collar=line.getPoint(t).toArray();
        const end=line.getPoint(t+(t?-.098:.098)/length).toArray();
        beam(kit.iron,collar,end,.034,.034,7);
      }
    }
  }
}

// A few folded leaves caught in the melt rings, and crushed gravel kicked
// out to the shoulder of the farm track. Never scatter over an open stair.
function scatter(T,draw,layout,random,outdoors){
  const leaf=new T.MeshStandardMaterial({name:'sugar-litter',color:0x975837,roughness:.88,vertexColors:true});
  const grit=new T.MeshStandardMaterial({name:'sugar-grit',color:0x736458,roughness:.88,vertexColors:true});
  const half=[[0,1],[.25,.47],[.42,.58],[.36,.12],[.92,.27],[.77,.02],[.96,-.1],[.49,-.46],[.05,-.38],[.04,-.97]];
  for(const tree of layout.trees)for(let i=0;i<13;i++){
    const az=random()*tau,d=.68+3.6*random()**2;
    const x=tree.x+cos(az)*d,z=tree.z+sin(az)*d;
    if(!outdoors(x,z,.16))continue;
    const a=random()*tau,r=.043+random()*.064,t=.44+random()*.74;
    const point=([u,v],side)=>[x+r*(u*side*cos(a)+v*sin(a)),.006+r*.18*Math.abs(u),
      z+r*(u*side*sin(a)-v*cos(a))];
    for(const side of [-1,1])for(let j=1;j<half.length;j++)
      draw.face(leaf,[[x,.005,z],point(half[j-1],side),point(half[j],side)],up,t*(1+side*.18));
  }
  for(let i=0;i<1600;i++){
    const x=4+random()*92,z=6+random()*89;
    if(!outdoors(x,z,.22)||thawSurface(x,z)==='snow')continue;
    for(let j=0;j<3;j++){
      const a=x+.29*random()-.145,b=z+.29*random()-.145;
      const r=.016+.03*random(),t=.54+random()*.96;
      const p=k=>[a+r*cos(k*tau/5),-.004,b+.71*r*sin(k*tau/5)];
      for(let k=0;k<5;k++)draw.face(grit,[p(k),p(k+1),[a+.22*r,.49*r,b]],up,t);
    }
  }
}

// Flattened tussocks beside the rails and under the tapped trees. Each
// leaf has a folded base, arched shoulder and narrow drooping point.
function sedges(T,draw,layout,random,outdoors){
  const straw=new T.MeshLambertMaterial({name:'sugar-sedge',side:T.DoubleSide,color:0xb5955d,vertexColors:true});
  function bunch(x,z){
    if(!outdoors(x,z,.38))return;
    const scale=.13+random()*.23;
    for(let i=0;i<8;i++){
      const a=i*2.4+random()*.63,dx=cos(a),dz=sin(a);
      const h=scale*(.47+.56*random()),spread=scale*(.17+.68*random());
      const tone=.4+.81*random(),s=.013+.023*random();
      const point=(t,y,r)=>[x+spread*dx*t+s*dz*r,h*y,z+spread*dz*t-s*dx*r];
      const root=point(.11,-.025,-.5),base=point(.11,-.025,.5),
        middle=point(.47,.91,.04),left=point(.44,.78,-.33),right=point(.44,.78,.33);
      const tip=point(1.13,.32+random()*.81,0);
      draw.face(straw,[root,base,middle],up,tone*.67);
      draw.face(straw,[root,middle,left],up,tone*.82);
      draw.face(straw,[base,right,middle],up,tone);
      draw.face(straw,[middle,tip,left],up,tone*1.09);
      draw.face(straw,[middle,right,tip],up,tone*1.22);
    }
  }
  for(const {x,z,r} of layout.trees)for(let j=0;j<3;j++){
    const a=random()*tau,d=r+.41+random()*1.37;
    bunch(x+d*sin(a),z+d*cos(a));
  }
  for(const {x,z,X,Z} of layout.fences){
    const length=Math.hypot(X-x,Z-z);
    for(let d=.7;d<length;d+=1.7+random()*2.9){
      const side=random()<.5?-.38:.38;
      const u=x===X?x+side:x+(X-x)*d/length,v=z===Z?z+side:z+(Z-z)*d/length;
      if(thawSurface(u,v)==='snow')bunch(u,v);
    }
  }
  return straw;
}

export function buildLandscape(G,root,layout,kit,draw){
  const T=G.THREE;
  let seed=46291;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+random()*(b-a);
  const soil=thawGround(T,layout,kit);
  // Continue right up to the first uphill grid lines outside the fence.
  function groundTop({min,max},mesh){
    const x=min[0],z=min[2],X=max[0],Z=max[2],y=max[1];
    mesh.face(soil,[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],up);
  }
  for(const tile of layout.ground)groundTop(tile,draw);
  for(const [x,z,X,Z] of [[0,0,100,5],[0,96,100,100],[0,5,4,96],[96,5,100,96]])
    groundTop({min:[x,0,z],max:[X,0,Z]},draw);
  const lid=createChasmMesher(T,kit),cap=new T.Group();
  groundTop(layout.cellar,lid);
  lid.build(cap);cap.name='sugar-shack-cellar-top';root.add(cap);
  const group=new T.Group();group.name='sugar-shack-forest';root.add(group);
  const woodland=createChasmMesher(T,kit);
  const {maple,grass,sapling,brush,shoots}=forestKit(T,kit,woodland,random,G.time);
  const point=(x,z)=>[x,hillside(x,z),z];
  for(let x=-110;x<210;x+=5)for(let z=-110;z<210;z+=5){
    if(x>=0&&x<100&&z>=0&&z<100)continue;
    const a=point(x,z),b=point(x+5,z),c=point(x+5,z+5),d=point(x,z+5);
    woodland.face(soil,[a,b,c],up);
    woodland.face(soil,[a,c,d],up);
  }
  // Dense layers receding up the hill. Only the front row beyond the fence
  // requires modelled upper branches, individual tap hardware and sap lines.
  const taps=layout.trees.slice();
  for(let x=-92;x<192;x+=6.4)for(let z=-92;z<192;z+=6.4){
    const X=x+range(.26,4.74),Z=z+range(.26,4.74);
    const distance=Math.max(Math.abs(X-50),Math.abs(Z-50))-50;
    if(distance<1.37||distance>90||(distance>14&&random()<.4))continue;
    const y=height(X,Z),az=Math.atan2(50-Z,50-X)+Math.PI/2+range(-.45,.45);
    if(distance<7&&random()<.78){
      const tree={x:X,z:Z,y,r:range(.19,.37)};
      maple(tree,false);
      if(distance<4.6&&(X<0||Z>100))taps.push(tree);
      for(let j=0;j<7;j++){
        const u=X+range(-1,1),v=Z+range(-1,1);
        grass(u,height(u,v),v);
      }
    }else{
      sapling(X,y-.24,Z,range(9.4,20),az);
      if(distance<41&&random()<.34)sapling(X+2,height(X+2,Z)-.13,Z,range(2.4,8.7),az);
    }
  }
  for(const tree of layout.trees)maple(tree);
  sapSystem(T,kit,draw,taps,layout);

  function outdoors(x,z,r){
    return layout.ground.some(({min,max})=>min[0]<=x-r&&max[0]>=x+r&&min[2]<=z-r&&max[2]>=z+r)
      &&!layout.roofs.some(a=>x+r>a.x0&&x-r<a.x1&&z+r>a.z0&&z-r<a.z1);
  }
  // Staggered saplings and low brush along the split rails. The taller
  // stems stay outside the fence to keep the flanking lanes readable.
  for(const {x,z,X,Z,boundary} of layout.fences){
    if(!boundary)continue;
    const length=Math.hypot(X-x,Z-z);
    for(let d=1;d<length;d+=range(.62,2.63)){
      const offset=range(.35,3.7),u=x+d*(X-x)/length+(z===Z?0:x<50?-offset:offset);
      const v=z+d*(Z-z)/length+(x===X?0:z<50?-offset:offset);
      if(u>52&&u<66&&v>95)continue;
      brush(u,0,v,range(.51,1.65));
      if(random()<.14)sapling(u,0,v,range(2.1,5.9),random()*tau);
    }
  }
  for(const {x,z,r} of layout.trees)for(let j=0;j<6;j++){
    const a=random()*tau,d=r+range(.2,1.33);
    const u=x+cos(a)*d,v=z+sin(a)*d;
    if(outdoors(u,v,.27)&&thawSurface(u,v)==='snow')brush(u,0,v,range(.26,.68));
  }
  for(let i=0;i<1200;i++){
    const x=range(0,100),z=range(0,100);
    if(!outdoors(x,z,.23)||thawSurface(x,z)!=='snow')continue;
    grass(x,0,z);
    if(i%4===0){
      const r=range(.52,2.05);
      if(outdoors(x,z,r*1.36))drifts(draw,soil,x,0,z,r,z);
    }
    if(Math.max(Math.abs(x-50),Math.abs(z-50))>47.4&&i%3===0)
      sapling(x,0,z,range(.9,3.8),random()*tau);
  }
  scatter(T,woodland,layout,random,outdoors);
  const straw=sedges(T,woodland,layout,random,outdoors);
  const fir=firs(T,woodland,height,random);
  woodland.build(group);
  for(const mesh of group.children){
    if([shoots,soil,straw,fir].includes(mesh.material))mesh.castShadow=false;
  }
  return group;
}
