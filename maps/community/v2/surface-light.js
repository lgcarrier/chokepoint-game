export function surfaceLight(G,root){
  // Collision can include invisible ceilings. Light sprites using visible
  // architecture while retaining the full physical hull for movement.
  const ray=new G.THREE.Raycaster(), hits=[], solids=[];
  root.traverse(o=>{
    if(o.isMesh && o.castShadow && !o.isInstancedMesh && !o.material.transparent)solids.push(o);
  });
  return (p,direction,distance,actors=false)=>{
    ray.set(p,direction);
    ray.far=distance;
    hits.length=0;
    ray.intersectObjects(actors?root.children:solids,actors,hits);
    return hits.some(hit=>{
      for(let o=hit.object;o;o=o.parent)if(!o.visible)return false;
      return true;
    });
  };
}
