
/* Dimensions are in metres. The map supplies surface finishes. World items use
 * instancing; the same constructors also produce the isolated catalogue objects. */
function createEnvironmentArtKit(T, createFinish) {
  const materials = new Map(), constructionMaterials = new Map();
  const plank = new T.BoxGeometry(1, 1, 1);
  const head = new T.CylinderGeometry(.5,.5,1,6), washer = new T.CylinderGeometry(.5,.5,1,12);
  function finish(kind) {
    if (!materials.has(kind)) materials.set(kind,createFinish(T,kind));
    return materials.get(kind);
  }
  function detail(kind) {
    if (!constructionMaterials.has(kind)) {
      const mat=finish(kind).clone();
      mat.vertexColors=false; mat.name+=' · construction';
      constructionMaterials.set(kind,mat);
    }
    return constructionMaterials.get(kind);
  }
  function assembly() {
    const pieces=new Map(),transform=new T.Object3D();
    function part(component,geometry,material,position,scale,rotation=[0,0,0]) {
      const key=geometry.uuid+':'+material.uuid;
      if(!pieces.has(key))pieces.set(key,{geometry,material,matrices:[],components:[]});
      const batch=pieces.get(key);
      transform.position.fromArray(position);transform.scale.fromArray(scale);transform.rotation.set(...rotation);
      transform.updateMatrix();batch.matrices.push(transform.matrix.clone());batch.components.push(component);
    }
    function bolt(x,y,z,diameter,side) {
      const rotation=[side*Math.PI/2,0,0],metal=detail('metal');
      part('washer',washer,metal,[x,y,z],[diameter*1.6,diameter*.12,diameter*1.6],rotation);
      part('hex-head',head,metal,[x,y,z+side*diameter*.22],[diameter,diameter*.36,diameter],rotation);
    }
    function build(metadata) {
      const group=new T.Group();
      group.userData.environmentArt=metadata;
      for(const batch of pieces.values()){
        const mesh=new T.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
        batch.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();
        mesh.receiveShadow=true;mesh.userData.environmentArt={components:batch.components};group.add(mesh);
      }
      return group;
    }
    return {part,bolt,build};
  }
  function fixing() {
    const a=assembly();
    a.bolt(0,0,0,.032,1);
    return a.build({id:'common.fixing.hex',type:'hex-fixing',dimensions:[.052,.052,.02]});
  }
  function crate(w=1.6,h=1.6,d=1.6,military=false,includeBody=false) {
    const a=assembly(),wood=detail(military?'military':'wood');
    const part=(name,x,y,z,sx,sy,sz,roll=0)=>a.part(name,plank,wood,[x,y,z],[sx,sy,sz],[0,0,roll]);
    if(includeBody) part('body',0,0,0,w,h,d);
    const rail=Math.min(.105,w*.075,h*.075),thickness=.032;
    for(const side of [-1,1]){
      const z=side*(d/2+.003);
      for(const x of [-w/2+rail/2,w/2-rail/2])part('upright',x,0,z,rail,h,thickness);
      for(const y of [-h/2+rail/2,h/2-rail/2])part('rail',0,y,z,w,rail,thickness);
      const innerW=Math.max(.1,w-1.9*rail),innerH=Math.max(.1,h-1.9*rail);
      part('diagonal-brace',0,0,z+side*.002,Math.hypot(innerW,innerH),rail*.78,thickness,Math.atan2(side*innerH,innerW));
      for(const x of [-w/2+rail/2,w/2-rail/2])for(const y of [-h/2+rail/2,h/2-rail/2]){
        a.bolt(x,y,z+side*thickness*.52,rail*.29,side);
      }
    }
    for(const x of [-w/2+rail/2,w/2-rail/2])part('top-rail',x,h/2+.002,0,rail,thickness,d);
    for(const side of [-1,1]){
      const x=side*(w/2+.003);
      for(const z of [-d/2+rail/2,d/2-rail/2])part('side-upright',x,0,z,thickness,h,rail);
      for(const y of [-h/2+rail/2,h/2-rail/2])part('side-rail',x,y,0,thickness,rail,d);
    }
    return a.build({id:military?'masonry.crate.military':'masonry.crate.timber',type:'crate',dimensions:[w,h,d],collision:'source brush'});
  }
  return {finish,detail,crate,fixing};
}

export { createEnvironmentArtKit };
