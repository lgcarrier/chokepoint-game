// Common synthetic district geometry and a small valid set of bundled artwork.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { finishes, parameterCount } from '../maps/community/v2/mineral.js';

const image = path => readFileSync(new URL('../assets/launcher/'+path, import.meta.url), 'base64');
const artwork = {
  cover:image('vintage-maps/furnace.jpg'), poster:image('loading/posters/furnace.webp'),
  deck:image('loading/decks/furnace.webp'), ops:'navtac', mrc:'red_cell', first:'OPS',
  signal:'none', weather:'embers', haze:'#445566', landmark:['Place','Square']
};
const pack = bytes => gzipSync(bytes).toString('base64');
const file = map => new File([JSON.stringify(map)], 'square.cpmap');

// Two triangles and one texel. The index block follows the float attributes.
const points = [-12,0,-12, -12,0,12, 12,0,12, 12,0,-12];
const indices = [0,1,2, 0,2,3];
const blocks = [
  new Float32Array(points), new Float32Array(Array(4).fill([0,1,0]).flat()),
  new Float32Array([0,0, 0,1, 1,1, 1,0]), new Uint16Array(indices), new Uint8Array([160,180,200,255])
];
const raw = Buffer.concat(blocks.map(b=>Buffer.from(b.buffer)));
const group = (name='',children=[]) => ({kind:'Group',name,children,pos:[0,0,0],rot:[0,0,0,1],
  scale:[1,1,1],visible:true,late:false,order:0,cast:false,receive:true,cull:true});
const mesh = () => ({...group(),kind:'Mesh',geometry:0,material:0});
const row = x => [-2,-1,0,1,2].map(z=>[x,0,z]);
const light = () => ({
  sun:1, env:1, saturation:1, wet:0,
  tune:{volSunScale:1,volAmbient:1,volSigma:0,volMaxDist:64,volFarHaze:0,volInteriorDustDensity:0,
    aoRadius:1,aoIntensity:1,aoStrength:1,bloom:0,bloomMix:0,dirt:0,streak:0,streakThreshold:1,
    flare:0,key:1,minExposure:1,maxExposure:2,adaptTau:1,agxMix:1,ca:0,vignette:0,
    grain:0,sharpen:0,lookPower:1,lookSat:1}
});

function square() {
  const type='MeshBasicMaterial';
  return {
    format:'cpmap/2',kit:'district/1',id:'mod-square',author:'Artist',version:'1.0.0',
    names:{en:'Square',fr:'Place'},description:'Rescue at the square',
    variants:[{id:'hostage',group:'hostage'}],presentation:{...artwork},robots:null,
    world:{min:[-12,-2,-12],max:[12,5,12],bounds:[-12,12,-12,12],
      shadow:[[-10,-1,-10],[10,4,10],[-12,-2,-12],[12,5,12]]},
    climate:'limestone',sun:[0,1,0],colors:Array.from({length:5},()=>[1,1,1]),
    terrain:{
      bounds:{min:[-12,-2,-12],max:[12,5,12]},playerStart:[-9,0,0,0],cameras:[[4,3,4,0,0,0]],
      collision:[{surface:'stone',positions:indices.flatMap(i=>points.slice(3*i,3*i+3))}],
      crates:[],contacts:[],water:[],interiorBoxes:[],extraction:[-9,0,0,2],enemySpawns:[],
      zones:[{min:[-12,-12],max:[12,12],name:'plaza'}],vantage:[[0,0,0],[0,1,1]],relays:[],
      pool:['lamp'],lamps:[[1,3,1,1,8]],animals:[],destructibles:[],
      teams:{OPS:row(-9),MRC:row(9)},rescue:[[-9,0,0]],hostages:row(6),guards:row(4),radius:2,
      visitor:{hostage:[1],standard:[2]},cast:{salt:[3],theme:[]},
      audio:[{id:'band',position:[2,1,0],synth:'guitar',eqProfile:'open_window',range:10,gain:.1}]
    },
    graphics:{
      initial:light(),final:light(),attribute:'stoneIrradiance',parameters:Array(parameterCount).fill(1),
      sizes:blocks.map(b=>b.byteLength),payload:pack(raw),
      tree:[group('floor',[mesh(),{...group('lamp'),kind:'PointLight',color:[1,1,1],power:1,distance:8,decay:2}]),
        group(),group()],
      geometry:[{shape:{position:[0,3,'Float32Array',false],normal:[1,3,'Float32Array',false],
        uv:[2,2,'Float32Array',false],index:[3,1,'Uint16Array',false]},groups:[],fade:null}],
      textures:[{name:'tile',width:1,height:1,pixels:4,repeat:[1,1],offset:[0,0],center:[0,0],
        props:{type:1009,format:1023,flipY:false,wrapS:1001,wrapT:1001,colorSpace:'srgb',generateMipmaps:false,
          minFilter:1006,magFilter:1006,anisotropy:1,channel:0,premultiplyAlpha:false,rotation:0}}],
      materials:[{type,name:'stone',program:finishes.findIndex(([name,,,u])=>name===type&&!u.length),
        uniforms:[],vectors:{color:[1,1,1]},maps:{map:0},
        props:{vertexColors:false,depthWrite:true,depthTest:true,transparent:false,polygonOffset:false,
          toneMapped:true,fog:true,dithering:false,colorWrite:true,premultipliedAlpha:false,forceSinglePass:false,
          wireframe:false,alphaToCoverage:false,alphaHash:false,visible:true,alphaTest:0,blending:1,side:0,
          shadowSide:null,opacity:1,polygonOffsetFactor:0,polygonOffsetUnits:0,aoMapIntensity:1,reflectivity:0}}]
    }
  };
}

export { square, artwork, blocks, raw, group, mesh, pack, file };
