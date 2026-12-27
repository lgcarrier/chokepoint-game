// A single mipmapped atlas for young spruce and autumn birch. The large
// foreground trees retain independent boughs and round, shadowed trunks.
function woodlandAtlas(T) {
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const c=sheet.getContext('2d');
  let seed=88589;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const stroke=(x,y,X,Y,width,colour)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=colour;c.stroke();
  };
  // At the far shore a trunk occupies less than a pixel. Flare the foot
  // into two roots so the mipmapped alpha test keeps the crown grounded.
  function trunk(light,shade) {
    stroke(128,512,128,398,16,shade);
    stroke(128,402,128,309,10,shade);
    for(const x of [108,148])stroke(x,512,128,462,8,shade);
    stroke(131,512,130,396,8,light);
    stroke(130,397,129,310,5,light);
  }
  function birch(){
    // Fan the secondary branches upwards. Small, broken groups of leaves
    // sit on their ends with darker leaves in the centre of the crown.
    trunk('#9a8d79','#504336');
    stroke(128,315,128,133,5,'#9a8d79');
    stroke(126,315,126,179,1.5,'#504336');
    for(let i=0;i<30;i++){
      const h=i/30,side=i%2?1:-1,y=379-h*294;
      const x=128+side*(20+rnd()*72)*(.49+.51*Math.sin(h*3.28+.16));
      const top=y-15-47*rnd();
      stroke(128,y,x,top,1.5+rnd(),'#756044');
      for(let k=0;k<7;k++){
        const u=.23+.77*rnd(),tx=128+(x-128)*u+30*rnd()-15,ty=y+(top-y)*u-rnd()*27;
        stroke(128+(x-128)*u*.6,y+(top-y)*u*.6,tx,ty,1.5,'#735134');
        const radius=8+rnd()*18;
        const light=.43+.30*h+.21*rnd();
        for(let j=0;j<49;j++){
          const a=rnd()*Math.PI*2,r=radius*Math.sqrt(rnd()),v=Math.sin(a);
          const l=light*(.81-.17*v+.26*rnd());
          const tint='rgb('+Math.round(l*230)+','+Math.round(l*(154+39*rnd()))+','+Math.round(l*63)+')';
          const px=tx+Math.cos(a)*r,py=ty+v*r;
          stroke(px,py,px+rnd()*7-3,py+2+rnd()*4,2+rnd()*3,tint);
        }
      }
    }
  }
  function fir(){
    trunk('#786248','#503e2a');
    stroke(128,315,128,63,7,'#503e2a');stroke(128,112,128,12,3,'#414d2e');
    for(let j=0;j<76;j++){
      const u=j/76,y=430-405*u+rnd()*15,side=j%2?1:-1,w=(.33+.67*rnd())*(99*Math.pow(1-u,.76)+11);
      const drop=w*(.04+rnd()*.51-u*.29);
      const l=.51+.23*u+.38*rnd();
      for(let k=0;k<=30;k++){
        const f=k/30,X=128+side*w*f,Y=y+drop*f+w*.11*Math.sin(f*3.6);
        const r=(1.13-f*.74)*(.30+.70*rnd())*(1.2-u*.83);
        stroke(X,Y,X+side*r*9,Y+25*r,3.5,'#2f4439');
        stroke(X,Y+2,X+side*r*13,Y-13*r,4,'rgb('+Math.round(96*l)+','+Math.round(130*l)+','+Math.round(91*l)+')');
      }
    }
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(i*256,0);
    c.beginPath();c.rect(4,4,248,508);c.clip();
    if(i<2)fir();else birch();
    c.restore();
  }
  const map=new T.CanvasTexture(sheet);
  map.name='spillway-boreal';map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return map;
}

// Different sections through the same crown, lit with rounded canopy
// normals. No per-frame billboard alignment or view-dependent fading.
export function woodland(T,root,{trees,candidates,heightAt,outsideDeck,density}) {
  let seed=19061;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const positions=[],normals=[],colours=[],uv=[],index=[];
  const buckets=new Map();
  const cell=n=>Math.floor(n/5),id=(x,z)=>x+z*128;
  function occupy(x,z,r){
    const key=id(cell(x),cell(z));
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push({x,z,r});
  }
  for(const tree of trees)occupy(tree.x,tree.z,tree.h*.151);
  function occupied(x,z,r){
    for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(z)-1;j<=cell(z)+1;j++){
      for(const p of buckets.get(id(i,j))??[]){
        if((x-p.x)**2+(z-p.z)**2<(r+p.r)**2)return true;
      }
    }
    return false;
  }
  // Broken ribbons of birch run along the shelves between darker stands.
  // Young scrub and krummholz settle in shallower pockets than tall trees.
  let count=0;
  for(const [x,z] of candidates){
    const y=heightAt(x,z);
    if(!Number.isFinite(y)||y<(z<18?11.3:-10.4))continue;
    const grove=Math.sin(x*.201+z*.089)+Math.cos(z*.335-y*.14)+.39*Math.sin(x*.43);
    const gold=grove>.57+.51*rnd() && y<41;
    const scrub=rnd()<.35;
    const h=scrub ? .74+rnd()*2.17 : 3.4+rnd()*(gold?4.6:6.7);
    const r=h*(gold ? .29 : .19)*(.9+.31*rnd());
    if(!outsideDeck(x,z,r+.24,y)||occupied(x,z,r*.72))continue;
    if(z+r>32&&z-r<66&&x+r>65&&x-r<98)continue;
    if(x+r>44&&x-r<72&&z+r>0&&z-r<10)continue;
    if(x>20&&x<31&&z>81-r&&z<88)continue;
    // Reject an exposed root on hard cuts and any rising shelf that
    // would hide the lower canopy inside the cliff face.
    if([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>
      heightAt(x+u*.09,z+v*.09)<y-.29||heightAt(x+u*r,z+v*r)>y+.28*h))continue;
    occupy(x,z,r*.72);
    const angle=rnd()*Math.PI,shade=.78+.66*rnd(),tone=rnd();
    const tint=gold?[.89,.51+tone*.54,.69]:[.78+tone*.47,1.11+tone*.22,.89];
    const sections=gold&&!scrub?3:2;
    for(let j=0;j<sections;j++){
      const a=angle+j*Math.PI/sections,dx=Math.cos(a),dz=Math.sin(a);
      const tile=(gold?2:0)+j%2,base=positions.length/3;
      const topScale=j===0?1:.89+tone*.09;
      for(const side of [-1,1])for(const top of [0,1]){
        positions.push(x+dx*r*side,y-Math.min(.28,h*.07)+top*h*topScale,z+dz*r*side);
        normals.push(dx*side*.71,.70,dz*side*.71);
        const v=shade*(top?1.21:.51);
        colours.push(tint[0]*v,tint[1]*v,tint[2]*v);
        uv.push((tile+(side+1)*.5)/4,top);
      }
      index.push(base,base+1,base+2,base+1,base+3,base+2);
    }
    if(++count>=1850*density)break;
  }
  if(!index.length)return;
  const geometry=new T.BufferGeometry();
  for(const [name,data,n] of [['position',positions,3],['normal',normals,3],['color',colours,3],['uv',uv,2]]){
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,n));
  }
  geometry.setIndex(index);
  const material=new T.MeshLambertMaterial({name:'spillway-treeline',map:woodlandAtlas(T),
    vertexColors:true,alphaTest:.375,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;');
  };
  material.customProgramCacheKey=()=>'spillway-treeline-v1';
  const mesh=new T.Mesh(geometry,material);
  mesh.name=material.name;mesh.receiveShadow=true;
  root.add(mesh);
}
