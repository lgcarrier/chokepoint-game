// Fixed rendering kit shared by every package. Dimensions are in metres.
function randomSequence(seed) {
  return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

function canvasTexture(T, paint, size=256) {
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  paint(ctx,size);
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function surface(T,kind) {
  const masonry={
    stone:['#95877a','#d3c0a1',4],
    terracotta:['#704632','#b85e43',12],
    paving:['#857d70','#b9ae97',2]
  };
  const random=randomSequence(547);
  const map=canvasTexture(T,(ctx,size)=>{
    function fill(color,x,y,w,h) {
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    if (masonry[kind]) {
      const [mortar,tile,rows]=masonry[kind];
      const row=size/rows, width=kind==='paving'?row:row*2;
      fill(mortar,0,0,size,size);
      for (let i=0;i<rows;i++) {
        const shift=kind==='paving'?0:(i%2)*width/2;
        for (let x=-shift;x<size;x+=width) {
          const y=i*row;
          fill(tile,x+1,y+1,width-2,row-2);
          fill('rgba(65,32,21,'+random()*.2+')',x+1,y+1,width-2,row-2);
          fill('#ffffff30',x+1,y+1,width-2,1);
          fill('#32180d35',x+1,y+row-3,width-2,2);
        }
      }
    } else if (kind==='wood') {
      fill('#493524',0,0,size,size);
      for (let y=0;y<size;y+=32) {
        fill('#bb854d',0,y+1,size,30);
        for(let i=0;i<36;i++) fill('#65422c44',random()*size,y+random()*32,random()*100,1);
      }
      for(const x of [5,size-15]) {
        fill('#453626',x,0,10,size);
        fill('#846648',x+1,0,6,size);
        for(let y=12;y<size;y+=32) fill('#c6c0ac',x+2,y,4,4);
      }
    } else {
      const blue=kind==='zinc';
      fill(blue?'#36545a':'#5b3830',0,0,size,size);
      for (let x=0;x<size;x+=32) {
        fill(blue?'#568888':'#bd653b',x,0,20,size);
        fill('#ffffff47',x+19,0,2,size);
        fill('#ffffff29',x+21,0,4,size);
        fill('#1c242a55',x+29,0,3,size);
        fill('#dbd2b3',x+7,21,4,4);
        fill('#dbd2b3',x+7,size-24,4,4);
      }
      for(const y of [0,4,size-7]) fill('#263336',0,y,size,3);
    }
    const pixels=ctx.getImageData(0,0,size,size);
    for(let i=0;i<pixels.data.length;i+=4) {
      const grit=20*(random()-.5);
      for(let c=0;c<3;c++) pixels.data[i+c]+=grit;
    }
    ctx.putImageData(pixels,0,0);
  });
  const metal=kind==='steel'||kind==='zinc';
  return new T.MeshStandardMaterial({map,roughness:metal?.56:.92,metalness:metal?.28:0});
}

// Batch by surface. Each face samples in world units so a long wall and
// a short wall keep the same scale without hundreds of texture clones.
function drawSolids(T,root,brushes) {
  const unit=new T.BoxGeometry(1,1,1).toNonIndexed();
  const {position,normal,uv}=unit.attributes;
  const batches=new Map();
  for (const {min,max,material} of brushes) {
    if (!batches.has(material)) batches.set(material,{p:[],n:[],t:[]});
    const {p,n,t}=batches.get(material);
    const [w,h,d]=max.map((v,i)=>v-min[i]);
    const repeat=material==='paving'?4:2;
    for (let i=0;i<position.count;i++) {
      const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      p.push(min[0]+(position.getX(i)+.5)*w,min[1]+(position.getY(i)+.5)*h,min[2]+(position.getZ(i)+.5)*d);
      n.push(nx,ny,nz);
      t.push(uv.getX(i)*(nx?d:w)/repeat,uv.getY(i)*(ny?d:h)/repeat);
    }
  }
  unit.dispose();
  for(const [kind,{p,n,t}] of batches) {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(t,2));
    const mesh=new T.Mesh(geometry,surface(T,kind));
    mesh.name='yard-'+kind;
    mesh.material.name=mesh.name;
    mesh.castShadow=kind!=='paving';
    mesh.receiveShadow=true;
    root.add(mesh);
  }
}

function stencil(T,area,text,tint,angle) {
  const [a,b,c,d]=area;
  const map=canvasTexture(T,(ctx,size)=>{
    ctx.strokeStyle=ctx.fillStyle=tint;
    ctx.lineWidth=6;
    ctx.strokeRect(5,5,size-10,size-10);
    ctx.lineWidth=3;
    ctx.setLineDash([18,9]);
    ctx.strokeRect(16,16,size-32,size-32);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(size/2,size/2,76,0,2*Math.PI);
    ctx.stroke();
    ctx.textAlign='center';
    ctx.font='bold 122px sans-serif';
    ctx.fillText(text,size/2,size/2+43);
  });
  const plane=new T.Mesh(new T.PlaneGeometry(c-a,d-b),new T.MeshStandardMaterial({
    map,alphaTest:.4,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  plane.rotation.x=-Math.PI/2;
  plane.rotateZ(angle);
  plane.position.set((a+c)/2,.009,(b+d)/2);
  plane.name='yard-mark-'+text;
  plane.receiveShadow=true;
  return plane;
}

function instances(T,root,geometry,items) {
  const batch=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.9}),items.length);
  const matrix=new T.Object3D();
  items.forEach(([x,y,z,w,h,d,color],i)=>{
    matrix.position.set(x,y,z);
    matrix.scale.set(w,h,d);
    matrix.updateMatrix();
    batch.setMatrixAt(i,matrix.matrix);
    batch.setColorAt(i,new T.Color(color));
  });
  batch.receiveShadow=true;
  root.add(batch);
  return batch;
}

// Shallow architectural relief is kept within a few centimetres of the
// collision volumes. The full set of frames and fittings takes one draw.
function fittings(T,root,brushes) {
  const pieces=[];
  for(const {min:[x,,z],max:[X,h,Z],material} of brushes) {
    if(material==='paving') continue;
    const masonry=material==='stone'||material==='terracotta';
    const timber=material==='wood';
    const trim=masonry?0x62564c:timber?0x634731:0x203940;
    const width=X-x,depth=Z-z;
    const cx=(x+X)/2,cz=(z+Z)/2;
    for (const y of [.07,h-.07])
      pieces.push([cx,y,cz,width+.07,.14,depth+.07,trim]);
    if (masonry) {
      pieces.push([cx,h-.18,cz,width+.04,.09,depth+.04,0xd9c5a5]);
      pieces.push([cx,.22,cz,width+.045,.16,depth+.045,0x847061]);
    }
    for (const axis of [0,1]) {
      const span=axis?width:depth;
      const bays=Math.ceil(span/(masonry?5.5:3));
      const step=span/bays;
      for(const sign of [-1,1]) {
        const face=axis ? (sign<0?z:Z) : (sign<0?x:X);
        const box=(s,y,thickness,w,H,color)=>{
          const a=face+sign*thickness/2;
          pieces.push(axis ? [s,y,a,w,H,thickness,color] : [a,y,s,thickness,H,w,color]);
        };
        for(let i=0;i<bays;i++) {
          const start=(axis?x:z)+step*i, middle=start+step/2;
          if (span<.6) continue;
          box(start+.08,h/2,.04,.14,h,trim);
          if(i===bays-1) box(start+step-.08,h/2,.04,.14,h,trim);
          if(material==='terracotta' && h>2.8 && step>=2) {
            // Tall cast-iron louvres with a light stone lintel.
            const H=Math.min(h*.43,2), w=step*.67;
            box(middle,h*.58,.027,w,H,0x2d2a27);
            for(const v of [-1,1]) box(middle,h*.58+v*H/2,.061,w+.19,.12,0xcda982);
            for(let j=-3;j<=3;j++) box(middle,h*.58+j*H/8,.048,w-.18,.065,0x655d54);
          } else if(material==='stone' && h>=6 && step>2) {
            box(middle,h*.68,.034,step,.21,0x536e65);
            box(middle,h*.68-.26,.029,step,.16,0xc7a362);
            box(middle,h-.85,.042,step-.4,.97,0x59605a);
            for(let j=-1;j<=1;j++) box(middle+j*step*.28,h-.85,.05,step*.26,.76,0x879a96);
          } else if(!masonry && !timber && h>1.6 && step>1.45) {
            box(middle,h-.55,.025,.67,.42,0x363f3c);
            box(middle,h-.55,.031,.62,.36,0xe2af49);
            for(let j=-1;j<=1;j++) box(middle,h-.55+j*.08,.033,.42,.035,0x413d34);
          }
        }
      }
    }
  }
  instances(T,root,new T.BoxGeometry(),pieces).name='yard-fittings';
}

export function drawYard(T,data,variant,brushes) {
  const root=new T.Group();
  root.name=data.id;
  drawSolids(T,root,brushes);
  fittings(T,root,brushes);
  if (variant.id==='defusal') {
    for(const [letter,area] of Object.entries(variant.sites))
      root.add(stencil(T,area,letter,'#f7b937',0));
  } else root.add(stencil(T,variant.rescue,'+','#bceeb1',Math.PI));
  return root;
}

// A ring of industrial facades and chimneys beyond the playable perimeter.
export function drawSurroundings(T,data) {
  const root=new T.Group();
  root.name='yard-skyline';
  const random=randomSequence(7203);
  const radius=Math.hypot(...data.size)/2+12;
  const stacks=[],buildings=[];
  for(let i=0;i<36;i++) {
    const angle=i*Math.PI/18, r=radius+random()*24;
    const x=r*Math.cos(angle),z=r*Math.sin(angle),h=9+random()*14;
    const width=9+random()*13;
    buildings.push([x,h/2-2,z,width,h+4,12,random()>.5?0x998779:0x7b8888]);
    buildings.push([x,h,z,width+.6,.4,12.6,0x4b5859]);
    for(let y=h-2;y>6;y-=3.2) {
      buildings.push([x,y,z,width+.1,1.4,12.1,0x546368]);
      for(let j=-2;j<=2;j++) {
        buildings.push([x+j*width/5,y,z,.27,1.45,12.2,0x958e79]);
        buildings.push([x,y,z+j*2.4,width+.2,1.45,.27,0x958e79]);
      }
    }
    buildings.push([x,h,z,5,3,5,0x505e60]);
    if (i%4===1) {
      stacks.push([x,h+3,z,1.8,18,1.8,0x944a37]);
      stacks.push([x,h+12,z,1.95,.7,1.95,0x504443]);
      stacks.push([x,h+10,z,1.83,1.2,1.83,0xc9b89f]);
    }
  }
  instances(T,root,new T.BoxGeometry(),buildings);
  instances(T,root,new T.CylinderGeometry(1,1,1,12),stacks);
  return root;
}
