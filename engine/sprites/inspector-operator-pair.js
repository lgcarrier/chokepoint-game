// Paired studies render the same world at the same instant from
// two identical cameras. Only the visible preview quad differs. Neither
// preview is a player, so there is no second match, shadow or hit volume.
export function createComparison(G,left,study){
  const T=G.THREE,renderer=G.renderer;
  const surface=study.assets.createActorSurface(T);
  const right=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:surface.texture,alphaTest:.46,toneMapped:false
  }));
  right.name='Operator clip candidate';
  right.visible=false;
  G.scene.add(right);
  const pair=new T.ArrayCamera([new T.PerspectiveCamera(),new T.PerspectiveCamera()]);
  const viewport=new T.Vector4(),layers=[29,30];
  for(const lens of pair.cameras)lens.viewport=new T.Vector4();
  const render=renderer.render;
  function renderPair(scene,camera){
    // Pass through loading, shadow, weather, first-person and post passes.
    if(scene!==G.scene||camera!==G.camera||!left.visible||!right.visible)
      return render.call(this,scene,camera);
    const target=this.getRenderTarget();
    this.getCurrentViewport(viewport);
    const half=Math.floor(viewport.z/2);
    pair.copy(camera,false);
    for(const [index,lens] of pair.cameras.entries()){
      pair.layers.enable(layers[index]);
      lens.copy(camera,false);
      lens.layers.enable(layers[index]);
      const width=index?viewport.z-half:half;
      lens.viewport.set(viewport.x+index*half,viewport.y,width,viewport.w);
      lens.aspect=width/viewport.w;
      lens.updateProjectionMatrix();
    }
    try{render.call(this,scene,pair)}
    finally{
      // ArrayCamera leaves the last eye's viewport set. Rebind the active
      // target before the engine draws weather and screen-space effects.
      this.setRenderTarget(target);
    }
  }
  renderer.render=renderPair;
  let previous;
  return {
    right,
    draw(atlas,column){
      const {frame,clip}=left.userData;
      if(previous?.atlas!==atlas||previous.clip!==clip||previous.frame!==frame||previous.column!==column){
        study.assets.applyActorFrame(right,atlas,atlas.frames.actions[clip].row+frame,column,surface);
        previous={atlas,clip,frame,column};
      }
      right.position.copy(left.position);
      right.quaternion.copy(left.quaternion);
      right.scale.copy(left.scale);
      right.material.color.copy(left.material.color);
      Object.assign(right.userData,left.userData,{art:atlas.art,atlasBytes:study.atlasBytes(atlas)});
      const mode=study.mode;
      left.visible=mode==='both'||mode===left.userData.art;
      right.visible=mode==='both'||mode===right.userData.art;
      left.layers.set(mode==='both'?layers[0]:0);
      right.layers.set(mode==='both'?layers[1]:0);
    },
    dispose(){
      if(renderer.render===renderPair)renderer.render=render;
      right.removeFromParent();
      right.material.dispose();right.geometry.dispose();surface.texture.dispose();
    }
  };
}
