// Run the r180 SMAA shaders on the native composer's display-encoded buffer,
// before sharpening and dithering. Keep the existing fullscreen triangle.
import {shaders} from './smaa/shaders.js';

export async function createSMAA(T) {
  async function lookup(name, filter) {
    const image = new Image();
    image.src = new URL('./smaa/'+name+'.png',import.meta.url).href;
    await image.decode();
    const texture = new T.Texture(image);
    texture.minFilter = texture.magFilter = filter;
    texture.generateMipmaps = texture.flipY = false;
    texture.needsUpdate = true;
    return texture;
  }
  const [area,search] = await Promise.all([
    lookup('area',T.LinearFilter), lookup('search',T.NearestFilter)
  ]);
  const stages = shaders(T.Vector2).map(({name,defines,uniforms,vertexShader,fragmentShader}) => {
    const target = new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false});
    const material = new T.ShaderMaterial({
      name:'post-'+name, defines:defines || {}, uniforms, vertexShader, fragmentShader,
      depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false
    });
    return {material,target,uniforms};
  });
  const [edges,weights,blend] = stages;
  edges.material.defines.SMAA_THRESHOLD = "0.072";
  weights.uniforms.tArea.value = area;
  weights.uniforms.tSearch.value = search;
  weights.uniforms.tDiffuse.value = edges.target.texture;
  blend.uniforms.tDiffuse.value = weights.target.texture;
  return {
    resolve(renderer,source,draw) {
      const {width,height} = source;
      if (edges.target.width !== width || edges.target.height !== height) {
        for (const stage of stages) {
          stage.target.setSize(width,height);
          stage.uniforms.resolution.value.set(1/width,1/height);
        }
      }
      edges.uniforms.tDiffuse.value = blend.uniforms.tColor.value = source.texture;
      // The edge shader discards non-edges. Clear history even with autoClear off.
      renderer.setRenderTarget(edges.target);
      renderer.clear(true,false,false);
      for (const stage of stages) draw(stage.material,stage.target);
      return blend.target.texture;
    },
    dispose() {
      for (const stage of stages) { stage.target.dispose(); stage.material.dispose(); }
      area.dispose(); search.dispose();
    }
  };
}
