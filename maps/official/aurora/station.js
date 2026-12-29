import {facadeAtlas} from './cladding.js';
import {shell} from './shell.js';
import {graphics,glacier} from './finishes.js';
import {bridge,service} from './passages.js';
import {matchMaterial} from '../../shared/industrial-materials.js';
import {isotopeFinishes} from '../isotope/isotope-finishes.js';
import {windCrust,insulatedPanels} from './surfaces.js';
import {drydockFinish} from '../../shared/drydock-finishes.js';

export function materials(G){
  const T=G.THREE;
  const kit={paving:matchMaterial(G,'concrete_dirty',false)};
  isotopeFinishes(T,kit);
  const enamel=drydockFinish(T,'enamel',3,512);
  // Station coatings are newer than the marine originals. Keep the
  // microrelief but suppress dark oxide spots on the sterile housings.
  const pigment=enamel.map.image.data;
  for(let i=0;i<pigment.length;i+=4)for(let j=i;j<i+3;j++)pigment[j]=192+pigment[j]*.24;
  enamel.normalScale.setScalar(.54);
  function finish(name,color,fill=0,base=enamel){
    const mat=base.clone();
    mat.name='aurora-'+name;
    mat.color.setHex(color);
    mat.emissive.copy(mat.color);mat.emissiveIntensity=fill;mat.emissiveMap=mat.map;
    mat.vertexColors=true;
    return mat;
  }
  const snow=windCrust(T);
  const basic=(color)=>new T.MeshBasicMaterial({color});
  Object.assign(kit,{
    snow:finish('snow',0xecf7ff,.018,snow),
    steel:matchMaterial(G,'steel_galv',false),dark:matchMaterial(G,'steel_dark',false),
    hull:finish('hull',0x688095,.06),white:finish('white',0xeff8ff,.24),
    orange:finish('orange',0xff5a16,.24),yellow:finish('yellow',0xffc12d,.35),
    ice:finish('ice',0x69c9ed,.16),glass:new T.MeshStandardMaterial({name:'aurora-cab-glass',color:0x205170,
      roughness:.17,metalness:.43,envMapIntensity:1.25,emissive:0x051623}),
    glow:basic(new T.Color(2.9,3.5,4)),warm:basic(new T.Color(4.5,2.3,1.3)),
    glassPane:new T.MeshStandardMaterial({name:'aurora-glazing',color:0x8beaff,roughness:.16,metalness:.38,transparent:true,opacity:.21,depthWrite:false}),
    lab:finish('lab',0xdceef7,.45),hall:finish('hall',0xfff6da,.95,kit.concrete),
    generator:finish('generator',0xe4e5db,.34),laboratory:finish('laboratory',0xeaf7ff,.53),
    pipe:finish('pipe',0xf8e8d4,.62,kit.deck),tunnel:finish('tunnel',0xd3f3ff,.96,kit.concrete),
    bridge:finish('bridge',0xdaecff,1.28,kit.deck),service:finish('service',0x939da2,.28),
    copper:finish('copper',0xb66738,.29),
    trim:finish('trim',0x253848,.13)
  });
  Object.assign(kit,{sill:kit.hull,pier:kit.hull,stringer:kit.white,partition:kit.laboratory,
    vent:kit.hull,curb:kit.hull});
  const panels=insulatedPanels(T);
  for(const m of [kit.hull,kit.laboratory,kit.generator,kit.service,kit.lab]){
    Object.assign(m,panels);
    m.emissiveMap=m.map;
    m.normalScale.setScalar(.67);
  }
  kit.lab.color.setHex(0xc3d6df);
  kit.lab.emissive.copy(kit.lab.color);
  kit.lab.roughness=.79;
  kit.hall.emissiveIntensity=.72;
  glacier(T,kit);
  return kit;
}
export function architecture(G,l,k,m){
  const label=graphics(G.THREE,l,k,m);
  k.fieldSign=facadeAtlas(G.THREE,m);
  const baseboards=shell(l,k,m,label);
  bridge(l,k,m,G.THREE);
  service(l,k,m,label,G.THREE);
  return baseboards;
}
