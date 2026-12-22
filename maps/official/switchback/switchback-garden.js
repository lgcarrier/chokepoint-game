import { createChasmMesher } from '../../shared/chasm-art.js';

// One cutout atlas for the flower boxes, nursery beds and wild banks. The
// small florets have no separate shadow casters or per-flower materials.
function switchbackNursery(T,root,layout,foliage) {
  let seed=3761;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');
  function ellipse(x,y,w,h,a,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,2*Math.PI);ctx.fill();
  }
  for(let atlas=0;atlas<8;atlas++){
    ctx.save();ctx.translate(256*(atlas%4),256*Math.floor(atlas/4));
    ctx.beginPath();ctx.rect(2,3,252,253);ctx.clip();
    for(let i=0;i<(atlas<4?95:72);i++){
      const X=13+rnd()*230,base=atlas<4?X:123+rnd()*28,top=28+rnd()*163+Math.abs(X-128)*.33;
      const stem=atlas===7||atlas===4,green=['#234535','#557637','#6c8c46','#395735','#92a74a'];
      const color=green[Math.floor(rnd()*5)];
      ctx.strokeStyle=color;ctx.lineWidth=stem?3:4;ctx.beginPath();ctx.moveTo(base,265);
      ctx.lineTo(X,top);ctx.stroke();
      if(stem)continue;
      for(let j=0;j<6;j++){
        const f=.1+j*.123,px=base+(X-base)*f,py=260+(top-260)*f,side=j%2===0?1:-1;
        ellipse(px+side*8,py-9,atlas<4?11:4,16,side*.71,color);
      }
      if(atlas===5||i%4)continue;
      if(atlas===6){
        for(let j=0;j<7;j++)ellipse(X,top-j*4,5-j*.4,5,0,j<4?'#8156a4':'#c598e0');
      }else{
        const palette=[['#961726','#ed2639','#ff6150'],['#da493b','#ff8394','#ffe6db'],['#d29a56','#fff0cc','#ffffff'],['#832140','#e32d5d','#ff8965']][atlas];
        for(let j=0;j<8;j++){
          const x=X+rnd()*24-12,y=top+rnd()*24-12;
          for(let p=0;p<5;p++)ellipse(x+Math.cos(p*1.257)*5,y+Math.sin(p*1.257)*5,5,4,p,palette[j%3]);
          ellipse(x,y,1.9,1.9,0,'#ffbd4e');
        }
      }
    }
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({name:'switchback-gardens',map,side:T.DoubleSide,vertexColors:true,
    roughness:.92,alphaTest:.48});
  const draw=createChasmMesher(T,{});
  function tuft(i,x,y,z,w,h,a,lean,shade=1) {
    const p=(s,t)=>[x+s*w*Math.cos(a)-t*lean*Math.sin(a),y+h*t,z+s*w*Math.sin(a)+t*lean*Math.cos(a)];
    const u=i%4/4,v=1-Math.floor(i/4)*.5;
    if(foliage){
      // Fold the flower chart around a raised rib. Keep the original species,
      // trailing stems and petal colours in the window boxes.
      for(const s of [-.5,0]){
        const point=(x,t)=>p(x,t).map((n,k)=>n+(x===0?w*.19:0)*[-Math.sin(a),0,Math.cos(a)][k]);
        const l=u+.125+s*.248,r=l+.124;
        draw.face(mat,[point(s,0),point(s+.5,0),point(s+.5,1),point(s,1)],[-Math.sin(a),1,Math.cos(a)],shade,
          [[l,v-.499],[r,v-.499],[r,v-.001],[l,v-.001]]);
      }
      return;
    }
    draw.face(mat,[p(-.5,0),p(.5,0),p(.5,1),p(-.5,1)],[-Math.sin(a),1,Math.cos(a)],shade,
      [[u+.001,v-.499],[u+.249,v-.499],[u+.249,v-.001],[u+.001,v-.001]]);
  }
  function flowers(x,X,y,z,h) {
    for(let t=x+.15;t<X-.08;t+=.18+rnd()*.11){
      const v=h*(.76+.53*rnd()),color=rnd()<.57?0:Math.floor(rnd()*4);
      for(const a of [0,1.44,3.14])tuft(color,t,y-.045,z,.46,v,a+rnd()*.52,.1+rnd()*.14);
      if(rnd()>.34)tuft(5,t,y,z+.12,.37,-v*.7,0,.14,.75);
    }
  }
  for(const b of layout.boxes){
    if(b.material!=='hedge')continue;
    const [x,,z]=b.min,[X,y,Z]=b.max;
    for(let t=z+.08;t<Z;t+=.26)flowers(x,X,y,t,.37);
  }
  for(const [x,z,width,y] of [[7.8,29,9.5,7.82],[7.4,33,11.6,7.47],[8.3,37,9.25,7.0]]){
    for(let t=x+.3;t<x+width-.24;t+=.49){
      for(let j=0;j<7;j++)tuft(j%2?6:5,t,y-.03,z+.24+rnd()*1.38,.78,.65+.42*rnd(),rnd()*6.28,.2);
    }
  }
  // Sample the actual triangles. Exclude the estate cut, including the
  // stacked sewer and cave, so vegetation cannot appear on interior floors.
  const paving=layout.faces.filter(f=>f.surface&&f.collide&&f.points.length===3&&f.normal[1]===1)
    .map(({points})=>{
      const x=points.map(p=>p[0]),z=points.map(p=>p[2]);
      return [Math.min(...x)-.2,Math.max(...x)+.2,Math.min(...z)-.2,Math.max(...z)+.2];
    });
  for(const f of layout.faces){
    if(f.material!=='grass'||!f.id.startsWith('alpine-bank-'))continue;
    const [a,b,c]=f.points;
    if(a[0]<-5||a[2]<-5||a[0]>102||a[2]>102||
       (a[0]>=26&&a[0]<80&&a[2]>=4&&a[2]<34)||(a[0]>=74&&a[2]<82))continue;
    const cuts=paving.filter(([x,X,z,Z])=>a[0]+2>x&&a[0]<X&&a[2]+2>z&&a[2]<Z);
    const patch=Math.sin(a[0]*.39+a[2]*.58)+Math.sin(a[2]*.32-a[0]*.19);
    for(let n=0;n<3+patch*1.35;n++){
      const s=Math.sqrt(rnd()),t=rnd(),[x,y,z]=a.map((v,j)=>v*(1-s)+s*((1-t)*b[j]+t*c[j]));
      if(cuts.some(([l,r,b,t])=>x>l&&x<r&&z>b&&z<t))continue;
      const size=.15+rnd()*.29,kind=rnd()<.063?6:4,a0=rnd()*6.28;
      if(foliage){
        foliage.plant(root,'grass',[x,y-.025,z],size*1.34,size,a0);
        const shade=.69+.41*rnd();
        rnd(); // Preserve the second face's sample for the next root.
        if(kind===6)tuft(kind,x,y-.034,z,size*.91,size,a0,.065,shade);
      }else for(const angle of [a0,a0+1.57])tuft(kind,x,y-.054,z,size*1.49,size,angle,.065,.69+.41*rnd());
    }
  }
  return {flowers,build(){
    const group=new T.Group();root.add(group);
    const stats=draw.build(group);
    for(const mesh of group.children)mesh.castShadow=false;
    return stats;
  }};
}

export { switchbackNursery };
