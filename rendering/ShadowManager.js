// Keep the level-specific light-space bounds. The native PCSS kernel embeds
// these extents in metres at compilation, so recropping later breaks its scale.
export function configureShadows(G,map,stats,stock) {
  const {shadow}=G.render.sun;
  const c=shadow.camera;
  if (stock) G.renderer.shadowMap.type=G.THREE.PCFSoftShadowMap;
  const slope = map==='terminal' ? .70 : .86;
  function calibrate() {
    const texel=Math.max((c.right-c.left)/shadow.mapSize.x,(c.top-c.bottom)/shadow.mapSize.y);
    shadow.normalBias=Math.min(.061,Math.max(.016,texel*slope));
    shadow.bias=-Math.min(.00028,Math.max(.000045,texel*.24/(c.far-c.near)));
    shadow.needsUpdate=G.renderer.shadowMap.needsUpdate=true;
    stats.shadow={size:shadow.mapSize.x,filter:stock?'PCFSoft':'PCSS',
      texel,bias:shadow.bias,normalBias:shadow.normalBias,extent:[c.right-c.left,c.top-c.bottom]};
  }
  calibrate();
  const change=G.render.setQuality;
  G.render.setQuality=function(q) {
    const result=change.call(this,q);
    calibrate();
    return result;
  };
}
