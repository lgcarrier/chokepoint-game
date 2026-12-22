// Authoring inputs only. The site receives the resulting JSON file.
import '../mods.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createFurnaceBrushes } from '../maps/official/furnace/furnace-brushes.js';
import { worlds } from '../maps/official/worlds.js';
import { art } from './furnace-art.mjs';

const output = new URL('../maps/official/furnace/furnace.cpmap',import.meta.url);
const registry = new URL('../registry.json',import.meta.url);
const catalog = JSON.parse(readFileSync(registry));
const entry = catalog.find(m=>m.id==='furnace');
const {names,description} = entry;

export function createPackage() {
  const yard = sign => [...[-6,-2,2,6].map(x=>[x,0,sign*21]),[0,0,sign*23]];
  return {
    format:'cpmap/2', id:'mod-furnace', version:'1.0.0', author:'Chokepoint',
    names, description, world:worlds.furnace,
    kit:'industrial/1', seed:1601,
    brushes:createFurnaceBrushes(), sourceBrushes:createFurnaceBrushes(true),
    environment:{
      sun:{direction:[-.48,.77,.42],color:[1,.90,.75],intensity:4.2},
      sky:{zenith:[.23,.36,.45],horizon:[.67,.63,.54],horizonAway:[.47,.54,.58],fog:[.54,.57,.57]},
      tune:{volSigma:.0011,volInteriorDustDensity:1,volFarHaze:.18,aoRadius:.27,aoIntensity:.65,
        aoStrength:.55,grain:.003,ca:.0001,bloom:.036,vignette:.11,lookSat:1.02}
    },
    audio:{
      emitters:[
        {id:'booth-radio',position:[0,1.32,1.64],yaw:3.141593,synth:'waltz',eqProfile:'am_radio',range:9,gain:.22,breakable:true},
        {id:'cooling-vat',position:[-20.25,1.95,-7.7],synth:'hum',range:15,gain:.08}
      ],
      floorOverrides:[{zone:[-11,-.18,-4,11,.18,4],surface:'grate'}]
    },
    playerStart:[0,0,23], vantage:{stairsFoot:[-26.5,0,-5.5],roof:[-26.5,2,-14]},
    zones:[{name:'yard',min:[-28,-26],max:[28,26]}],
    shots:{
      mrc_spawn:[-7,1.65,23,3,2,5],
      mid:[7.8,1.65,6.5,-4,1.5,-4],
      site_a:[26.8,1.65,-15.6,17,1.5,-5],
      catwalk_a:[13.4,3.22,-2.8,20.2,.9,-9.6],
      site_b:[-26.5,3.62,-13.8,-17.5,1,-7],
      ops_spawn:[-5,1.65,-23.5,2,2,-12]
    },
    spawns:{OPS:yard(-1),MRC:yard(1)},
    buyZones:{OPS:[-10,0,-25,10,2.6,-17],MRC:[-10,0,17,10,2.6,25]},
    variants:[{id:'defusal',sites:{
      A:{zone:[15,0,-13,25,2.6,-3],posts:[[20,0,-10],[16.5,0,-6],[0,0,-11]]},
      B:{zone:[-25,0,-13,-15,2.6,-3],posts:[[-20,0,-11],[-26.2,2,-14]]}
    }}],
    art
  };
}

// Keep small vectors and records together for reviewable diffs.
export function encode(value,indent='') {
  const raw=JSON.stringify(value);
  if (raw.length<=125 || !value || typeof value!=='object') return raw;
  const pad=indent+'  ', array=Array.isArray(value);
  const items=Object.entries(value).map(([key,v])=>pad+(array?'':JSON.stringify(key)+': ')+encode(v,pad));
  return (array?'[':'{')+'\n'+items.join(',\n')+'\n'+indent+(array?']':'}');
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const text=encode(createPackage())+'\n';
  const {version} = ChokepointMods.parse(text);
  const hash = await ChokepointMods.digest(text);
  if (process.argv.includes('--check')) {
    if (readFileSync(output,'utf8')!==text || entry.hash!==hash || entry.version!==version)
      throw Error('Furnace package or fingerprint is out of date');
  } else {
    writeFileSync(output,text);
    // Compatibility with a recording from the previous JS build only applies
    // to the verified package. Requalify it if the content ever changes.
    if (entry.hash && entry.hash!==hash) delete entry.legacyBuild;
    Object.assign(entry,{version,hash});
    writeFileSync(registry,JSON.stringify(catalog,null,2)+'\n');
  }
  console.log('Furnace cpmap/2 ·',Buffer.byteLength(text),'bytes');
}
