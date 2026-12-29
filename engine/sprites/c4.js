import { VintageAssets } from './atlas.js';

// The planted charge selects an illustrated face according to viewing angle.
const VintageC4Brick = (() => {
  const width = .38;

  function illustrated(T, root, atlas, overlay) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    const sourceRect = f => atlas.vintageCells?.[[f.x,f.y,f.w,f.h].join(',')]?.[0] || [f.x,f.y,f.w,f.h];
    const views = Object.values(atlas.frames).map(([frame]) => sourceRect(frame));
    // Prewarm uploads this canvas before a camera selects the first view.
    canvas.width = Math.max(...views.map(rect => rect[2]));
    canvas.height = Math.max(...views.map(rect => rect[3]));
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.minFilter = texture.magFilter = T.LinearFilter;
    texture.generateMipmaps = false;
    const material = new T.SpriteMaterial({map:texture, alphaTest:.3, toneMapped:false});
    const mesh = new T.Sprite(material);
    mesh.name = 'Placed C4 illustration';
    mesh.visible = false;
    root.add(mesh);
    const eye = new T.Vector3();
    let label = '', light, heading = 0, previous;
    function sample(camera) {
      camera.getWorldPosition(eye);
      root.worldToLocal(eye);
      const elevation = Math.atan2(eye.y, Math.hypot(eye.x, eye.z));
      const facing = Math.cos(Math.atan2(eye.x,eye.z)-heading);
      const view = elevation > .72 ? 'top34' : Math.abs(facing) > .85 ? 'front' : '34';
      const frame = atlas.frames[view][0];
      // Site paint can stand 4.5 cm above the collision floor. Keep the
      // billboard inside the brick's footprint, above that paint. Moving it
      // along the eye ray and shrinking it equally preserves its projection.
      // Recompute even when the same illustration and timer are cached.
      const shift = camera.isPerspectiveCamera && eye.y > 0
        ? Math.min(.05 / eye.y, .12 / eye.length(), .2) : 0;
      const size = width * (1 - shift);
      mesh.position.copy(eye).multiplyScalar(shift);
      mesh.scale.set(size, size * frame.h / frame.w, 1);
      mesh.updateMatrixWorld();
      const stamp = view + '/' + label + '/' + light;
      if (stamp === previous) return;
      previous = stamp;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(atlas.image,...sourceRect(frame),0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.scale(canvas.width/frame.w,canvas.height/frame.h);
      VintageAssets.drawC4Overlay(ctx,overlay,frame.anchor,label,light);
      ctx.restore();
      mesh.center.set(...frame.foot);
      texture.needsUpdate = true;
    }
    return {mesh, sample, update(fuse,nextLight,yaw) {
      mesh.visible = true;
      label = fuse == null ? '' : VintageAssets.formatC4Timer(fuse);
      light = nextLight;
      heading = yaw + Math.PI;
    }, dispose() { mesh.removeFromParent(); material.dispose(); texture.dispose(); }};
  }

  async function create(T, root) {
    const [atlas, overlay] = await Promise.all([
      VintageAssets.loadView(T, 'c4', 'c4-brick/world'), VintageAssets.loadC4Overlay()
    ]);
    return illustrated(T,root,atlas,overlay);
  }
  return {create};
})();

export { VintageC4Brick };
