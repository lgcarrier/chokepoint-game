import { createEnvironmentArtKit } from '../../shared/common.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { drydockFinish, drydockGraphics } from '../../shared/drydock-finishes.js';
import { matchMaterial } from '../../shared/industrial-materials.js';

// Opt in here only. Sandstone and other maps use their own art kits.
function createDrydockMaterialKit(i) {
  const T = i.THREE;
  const start = performance.now();
  const heritage = createEnvironmentArtKit(T, (three, kind) => createMasonryFinish(three, kind, true));
  const concrete = drydockFinish(T, 'concrete', 4, 1024);
  const plate = drydockFinish(T, 'deck', 1.28);
  const {material: graphics, charts} = drydockGraphics(T);
  const depot = (name, options = {}) => matchMaterial(i, name, !!options.inside, !!options.transparent, options);
  const kit = {
    // Masonry
    // Built walls are limewashed, as on Masonry; cut stone carries the
    // arches, piers and parapets; flat roofs are screeded.
    sandstone: heritage.finish('lime'),
    quarryRock: heritage.finish('sandstone'),
    limeRoof: heritage.finish('lime-buff'),
    roofBallast: heritage.finish('packed-earth'),
    ashlar: heritage.finish('ashlar'),
    plaster: heritage.finish('lime-repair'),
    cutStone: heritage.finish('dressed-block'),
    sandFloor: heritage.finish('loose-sand'),
    stoneFloor: heritage.finish('paving'),
    stoneDeck: heritage.finish('screed'),
    tunnelFloor: concrete,
    crateWood: heritage.finish('wood'),
    crateFrame: heritage.detail('wood'),
    // Dry Dock
    tank: drydockFinish(T, 'tank', 5, 1024),
    enamel: drydockFinish(T, 'enamel', 1.8), graphics, charts,
    concreteFloor: concrete,
    concreteWall: concrete,
    roofMembrane: depot('asphalt'),
    corrugated: drydockFinish(T, 'zinc', 2.56),
    // Chokepoint
    steelDeck: plate,
    steelBar: depot('steel_dark'),
    steelDoor: depot('steel_worn'),
    ductFloor: plate,
    rust: depot('steel_rust'),
    cabPaint: depot('paint_teal'),
    tire: depot('tire'),
  };
  kit.sandFloor.normalScale.setScalar(.57);
  kit.thresholdSand = kit.sandFloor.clone();
  kit.thresholdSand.name = 'drydock-threshold-sand';
  kit.thresholdSand.transparent = true;
  kit.thresholdSand.depthWrite = false;
  // The barrel is unwrapped along the vault by drawDrydockRoofs.
  kit.vaultLining = concrete.clone();
  kit.vaultLining.color.setRGB(.52,.59,.63);
  kit.vaultLining.name = 'drydock-vault-lining';
  kit.plaster.color.setRGB(1,.77,.56);
  kit.shutter = kit.roofSheet = kit.corrugated;
  kit.packedSand = kit.sandFloor;
  // The crushed aggregate on the flat industrial roofs is cooler than the
  // sand on the tunnel terraces, and has no scored tile joints.
  kit.roofBallast.color.setRGB(.53, .68, .76);
  kit.slabFloor = concrete.clone();
  kit.slabFloor.color.setRGB(.67,.59,.51);
  kit.slabFloor.roughness = .76;
  kit.slabFloor.name = 'drydock-polished-concrete';
  kit.guardPaving = heritage.finish('paving');
  kit.roofTop = kit.tunnelFloor;
  kit.crateFrame.color.setRGB(.62, .56, .5);
  // A pane is a closed box, so each viewpoint sees one outside face. The low
  // iron-green tint leaves the warehouse floor visible in direct sunlight.
  kit.glass = new T.MeshStandardMaterial({ name: 'drydock-skylight-glass',
    color: 0xb9ccc7, transparent: true, opacity: .12, roughness: .16,
    metalness: 0, side: T.FrontSide, depthWrite: false });
  kit.mezzanineGlass = new T.MeshStandardMaterial({ name:'drydock-mezzanine-glass', color:0x90a8a2,
    roughness:.31, roughnessMap:kit.concreteWall.map, metalness:.12, transparent:true, opacity:.19,
    side:T.DoubleSide, depthWrite:false });
  kit.paper = new T.MeshStandardMaterial({ color:0xdacfb4, roughness:.94 });
  kit.cabGlass = new T.MeshStandardMaterial({ name:'drydock-tanker-glass', color:0x65838b, roughness:.17, metalness:.22 });
  kit.cabGlass.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float cabHeight;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncabHeight=position.y;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float cabHeight;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=mix(vec3(.14,.21,.25),vec3(1.28,1.32,1.4),smoothstep(1.71,2.31,cabHeight));`);
  };
  kit.markerRed = new T.MeshStandardMaterial({ color:0xaa3929, emissive:0x440c02, roughness:.37 });
  // Retain the familiar sector colours and site letters.
  kit.lamp = new T.MeshStandardMaterial({ color: 0xeee3ca, emissive: 0xffe6b2, emissiveIntensity: 1.35, roughness: .5 });
  kit.lamp.name = 'drydock-lamp';
  for (const [letter, name, colour] of [['A', 'WAREHOUSE', '#3b596a'], ['B', 'ARCH COURT', '#9c5a34']]) {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 256;
    const c = canvas.getContext('2d');
    c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, 768, 256);
    c.strokeStyle = '#2f3a40'; c.lineWidth = 6; c.strokeRect(10, 10, 748, 236);
    c.fillStyle = colour; c.fillRect(22, 22, 196, 212);
    c.textAlign = 'center'; c.fillStyle = '#f7efd9'; c.font = 'bold 190px sans-serif';
    c.fillText(letter, 120, 196);
    c.textAlign = 'left'; c.fillStyle = '#2f3a40'; c.font = 'bold 76px sans-serif';
    c.fillText(name, 246, 178);
    c.font = 'bold 26px monospace'; c.fillText('DEPOT  /  SECTOR ' + letter, 250, 70);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
    kit['sign' + letter] = new T.MeshStandardMaterial({ map: texture, roughness: .78, metalness: .08 });
    kit['sign' + letter].name = 'drydock-sign-' + letter;
  }
  // Wall cladding turns the sheet so its ribs run vertically.
  kit.vertical = new Set(['shutter']);
  kit.tops = { sandstone: 'roofTop', plaster: 'roofTop', concreteWall: 'roofTop' };
  kit.wallFinishes = new Set(['sandstone', 'ashlar', 'plaster', 'concreteWall', 'corrugated', 'stoneDeck']);
  kit.heritage = heritage;
  const textures = new Set();
  for (const material of Object.values(kit)) if (material?.isMaterial)
    for (const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])
      if (material[key]) textures.add(material[key]);
  const texels = [...textures].reduce((sum,t) => sum+t.image.width*t.image.height,0);
  kit.cost = {bakeMs:performance.now()-start,textures:textures.size,rgbaMipMiB:texels*16/3/1048576};
  return kit;
}

export { createDrydockMaterialKit };
