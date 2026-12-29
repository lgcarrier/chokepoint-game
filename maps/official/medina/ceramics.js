import {ribbonUV} from './inlay.js';

// Fired zellige. The star, petals and borders use a single continuous
// ceramic repeat, with recessed grout and slight colour variation per tile.
export function ceramics(T){
  let seed=2417;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function canvas(side){
    const c=document.createElement('canvas');c.width=c.height=side;return c.getContext('2d');
  }
  function texture(c,scale=1){
    const map=new T.CanvasTexture(c.canvas);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
    map.repeat.setScalar(scale);
    return map;
  }
  const c=canvas(1024),relief=canvas(1024);
  c.fillStyle='#dac9a3';c.fillRect(0,0,1024,1024);
  relief.fillStyle='#333';relief.fillRect(0,0,1024,1024);
  function rosette(x,z,r,n,tone){
    for(const ctx of [c,relief]){
      ctx.beginPath();
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,s=j%2?r*n:r;
        ctx.lineTo(x+s*Math.cos(a),z+s*Math.sin(a));
      }
      ctx.closePath();ctx.lineJoin='round';
      ctx.fillStyle=ctx===c?tone:'#ddd';ctx.fill();
      ctx.strokeStyle=ctx===c?'#bcab8b':'#444';ctx.lineWidth=3;ctx.stroke();
    }
  }
  for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
    const x=i*256,z=j*256;
    rosette(x,z,128,.637,'#226576');rosette(x,z,97,.59,'#f6e4b5');
    rosette(x,z,69,.57,'#b3722b');rosette(x,z,48,.52,'#17334b');
    rosette(x+128,z+128,119,.54,'#133753');
    rosette(x+128,z+128,97,.48,'#f9eaca');
    rosette(x+128,z+128,65,.47,'#268477');
  }
  for(let j=0;j<65000;j++){
    c.fillStyle=random()<.5?'#43201217':'#ffecd127';
    c.fillRect(random()*1024,random()*1024,random()*6,random()*4);
  }
  const map=texture(c,.55);map.colorSpace=T.SRGBColorSpace;
  const tile=new T.MeshStandardMaterial({name:'medina-zellige',map,bumpMap:texture(relief,.55),
    vertexColors:true,side:T.DoubleSide,roughness:.36,bumpScale:.005,metalness:.08});
  const g=canvas(2048);
  for(const [i,label] of ['A','B','← A','B →','↑ A','B ↑','A →','← B'].entries()){
    g.save();g.translate(i%2*1024,Math.floor(i/2)*512);
    g.translate(512,256);g.scale(.92,1);g.rotate(-.04);
    g.fillStyle=i<2?'#ae2818':'#70271a';
    g.font='900 508px Arial';g.textAlign='center';g.textBaseline='middle';
    g.fillText(label,0,36);
    g.globalCompositeOperation='destination-out';
    for(let j=0;j<15000;j++)g.fillRect(random()*1060-530,random()*510-255,1+9*random()**4,random()*5);
    g.restore();
  }
  const paint=texture(g);paint.colorSpace=T.SRGBColorSpace;
  const ink=new T.MeshStandardMaterial({name:'medina-stencils',map:paint,alphaTest:.39,roughness:.94,vertexColors:true,side:T.DoubleSide});
  return {tile,ink};
}

// The mosaic is let into the riad paving. An octagonal surround repeats
// the fountain outline, with the outlets aligned to the eight sides.
export function courtyard(k,{face},floor,fountain){
  const {x,y,z}=fountain,[a,,b]=floor.top[0],[A,,B]=floor.top[2],up=[0,1,0];
  const p=(i,r)=>[x+Math.cos(i*Math.PI/4)*r,y,z+Math.sin(i*Math.PI/4)*r];
  const outer=3.15;
  // Clip a ray from the fountain centre against the slab boundary.
  const edge=i=>{
    const dx=Math.cos(i*Math.PI/4),dz=Math.sin(i*Math.PI/4);
    return p(i,Math.min(((dx>=0?A:a)-x)/dx,((dz>=0?B:b)-z)/dz));
  };
  const corner=[[A,y,B],[a,y,B],[a,y,b],[A,y,b]];
  for(let i=0;i<8;i++){
    const v=p(i,outer),w=p(i+1,outer);
    face(k.mosaic,[[x,y,z],p(i,1.83),p(i+1,1.83)],up);
    for(const [lo,hi,m,row] of [[1.83,1.92,k.enamel],[1.92,2.28,k.inlay,0],
      [2.28,2.38,k.marble],[2.38,2.44,k.enamel],[2.44,2.93,k.tile],
      [2.93,3,k.enamel],[3,outer,k.inlay,2]]){
      face(m,[p(i,lo),p(i+1,lo),p(i+1,hi),p(i,hi)],up,1,
        row==null?undefined:ribbonUV(row,.765*(lo+hi)/2,hi-lo));
    }
    // A rectangle corner belongs to one of the two adjacent octants.
    const q=corner[Math.floor(i/2)],angle=(Math.atan2(q[2]-z,q[0]-x)*4/Math.PI+8)%8;
    const corners=angle>i&&angle<i+1?[q]:[];
    face(k.mosaic,[v,edge(i),...corners,edge(i+1),w],up);
  }
}

export function directions(k,{face,box},layout){
  const uv=id=>{
    const a=id%2/2,b=1-Math.floor(id/2)/4,d=id<2?.12:.01;
    return [[a+d,b-.249],[a+.5-d,b-.249],[a+.5-d,b-.001],[a+d,b-.001]];
  };
  for(const [i,site] of ['A','B'].entries()){
    const [x,y,z]=layout.goals[site],r=i===0?2.41:1.29,center=z+(i===1?2.63:0);
    const p=(u,v)=>[x+u*r,y+.012,center+v*r];
    face(k.ink,[p(-1,1),p(1,1),p(1,-1),p(-1,-1)],[0,1,0],1,uv(i));
    const {min:a,max:b}=layout.sites[site];
    // Mineral pigment at the plant limit, broken where the stone shows.
    for(const axis of [0,2])for(const end of [a,b]){
      const span=axis===0?b.x-a.x:b.z-a.z;
      for(let j=0;j<span;j++){
        const q=(t,h)=>axis===0?[a.x+t,y+.007,end.z+h]:[end.x+h,y+.007,a.z+t];
        face(k.sitePaint,[q(j,0),q(j+.74,0),q(j+.74,.082),q(j,.082)],[0,1,0],.96);
      }
    }
  }
  // Wayfinding is relative to the viewer on each side of the split.
  for(const [id,x,y,z,dir,w] of [
    [2,33.05,3.13,82,'S',2.84],[3,55.45,3.12,82,'S',3.1],
    [6,43,4.45,22,'N',2.75],[7,53.2,4.44,22,'N',2.9],
    [4,10,5.78,57,'S',1.88],[1,83,6.52,44.51,'S',1.05],
    [0,22.28,5.79,24,'S',1.36],[1,76.88,4.64,44,'N',3.05],
    [0,36.01,3.02,46.35,'E',1.56],[3,59.08,3.08,36,'S',1.72],
    [2,47.61,-.55,56,'S',1.97],[5,86,-.91,67.5,'W',2.1],
    [3,54,-.63,64,'W',1.65],[0,40,4.48,25.5,'W',1.45],
    [0,34.3,5.65,26,'S',1.35]
  ]){
    const [a,b]={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}[dir],r=w/2,h=id<2?r:r/2;
    // Give the painted arrows a pale stone backing where the brick
    // competes with the lettering, or the arch has a high relief key.
    const high=id===4||x===83,tablet=y<0||high,depth=high?.192:.056;
    if(tablet){
      const dx=a?depth/2:r+.096,dz=a?r+.096:depth/2;
      box(k.marble,x+a*depth/2-dx,y-h-.034,z+b*depth/2-dz,
        x+a*depth/2+dx,y+h+.036,z+b*depth/2+dz,{shade:1.26});
    }
    const d=tablet?depth+.009:.016;
    const p=(u,v)=>[x+u*b+d*a,y+v,z-u*a+d*b];
    face(k.ink,[p(-r,-h),p(r,-h),p(r,h),p(-r,h)],[a,0,b],1,uv(id));
  }
}
