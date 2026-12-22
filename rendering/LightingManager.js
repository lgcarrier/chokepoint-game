import {profileFor} from './RenderProfiles.js';
// Calibrate existing hemispheres instead of stacking ambient sources. Keep
// directional intensities under weather control, including authored night hours.
const palettes={
  harbour:    [0xc3ddff,0xb6977b,.42, 0xffdec0,.90],
  sandstone:  [0xc3dfff,0xd1ad81,.37, 0xffdda6,.89],
  limestone:  [0xc4e1ff,0xb69f82,.42, 0xffdeae,.88],
  alpine:     [0xbfdcff,0xa2ab80,.46, 0xffe4bd,.87],
  frost:      [0xd5e8ff,0xb1c6de,.36, 0xffebd0,.86],
  marsh:      [0xc3e4ff,0x9aaa6b,.46, 0xffdfac,.86],
  dusk:       [0xaccfff,0xab8a84,.46, 0xffd8b2,.86],
  tarmac:     [0xbddaff,0xb39980,.66, 0xffce96,.92],
  kowloon:    [0x97c9ff,0xbd8395,.70, 0x9fc6ff,.87],
  canopy:     [0xc4e7ff,0x91af67,.73, 0xffdfac,.85],
  terminal:  [0xc2ddff,0xb59c82,.44, 0xffdec2,.89],
  monsoon: [0xb7d8e8,0x97a27a,.35, 0xffe4bc,.84],
};

export function lightWorld(G,map,stats) {
  const T=G.THREE;
  const [sky,floor,strength,key,shadow]=palettes[profileFor(map)];
  const sun=G.render.sun;
  const sunTint=new T.Color(key);
  const night=sun.intensity<1.5;
  if (!night || map==='kowloon') sun.color.lerp(sunTint,.35);
  // The weather system animates intensity on storm frames. Modulate radiance
  // in the colour instead so the time-of-day curve and flashes remain intact.
  if (!night) sun.color.multiplyScalar({tarmac:1.16,canopy:1.22,monsoon:1.14}[map] || 1);
  sun.shadow.intensity=shadow;
  if (map==='kowloon') G.render.viewFill=1.80;
  let hemi;
  G.level?.root?.traverse(o=>{
    if (o.isHemisphereLight && o.intensity>0 && (!hemi || hemi.intensity<o.intensity)) hemi=o;
  });
  if (!hemi) {
    hemi=new T.HemisphereLight(sky,floor,strength*(night ? .45 : 1));
    hemi.name='Sky and ground';
    G.scene.add(hemi);
  } else {
    hemi.color.lerp(new T.Color(sky),.55);
    hemi.groundColor.lerp(new T.Color(floor),.52);
  }
  stats.hemisphere=hemi.name || 'climate';
  if (map==='terminal') {
    // Many fixtures have no radiance at a given fragment. Skip the direct
    // BRDF only after Three has computed visibility. Keep all shadow derivatives
    // and all sources, including those just outside the camera frustum.
    const chunks=T.ShaderChunk;
    const body=chunks.lights_fragment_begin;
    const end=body.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
    if(end>0) chunks.lights_fragment_begin=body.slice(0,end)
      .replaceAll('RE_Direct( directLight,','if ( directLight.visible ) RE_Direct( directLight,')+body.slice(end);
  }
}
