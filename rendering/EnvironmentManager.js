import {profileFor} from './RenderProfiles.js';
// Linear RGB. Preserve each climate's procedural sky, disk and lightning.
// Tint the sky before the native PMREM capture, including a lower hemisphere
// seen only by the probe. No new cube allocation or per-frame recapture.
const skies = {
  harbour:    {zenith:[.82,.94,1.09], horizon:[1.11,1.03,.94], ground:[.087,.083,.076], gain:.89},
  sandstone:  {zenith:[.79,.93,1.13], horizon:[1.09,1.02,.91], ground:[.16,.12,.08], gain:.86},
  limestone:  {zenith:[.81,.95,1.09], horizon:[1.10,1.04,.93], ground:[.115,.099,.081], gain:.90},
  alpine:     {zenith:[.78,.95,1.14], horizon:[1.09,1.04,.96], ground:[.082,.100,.083], gain:.93},
  frost:      {zenith:[.85,.95,1.11], horizon:[1.05,1.03,1.00], ground:[.15,.17,.19], gain:.89},
  marsh:      {zenith:[.82,.99,1.07], horizon:[1.07,1.05,.92], ground:[.073,.093,.058], gain:.92},
  dusk:       {zenith:[.81,.93,1.14], horizon:[1.03,1.04,1.08], ground:[.043,.051,.065], gain:.96},
  tarmac:     {zenith:[.82,.94,1.08], horizon:[1.16,1.04,.92], ground:[.13,.115,.10], gain:.95},
  kowloon:    {zenith:[.72,.89,1.19], horizon:[.94,1.08,1.18], ground:[.038,.049,.072], gain:1.10},
  canopy:     {zenith:[.81,1.0,1.09], horizon:[1.04,1.05,.92], ground:[.082,.115,.061], gain:.87},
  terminal:  {zenith:[.73,.88,1.10], horizon:[1.14,1.03,.94], ground:[.060,.074,.09], gain:.81},
  monsoon: {zenith:[.80,.98,1.14], horizon:[1.10,1.07,.92], ground:[.068,.095,.082], gain:.76},
};

export function configureSky(sky,map) {
  const {material}=sky.mesh;
  const {zenith,horizon,ground}=skies[profileFor(map)];
  const main=/void\s+main\s*\(\s*(?:void)?\s*\)/;
  if (!main.test(material.fragmentShader)) throw Error('Expected the procedural sky shader');
  material.fragmentShader=material.fragmentShader.replace(main,'void originalSky()')+`
    void main() {
      originalSky();
      float elevation=normalize(vDir).y;
      vec3 tint=mix(vec3(${horizon}),vec3(${zenith}),smoothstep(0.0,0.67,elevation));
      vec3 radiance=gl_FragColor.rgb*tint;
      float bounce=uEnv*smoothstep(0.0,0.42,-elevation);
      float ambient=clamp(dot(uHorAway,vec3(.2126,.7152,.0722))*2.6,.07,1.);
      gl_FragColor.rgb=mix(radiance,vec3(${ground})*ambient,bounce);
    }`;
  material.needsUpdate=true;
}

export function applyEnvironment(G,map,stats) {
  if (G.render.env) G.scene.environment=G.render.env;
  G.scene.environmentIntensity *= skies[profileFor(map)].gain;
  stats.ibl=!!G.scene.environment;
  stats.environmentIntensity=G.scene.environmentIntensity;
}
