// Metres, +Y up, +Z towards the user. Each model is baked into one mesh per finish.
window.interiorModels = Object.create(null);
window.buildInteriorProp = (() => {
  const palettes = new WeakMap();
  const finishes = {
    ink:[0x252d31,.55], rubber:[0x292c2b,.94], charcoal:[0x454b4e,.6],
    putty:[0xd0c7a9,.66], sand:[0xb5ab91,.73], ivory:[0xe7e1cf,.62],
    oak:[0xb89368,.58,0,'grain'], walnut:[0x816149,.5,0,'grain'],
    teal:[0x477168,.62,.27], enamel:[0x6a827d,.54,.35], navy:[0x385967,.64,.24],
    metal:[0x9ca8a7,.32,.65], chrome:[0xd0d6d0,.22,.8], white:[0xe1e3db,.48],
    wool:[0x536f85,.94,0,'weave'], felt:[0x8a9993,.96,0,'weave'], clay:[0xa36148,.91,0,'weave'],
    leather:[0x5d5147,.64], paper:[0xece5cd,.95], kraft:[0xb79965,.94],
    orange:[0xe88a34,.53], amber:[0xf5bb52,.42], red:[0xac4d3d,.58], blue:[0x447e9a,.6],
    leaf:[0x466f49,.66], lime:[0x769653,.7], soil:[0x463c2d,.96],
    display:[0x172c32,.2,.15], glass:[0x9ec9c3,.18,.1], water:[0x74afbc,.23,.15]
  };
  function texture(T, width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    draw(canvas.getContext('2d'),width,height);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
    return map;
  }
  function palette(T) {
    if (palettes.has(T)) return palettes.get(T);
    const materials = {};
    for (const [key,[color,roughness,metalness=0,pattern]] of Object.entries(finishes)) {
      const options={color,roughness,metalness};
      if (key==='glass' || key==='water') Object.assign(options,{transparent:true,opacity:key==='glass'?.32:.8,depthWrite:false});
      const worn=['teal','enamel','navy','putty','sand','leather','charcoal'].includes(key);
      if (pattern || worn) options.map=texture(T,256,256,(c,w,h)=>{
        c.fillStyle='#f2efea'; c.fillRect(0,0,w,h);
        let seed=752+key.length;
        const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        for(let i=0;i<3200;i++){
          c.fillStyle=i%2?'rgba(61,51,41,.048)':'rgba(255,255,250,.17)';
          c.fillRect(rand()*w,rand()*h,1+rand()*2,1);
        }
        if(worn){
          for(let i=0;i<75;i++){
            const x=rand()*w,y=i%3?rand()**4*18:rand()*h;
            c.strokeStyle=i%2?'rgba(84,79,67,.16)':'rgba(235,229,207,.42)';
            c.beginPath();c.moveTo(x,y);c.lineTo(x+2+rand()*10,y+rand()*2);c.stroke();
          }
          return;
        }
        for(let j=0;j<h;j+=2) {
          c.strokeStyle='rgba(42,32,22,'+(.07+.04*Math.sin(j*1.7))+')';
          c.beginPath(); c.moveTo(0,j);
          if(pattern==='grain') c.bezierCurveTo(72,j+6*Math.sin(j*.14),175,j-4*Math.cos(j*.12),w,j);
          else {c.lineTo(w,j); c.moveTo(j,0); c.lineTo(j,h);}
          c.stroke();
        }
      });
      materials[key]=new T.MeshStandardMaterial(options);
      materials[key].name='interior-'+key;
    }
    palettes.set(T,materials); return materials;
  }
  // A rounded cuboid with flat face interiors and a true radius at each edge.
  function beveled(T,w,h,d,r) {
    r=Math.min(r,w*.49,h*.49,d*.49);
    if(!r) return new T.BoxGeometry(w,h,d);
    const steps=r<.006 ? 3 : 5;
    const geo=new T.BoxGeometry(2,2,2,steps,steps,steps), pos=geo.attributes.position, norm=geo.attributes.normal;
    const stops=steps===3 ? [-1,0,0,1] : [-1,-.5,0,0,.5,1], half=[w/2,h/2,d/2];
    const uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++) {
      const coords=[pos.getX(i),pos.getY(i),pos.getZ(i)];
      const n=coords.map(value=>stops[Math.round((value+1)*steps/2)]);
      const length=Math.hypot(...n);
      const p=n.map((value,j)=>Math.sign(coords[j])*(half[j]-r)+value*r/length);
      const nx=norm.getX(i),ny=norm.getY(i),nz=norm.getZ(i);
      const u=nx ? -nx*p[2]/d : ny ? p[0]/w : nz*p[0]/w;
      const v=ny ? -ny*p[2]/d : p[1]/h;
      uv.setXY(i,.5+u,.5+v);
      pos.setXYZ(i,...p); norm.setXYZ(i,...n.map(v=>v/length));
    }
    return geo;
  }
  function merge(T, root) {
    root.updateMatrixWorld(true);
    const batches=new Map();
    root.traverse(mesh=>{
      if(!mesh.isMesh) return;
      const geo=mesh.geometry.applyMatrix4(mesh.matrixWorld);
      const bucket=batches.get(mesh.material) || {position:[],normal:[],uv:[],index:[]};
      const start=bucket.position.length/3;
      for(const field of ['position','normal','uv']) for(const v of geo.attributes[field].array) bucket[field].push(v);
      for(let i=0;i<(geo.index?.count ?? geo.attributes.position.count);i++) bucket.index.push(start+(geo.index?geo.index.getX(i):i));
      batches.set(mesh.material,bucket); geo.dispose();
    });
    const result=new T.Group();
    for(const [material,data] of batches) {
      const geo=new T.BufferGeometry();
      for(const field of ['position','normal','uv']) geo.setAttribute(field,new T.Float32BufferAttribute(data[field],field==='uv'?2:3));
      geo.setIndex(data.index);
      const mesh=new T.Mesh(geo,material);
      mesh.castShadow=!material.transparent; mesh.receiveShadow=true; result.add(mesh);
    }
    return result;
  }
  return function(g,entry) {
    const T=g.THREE, mats=palette(T), root=new T.Group();
    let parent=root;
    const vec=p=>new T.Vector3(...p);
    function mesh(m,geo,x,y,z) {
      const obj=new T.Mesh(geo,mats[m] || m);
      obj.position.set(x,y,z); parent.add(obj); return obj;
    }
    function box(m,w,h,d,x,y,z,r=.005) {return mesh(m,beveled(T,w,h,d,r),x,y,z);}
    function cyl(m,top,bottom,h,x,y,z,axis='y',sides=24) {
      const obj=mesh(m,new T.CylinderGeometry(top,bottom,h,sides),x,y,z);
      if(axis==='z') obj.rotation.x=Math.PI/2;
      if(axis==='x') obj.rotation.z=Math.PI/2;
      return obj;
    }
    function oval(m,w,h,d,x,y,z) {
      const obj=mesh(m,new T.SphereGeometry(1,24,14),x,y,z);
      obj.scale.set(w/2,h/2,d/2); return obj;
    }
    function rod(m,a,b,r) {
      const from=vec(a), to=vec(b), dir=to.sub(from);
      const obj=cyl(m,r,r,dir.length(),0,0,0,'y',10);
      obj.position.copy(from).addScaledVector(dir,.5);
      obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()); return obj;
    }
    function tube(m,points,r,segments=24) {
      return mesh(m,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),segments,r,8,false),0,0,0);
    }
    function group(x,y,z,rx,ry,rz,draw) {
      const prev=parent; parent=new T.Group(); prev.add(parent); parent.position.set(x,y,z);
      parent.rotation.set(rx,ry,rz); draw(); parent=prev;
    }
    function graphic(w,h,x,y,z,draw,top=false) {
      const pw=512,ph=Math.min(768,Math.max(32,Math.round(pw*h/w)));
      const map=texture(T,pw,ph,draw);
      const obj=mesh(new T.MeshStandardMaterial({map,roughness:.64,polygonOffset:true,polygonOffsetFactor:-1}),
        new T.PlaneGeometry(w,h),x,y,z);
      if(top)obj.rotation.x=-Math.PI/2;
      return obj;
    }
    function label(text,w,h,x,y,z,bg='#354341',fg='#eee8d5',top=false) {
      return graphic(w,h,x,y,z,(c,W,H)=>{
        c.fillStyle=bg; c.fillRect(0,0,W,H); c.fillStyle=fg;
        c.font='bold '+Math.round(H*.7)+'px monospace'; c.textAlign='center'; c.textBaseline='middle';
        c.fillText(text,W/2,H*.52,W*.92);
      },top);
    }
    function pull(x,y,z,w=.13) {
      // Escutcheons pick up polish where fingers touch the drawer finish.
      for(const side of [-1,1]) cyl('metal',.013,.013,.004,x+side*w/2,y,z+.001,'z');
      for(const side of [-1,1]) rod('metal',[x+side*w/2,y,z],[x+side*w/2,y,z+.022],.009);
      rod('chrome',[x-w/2,y,z+.022],[x+w/2,y,z+.022],.009);
    }
    function feet(w,d,h=.025) {
      for(const x of [-w/2,w/2])for(const z of [-d/2,d/2]) cyl('rubber',.023,.027,h,x,h/2,z);
    }
    function slots(m,count,x,y,z,step,w,h) {
      for(let i=0;i<count;i++) box(m,w,h,.002,x,y+i*step,z,.001);
    }
    const kit={T,mesh,box,cyl,oval,rod,tube,group,graphic,label,pull,feet,slots};
    const build=window.interiorModels[entry.id];
    if(!build)throw Error('Unknown office model: '+entry.id);
    build(kit);
    const model=merge(T,root); model.name='office/'+entry.id;
    return model;
  };
})();
