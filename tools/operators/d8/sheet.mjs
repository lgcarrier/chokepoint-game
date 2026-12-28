// The first input is the exact pose grid. The remaining inputs are style
// references only. The guide's placement data is retained for registration.
import {join} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync,mkdtempSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {job,base,root,guns,paintingPath} from './catalog.mjs';
import {guide} from './guide.mjs';
import {savePNG} from '../studio.mjs';

export const fingerprint=data=>createHash('sha256').update(data).digest('hex');
export const reference=(skin,item)=>join(base,'references',skin,item+'.png');
const facing=['front facing us','front three-quarter toward screen left','exact left profile facing screen left',
  'rear three-quarter away toward screen left','back facing us, looking away','rear three-quarter away toward screen right',
  'exact right profile facing screen right','front three-quarter toward screen right'];
const camera={
  level:'Eye-level orthographic view.',
  above:'High camera looking DOWN at 45 degrees. Show the tops of the head, shoulders and held items.',
  below:'Low camera looking UP at 45 degrees. Show the underside of the chin, soles and held items.',
  top:'Exact overhead 90 degree plan view looking straight DOWN. Forward is UP the page. Show the crown and shoulders.',
  bottom:'Exact underside 90 degree view looking straight UP. Forward is UP the page. Soles nearest the camera.'
};
function held(item){
  const shield=item.startsWith('ballistic_shield');
  if(shield)return 'Full ballistic shield on the left arm, '+held(item.slice('ballistic_shield_'.length)||'kron_p28')+' in the right hand';
  if(item==='moretti_twin_40')return 'Two matching Moretti Twin .40 pistols, one per hand';
  if(item==='unarmed')return 'Unarmed, completely empty hands, no weapons';
  if(item==='defusal_kit')return 'Defusal kit, match the hand tools and reader in each pose';
  if(item.endsWith('_grenade'))return 'One '+item.replace('_',' ')+', only until release. After release show an empty throwing hand';
  const gun=guns[item.replace(/_suppressed$/,'')];
  return (gun?.name||item.replaceAll('_',' '))+(item.endsWith('_suppressed')?' with a long fitted suppressor':'');
}
export function prompt({cells,skin,item,elevation,clip,cols,rows,original=false}){
  const instructions=[
    'Paint the first reference frame by frame as a finished sprite sheet for a vintage tactical FPS. Exactly '+cols+' equal columns by '+rows+' equal rows with '+cells.length+' isolated complete figures in reading order. Match the first image aspect ratio and grid. Leave any trailing blank slots completely empty.',
    'Image 1 is a volumetric pose guide ONLY. Copy each camera angle, orientation, silhouette, foot position, leg overlap, wrist position, muzzle direction and occlusion precisely. Redraw every character as one continuous illustration with natural anatomy. Absolutely no spheres, joints, seams between limbs, mannequin surfaces or segmented paper parts.',
    'Image 2 defines the original '+skin.replaceAll('_',' ')+' identity, costume, face, colors, materials, boots and detailed vintage sprite style. Match it exactly across all frames. Use sharp hand-inked dark edges, tight pixel clusters, shaded cloth folds over bent knees and elbows, bright metal accents and deep contact shadows between hands and objects. Consistent scale, proportions, lighting and straps.',
    held(item)+'. '+(item==='unarmed'?'':'Use image 3 (buy-menu and first-person references) for the exact item design and grip only. Never paint an overlay, disembodied hands or spare objects. Respect which parts of the item are concealed by the operator.'),
    camera[elevation]+' Action is '+clip.replace(/[A-Z]/g,c=>' '+c.toLowerCase())+'. Follow all distinct stages of the action and the weight transfer shown in the first image.'];
  if(clip==='death')instructions.push('One continuous controlled collapse onto the same side. From left to right show losing balance, folding, landing, then resting completely on the ground. Relaxed hands, no blood.');
  if(original)instructions.push('The last reference is the original costume turnaround. Preserve its characteristic silhouette, headgear, strap placement and color blocking while keeping the detailed finish of image 2.');
  if(item==='c4'&&clip==='objective')instructions.push('Planting action. Both hands are reaching toward the separate charge in the world. Follow the empty hands in Image 1 and leave the charge outside the sprite.');
  for(let r=0;r<rows;r++){
    const group=cells.slice(r*cols,r*cols+cols),angles=new Set(group.map(c=>c.dir));
    const desc=angles.size===1?facing[group[0].dir]:group.map(c=>facing[c.dir]).join(' / ');
    instructions.push('Row '+(r+1)+' left to right, '+(elevation==='top'||elevation==='bottom'?'all forward up':desc)+', keys '+group.map(c=>c.tick).join(', ')+'.');
  }
  instructions.push('Transparent background with clean alpha. Leave generous empty margins on all sides of each figure. Keep every boot, finger and weapon inside its cell. No labels, scenery, cast shadows, lines, frames, glows, text or watermarks. Large sharp PNG.');
  return instructions.join('\n');
}
function gridShape(n){
  const cols=n<=4?n:Math.ceil(n/Math.ceil(n/4));
  return {cols,rows:Math.ceil(n/cols)};
}

export function contact(images,{cols,rows},side=320){
  const width=cols*side,height=rows*side,data=Buffer.alloc(width*height*4);
  const limits=images.map(({bounds:[l,t,r,b]})=>Math.max(r-l,b-t));
  const scale=(side*.82)/Math.max(...limits);
  images.forEach(({width:w,data:src,bounds:[l,t,r,b]},index)=>{
    const density=w/384;
    const cx=(index%cols+.5)*side,cy=(Math.floor(index/cols)+.5)*side;
    const a=Math.floor(cx-(r-l)*scale/2),z=Math.floor(cy-(b-t)*scale/2);
    for(let y=0;y<(b-t)*scale;y++){
      const sy=Math.floor((t+y/scale)*density);
      for(let x=0;x<(r-l)*scale;x++){
        const sx=Math.floor((l+x/scale)*density);
        data.writeUInt32LE(src.readUInt32LE((sy*w+sx)*4),((z+y)*width+a+x)*4);
      }
    }
  });
  return {width,height,data};
}

export function prepare(id){
  const sheet=job(id),{cells,skin,item}=sheet;
  const target=join(root,'sheets',id);
  if(existsSync(join(target,'manifest.json')))return target;
  if(cells.some(c=>paintingPath(skin,item,c.clip,c.elevation,c.dir,c.tick)))
    throw Error('A painting already exists in '+id);
  const sources=[reference(skin,'costume')];
  if(item!=='unarmed')sources.push(reference(skin,item));
  const original=existsSync(reference(skin,'original'));
  if(original)sources.push(reference(skin,'original'));
  const refs=sources.map(path=>({path,sha256:fingerprint(readFileSync(path))}));
  const shape=gridShape(cells.length);
  const images=cells.map(c=>guide(c));
  const manifest={...sheet,...shape,original,refs,cells:cells.map(({uses,...c},i)=>{
    const {bounds,scale,pivot}=images[i];
    return {...c,bounds,scale,pivot};
  })};
  mkdirSync(join(root,'sheets'),{recursive:true});
  const staging=mkdtempSync(join(root,'sheets','.prep-'));
  savePNG(join(staging,'guide.png'),contact(images,shape));
  manifest.guide=fingerprint(readFileSync(join(staging,'guide.png')));
  writeFileSync(join(staging,'prompt.txt'),prompt(manifest)+'\n');
  writeFileSync(join(staging,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  renameSync(staging,target);
  return target;
}
