// Each camera is shared by any number of display surfaces. The source is
// always the local three-dimensional scene. No URLs or streams are accepted.
export function createMonitors(G,description){
  const T=G.THREE,r=G.renderer;
  const feeds=description.feeds.map(({name,from,direction},id)=>{
    const camera=new T.PerspectiveCamera(66,16/9,.12,115);
    camera.position.fromArray(from);
    camera.quaternion.fromArray(direction);
    camera.updateMatrixWorld();
    const target=new T.WebGLRenderTarget(320,180,{generateMipmaps:false});
    target.texture.name=name;
    target.texture.colorSpace=T.SRGBColorSpace;
    return {id,camera,target,texture:target.texture,updates:0};
  });
  const screens=new Set(),eye=new T.Vector3(),point=new T.Vector3();
  const stats={feeds:feeds.length,updates:0,lastError:null,collisionChanges:0,targetSize:[320,180],intervalMs:240};
  let last=-Infinity,next=0,busy=false;
  function update(){
    if(busy||!screens.size||!G.camera)return;
    G.camera.getWorldPosition(eye);
    const visible=[...screens].filter(o=>o.visible&&o.parent);
    if(!visible.some(o=>o.getWorldPosition(point).distanceToSquared(eye)<144))return;
    const now=performance.now();
    if(now-last<stats.intervalMs)return;
    last=now;
    const feed=feeds[next++%feeds.length];
    const target=r.getRenderTarget(),face=r.getActiveCubeFace(),mip=r.getActiveMipmapLevel();
    const viewport=r.getViewport(new T.Vector4()),scissor=r.getScissor(new T.Vector4());
    const test=r.getScissorTest(),clear=r.autoClear,xr=r.xr.enabled;
    const {autoUpdate,needsUpdate}=r.shadowMap;
    busy=true;
    try{
      for(const o of visible)o.visible=false;
      r.xr.enabled=false;
      r.shadowMap.autoUpdate=r.shadowMap.needsUpdate=false;
      r.autoClear=true;
      r.setRenderTarget(feed.target);
      r.setViewport(0,0,320,180);
      r.setScissorTest(false);
      r.render(G.scene,feed.camera);
      feed.updates++;
      stats.updates++;
    }catch(e){
      stats.lastError=String(e.message||e);
      throw e;
    }finally{
      for(const o of visible)o.visible=true;
      r.xr.enabled=xr;
      r.autoClear=clear;
      Object.assign(r.shadowMap,{autoUpdate,needsUpdate});
      r.setRenderTarget(target,face,mip);
      r.setViewport(viewport);
      r.setScissor(scissor);
      r.setScissorTest(test);
      busy=false;
    }
  }
  const frame=G.render.frame;
  G.render.frame=function(...args){G.monitors.update();return frame.apply(this,args);};
  return {feeds,update,stats,registerScreen:o=>screens.add(o),dispose(){
    screens.clear();
    for(const f of feeds)f.target.dispose();
  }};
}

// Three binary relay states select one of eight pre-rendered status images.
export function terminalAnimation(G,config,textures,blocks,horizon,clock){
  const display=textures[config.panel];
  const node=path=>path.reduce((o,index)=>o.children[index],horizon);
  const radar=node(config.radar),spreader=node(config.spreader);
  let last=0;
  function update(dt){
    const t=clock.value+=dt;
    spreader.rotation.set(.012*Math.sin(t*.52)+.004*Math.sin(t*1.31+1),0,.009*Math.sin(t*.41+1.1));
    radar.rotation.y=t*1.9;
    const mask=(G.game?.run?.relays||[]).reduce((n,r,i)=>r.cut?n|(1<<i):n,0);
    if(mask===last)return;
    last=mask;
    display.image.data=new Uint8Array(blocks[config.frames[mask]]);
    display.needsUpdate=true;
  }
  update(0);
  return update;
}
