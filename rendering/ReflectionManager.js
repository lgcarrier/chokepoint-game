// The camera matrix and the reflection texture are always reused as a pair.
// The native ground pass still owns projection, clipping and wetness.
export function createSchedule(G, video, stats, now = () => performance.now()) {
  const projection = new Float64Array(16);
  let last = -Infinity, state, round, width, height, scale;
  let x, y, z, qx, qy, qz, qw;
  Object.assign(stats,{checks:0,rendered:0,skipped:0,immediate:0,videoDeferrals:0});
  return (camera,ground) => {
    if (!G.quality.planar) return true; // Let the ground disable its reflection uniform.
    const time = now();
    const pos = camera.position, q = camera.quaternion;
    const size = G.render.resolution;
    const current = G.matchRounds?.state;
    const matrix = camera.projectionMatrix.elements;
    const distance2 = (pos.x-x)**2 + (pos.y-y)**2 + (pos.z-z)**2;
    const dot = Math.abs(q.x*qx+q.y*qy+q.z*qz+q.w*qw);
    let cut = !ground.planar.active || !Number.isFinite(last) || time<last ||
      state!==current || round!==current?.round || width!==size.x || height!==size.y ||
      scale!==G.quality.planar || distance2>2.25 || dot<.99619;
    for(let i=0;!cut && i<16;i++) cut = matrix[i]!==projection[i];
    const still = distance2<.01 && dot>.99995;
    // Minor weapon sway is not a camera cut. Use intermediate refresh
    // rates for walking and a faster one while turning.
    const hz = still ? 2 : G.quality.name==='medium' ? 6 :
      distance2>.20 || dot<.999 ? 14 : 8;
    const age = time-last;
    const active = G.game?.state==='playing' && G.params.roundreflections!=='full';
    const defer = video.frame===G.time.frame && age<1000/hz+40;
    stats.checks++;
    stats.targetHz = active ? hz : 0;
    if (active && !cut && (age<1000/hz || defer)) {
      stats.skipped++;
      if (defer && age>=1000/hz) stats.videoDeferrals++;
      stats.lastAgeMs = age;
      return false;
    }
    last=time; state=current; round=current?.round;
    width=size.x; height=size.y; scale=G.quality.planar;
    x=pos.x; y=pos.y; z=pos.z;
    qx=q.x; qy=q.y; qz=q.z; qw=q.w;
    projection.set(matrix);
    stats.rendered++;
    if (cut) stats.immediate++;
    stats.lastAgeMs=0;
    return true;
  };
}

export function installReflections(G,stats) {
  const video={frame:-1,culled:0};
  const cctv=G.monitors;
  if (cctv) {
    // Keep the native proximity and feed rotation rules. Avoid drawing a feed
    // when none of its monitors could appear in the main camera frustum.
    const {THREE:T,camera}=G;
    const screens=[];
    G.level.root.traverse(o=>{
      if (o.isMesh && cctv.feeds.some(f=>o.material?.map===f.texture)) screens.push(o);
    });
    const frustum=new T.Frustum(), matrix=new T.Matrix4();
    const update=cctv.update;
    cctv.update=function(){
      if (screens.length) {
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        if (!screens.some(screen=>screen.visible && frustum.intersectsObject(screen))) {
          video.culled++;
          return;
        }
      }
      const count=cctv.stats.updates;
      update.call(this);
      if (count!==cctv.stats.updates) video.frame=G.time.frame;
    };
  }
  stats.video=video;
  stats.reflections={};
  G.visual.refreshMirror=createSchedule(G,video,stats.reflections);
}
