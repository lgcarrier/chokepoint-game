import {installReflections} from './ReflectionManager.js';
import {profileFor} from './RenderProfiles.js';
import {createFoliage} from './FoliageSystem.js';
import {installSurfaces} from './ProceduralMaterials.js';
import {makeQuality} from './QualityPresets.js';
import {configureSky, applyEnvironment} from './EnvironmentManager.js';
import {configureShadows} from './ShadowManager.js';
import {lightWorld} from './LightingManager.js';

// Multipliers act on the existing HDR exposure before the single display transform.
const looks = {
  harbour:    {exposure:1.035,mix:.23, vignette:.11, grain:.003, saturation:1.025},
  sandstone:  {exposure:1.00, mix:.22, vignette:.10, grain:.003, saturation:1.015},
  limestone:  {exposure:1.035,mix:.20, vignette:.10, grain:.003, saturation:1.025},
  alpine:     {exposure:1.035,mix:.21, vignette:.09, grain:.003, saturation:1.02},
  frost:      {exposure:1.00, mix:.24, vignette:.09, grain:.003, saturation:1.02},
  marsh:      {exposure:1.04, mix:.15, vignette:.09, grain:.003, saturation:1.035},
  dusk:       {exposure:1.055,mix:.18, vignette:.08, grain:.003, saturation:1.03},
  tarmac:     {exposure:1.04, mix:.19, vignette:.09, grain:.002, saturation:1.015},
  kowloon:    {exposure:1.04, mix:.16, vignette:.12, grain:.003, saturation:1.055},
  canopy:     {exposure:1.05, mix:.11, vignette:.08, grain:.002, saturation:1.025},
  terminal: {exposure:1.06, mix:.32, vignette:.12, grain:.003, saturation:1.035},
  monsoon: {exposure:1.06, mix:.22, vignette:.09, grain:.002, saturation:1.045},
};

export async function createPipeline(G, map) {
  const profile=profileFor(map), look=looks[profile];
  const options = G.params.dbg === '1' ? G.params : {};
  const quality = makeQuality(options,profile);
  G.quality = quality(G.quality);
  const surfaces = G.params.renderPhase !== '1' && G.params.source !== '1';
  const stats = {map, profile, phase:surfaces ? 2 : 1, smaaFrames:0};
  const foliage = surfaces && G.params.renderPhase!=='2' ? createFoliage(G,map,stats) : null;
  if(foliage) stats.phase=3;
  let equipment;
  if (foliage && G.params.renderPhase!=='3') {
    const {createEquipmentLighting}=await import('./ViewmodelLighting.js');
    equipment=createEquipmentLighting(G,stats);
    stats.phase=4;
  }
  let combat;
  if(equipment && G.params.renderPhase!=='4'){
    const {createCombatEffects}=await import('./CombatEffects.js');
    combat=createCombatEffects(G,profile,stats);
    stats.phase=5;
  }
  let post;
  if(combat && G.params.renderPhase!=='5'){
    const {createPostProcessing}=await import('./PostProcessingManager.js');
    post=createPostProcessing(stats,options);
    stats.phase=6;
  }
  // Load lookup tables before play. Targets grow only on the first resolve.
  const {createSMAA} = await import('./SMAA.js');
  const smaa = await createSMAA(G.THREE);
  const pipeline = {
    stats, foliage, equipment, combat, post, exposure:look.exposure, stockShadows:options.shadowFilter==='pcf',
    quality(source) {
      const q=quality(source);
      foliage?.quality(q);
      combat?.quality(q);
      return q;
    },
    sky:sky => configureSky(sky, map),
    grade(material) {
      // Retain the native exposure, vignette and hit feedback. Only replace
      // the two linear tint vectors that otherwise apply one look everywhere.
      const palettes = {
          harbour:    ['0.85,0.97,1.10','1.08,1.00,0.92'],
          sandstone:  ['0.86,0.96,1.10','1.06,1.00,0.91'],
          limestone:  ['0.84,0.98,1.09','1.08,1.01,0.91'],
          alpine:     ['0.83,0.97,1.11','1.08,1.02,0.94'],
          frost:      ['0.82,0.96,1.14','1.05,1.01,0.97'],
          marsh:      ['0.77,1.00,1.08','1.08,1.02,0.89'],
          dusk:       ['0.81,0.94,1.15','1.10,1.00,0.91'],
        tarmac:     ['0.76,0.96,1.15','1.10,1.01,0.90'],
        kowloon:    ['0.86,0.92,1.22','1.04,0.98,1.03'],
        canopy:     ['0.77,0.98,1.07','1.12,1.04,0.84'],
        terminal: ['0.82,0.98,1.13','1.09,1.00,0.87'],
        monsoon: ['0.66,0.94,1.24','1.15,1.01,0.83'],
      };
      const [shade,lit] = palettes[profile];
      material.fragmentShader=material.fragmentShader.replace(
        'vec3 sh = vec3(0.80, 1.01, 1.13), hi = vec3(1.07, 1.0, 0.90);',
        `vec3 sh = vec3(${shade}), hi = vec3(${lit});`);
    },
    resolve(renderer, target, draw) {
      if (G.quality.antialias !== 'smaa') return target.texture;
      stats.smaaFrames++;
      return smaa.resolve(renderer,target,draw);
    },
    install() {
      const {renderer, render, THREE:T} = G;
      renderer.outputColorSpace = T.SRGBColorSpace;
      const tune = render.tune;
      // Native grade already mixes ACES and AgX in linear space and encodes sRGB.
      // A second renderer tone map would clip emissive values before bloom.
      Object.assign(tune,{agxMix:options.tone === 'aces' ? 0 : look.mix,
        vignette:look.vignette,grain:look.grain,ca:.0001,sharpen:.23});
      post?.quality(G.quality);
      render.post.saturation = look.saturation;
      stats.toneMix = tune.agxMix;
      if (G.ground?.kind==='terminal' && options.reflections !== 'original') installReflections(G,stats);
      applyEnvironment(G,map,stats);
      configureShadows(G,map,stats,pipeline.stockShadows);
      lightWorld(G,map,stats);
      foliage?.install();
      const disposeSurfaces = surfaces ? installSurfaces(G,map,stats) : null;
      equipment?.install();
      combat?.install();
      window.addEventListener('pagehide', event => {
        if (!event.persisted) {
          smaa.dispose();
          disposeSurfaces?.();
          foliage?.dispose();
          equipment?.dispose();
          combat?.dispose();
        }
      },{once:true});
    }
  };
  return pipeline;
}
