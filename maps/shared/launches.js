// Plank-sided river boats share a single hull. Thwarts, gunwales, internal
// ribs and an oar use the village's oak material with grain along the bow.
export function createLaunches(T,root,kit,id,waterline,moorings) {
  const wood=kit.wood.clone();wood.name=id+'-canoe';wood.color.set(0xfff3e1);
  const pos=[],color=[],uv=[],indices=[];
  function panel(a,b,c,d,s) {
    const i=pos.length/3;
    for(const p of [a,b,c,d]){
      pos.push(...p);
      if(Array.isArray(s))color.push(...s);else color.push(s,s,s);
      uv.push(p[1]*1.8+p[2],p[0]);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const hull=(k,side,h)=>{
    const f=k/10-1;
    return [3.06*f,-.22+h*.66+.34*f**4,side*(.42+.27*h)*(1-.94*Math.abs(f)**2.44)];
  };
  const trim=[1.53,1.74,1.75],teal=[.084,1.08,1.38],vermilion=[1.75,.46,.13];
  const planks=[[0,.25,.35],[.25,.5,.53],[.5,.78,teal],[.78,.85,trim],[.85,.99,teal],[.99,1,trim]];
  for(let j=0;j<20;j++){
    const point=(side,h)=>hull(j,side,h),next=(side,h)=>hull(j+1,side,h);
    // A raised sole sits just above water even at maximum roll.
    panel(point(-1,.49),next(-1,.49),next(1,.49),point(1,.49),j%2?.72:.62);
    for(const sign of [-1,1]){
      for(const [low,high,tint] of planks){
        panel(point(sign,low),next(sign,low),next(sign,high),point(sign,high),tint);
      }
      panel(point(sign,1),next(sign,1),next(.89*sign,1),point(.89*sign,1),trim);
      panel(point(.89*sign,1),next(.89*sign,1),next(.89*sign,.94),point(.89*sign,.94),.62);
    }
    if([3,6,10,14,17].includes(j)){
      panel(point(-1,.72),next(-1,.72),next(1,.72),point(1,.72),1.21);
      for(const seat of [point,next])panel(seat(-1,.72),seat(-1,.65),seat(1,.65),seat(1,.72),.55);
    }
    if(j%2)for(const sign of [-1,1]){
      const bend=(h,t)=>{const p=point(sign*.962,h);p[0]+=t*.051;return p;};
      panel(bend(.025,0),bend(.025,1),bend(.97,1),bend(.97,0),.35);
    }
  }
  for(const k of [0,20])panel(hull(k,-1,0),hull(k,1,0),hull(k,1,1),hull(k,-1,1),.57);
  // A thick oar rests on the aft thwart and the opposite gunwale.
  const rail=t=>[-2.06+3.13*t,.325+.153*t,-.21+.97*t];
  const shaft=(t,i)=>{
    const [x,y,z]=rail(t),a=i*Math.PI/3;
    return [x-.011*Math.cos(a),y+.038*Math.sin(a),z+.036*Math.cos(a)];
  };
  for(let i=0;i<6;i++)panel(shaft(0,i),shaft(1,i),shaft(1,i+1),shaft(0,i+1),1.52);
  panel([.88,.47,.774],[.94,.47,.626],[1.85,.51,.804],[1.76,.51,1.09],vermilion);
  panel([1.76,.51,1.09],[1.85,.51,.804],[2.04,.52,.88],[1.97,.52,1.12],trim);
  const geo=new T.BufferGeometry();
  for(const [key,data,w] of [['position',pos,3],['uv',uv,2],['color',color,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,w));
  geo.setIndex(indices);geo.computeVertexNormals();
  const fleet=new T.InstancedMesh(geo,wood,moorings.length);fleet.name=id+'-river-boats';
  fleet.castShadow=true;fleet.receiveShadow=true;
  const pivot=new T.Object3D();
  const move=time=>{
    for(const [i,[x,z,yaw]] of moorings.entries()){
      pivot.position.set(x,waterline+.037*Math.sin(time*1.94+i*4),z);
      pivot.rotation.set(.038*Math.sin(time*1.7+i),yaw,.014*Math.sin(time*2.31+i),'YXZ');
      pivot.updateMatrix();fleet.setMatrixAt(i,pivot.matrix);
    }
    fleet.instanceMatrix.needsUpdate=true;
  };
  move(0);fleet.computeBoundingSphere();root.add(fleet);
  return move;
}
