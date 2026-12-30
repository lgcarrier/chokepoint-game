// Export world profiles. Source PNGs are the full-resolution
// transparent cutouts behind the shop atlas, stored in a separate art archive.
// node tools/operators/ground-profiles.mjs /path/to/icons-delivery-2-sources.zip
// Requires unzip, cwebp, dwebp and potrace (offline only).
import {execFileSync as run} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import bundle from '../../node_modules/playwright-core/lib/utilsBundle.js';
import {CP_WEAPON_DATA} from '../../engine/combat/arsenal.js';

const {PNG}=bundle;
const archive=process.argv[2];
if (!archive) throw Error('Specify the shop source ZIP archive');
const output=new URL('../../assets/vintage/ground/',import.meta.url);
const profiles={};
// Game ID, illustration in the source archive, texture width in pixels.
// Keep similar texel density between standard and suppressed variants.
const input=[
  ['volk_9x19','glock18',448], ['rh_45_covert','usp',448],
  ['rh_45_covert-suppressed','usp_sil',640],
  ['kron_p28','p228',448], ['falcon_50','deagle',448],
  ['moretti_twin_40','elite',448], ['arden_57','fiveseven',448],
  ['moretti_12g','m3',768], ['moretti_auto12','xm1014',768],
  ['m10_micro','mac10',512], ['bauer_s9','tmp',640],
  ['rh_sub5','mp5',640], ['rh_u45','ump45',640], ['arden_r90','p90',640],
  ['sentinel_556','galil',768], ['rafale_556','famas',768],
  ['kz_47','ak47',768], ['kestrel_m4','m4a1',768],
  ['kestrel_m4-suppressed','m4a1_sil',768],
  ['kron_552','sg552',768], ['bauer_a77','aug',768],
  ['bauer_recon','scout',768], ['apex_338','awp',768],
  ['rh_308_auto','g3sg1',768], ['kron_550_dmr','sg550',768],
  ['arden_saw249','m249',768],
  ['combat_knife','knife',512], ['ballistic_shield','shield',384],
  ['frag_grenade','hegrenade',192], ['stun_grenade','flashbang',144],
  ['smoke_grenade','smokegrenade',140],
  ['c4','c4',384], ['defusal_kit','defuser',256]
];
for(const key of Object.keys(CP_WEAPON_DATA.guns))
  if(!input.some(([id])=>id===key)) throw Error('Missing ground artwork for '+key);

// The pair has disjoint alpha components but overlapping bounding boxes.
// Use one complete pistol for both instances so they can rest independently.
function firstPistol({width:w,height:h,data}){
  const seed=data.findIndex((a,i)=>i%4===3 && a>0)>>2;
  if (seed<0) throw Error('Missing Moretti artwork');
  const pixels=new Set([seed]);
  let l=w,t=h,r=0,b=0;
  for(const i of pixels){
    const x=i%w,y=Math.floor(i/w);
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    for (const j of [i-w,i+w,x>0?i-1:-1,x<w-1?i+1:-1])
      if(data[4*j+3]) pixels.add(j);
  }
  const one=new PNG({width:r-l+1,height:b-t+1});
  for (const i of pixels){
    const j=i%w-l+(Math.floor(i/w)-t)*one.width;
    data.copy(one.data,4*j,4*i,4*i+4);
  }
  return one;
}

// In flight only the canister remains. The shop shows the complete grenade
// with its lever on the right. Extract the unobstructed half of the shell
// and unfold it symmetrically for the two curved faces of the flight mesh.
// Coordinates are relative to the full-resolution transparent shop cutout.
const shellAxes={frag_grenade:85/192,stun_grenade:60/144,smoke_grenade:61/140};
function releasedCanister(image,axis){
  const half=Math.round(axis*image.width);
  const out=new PNG({width:2*half,height:image.height});
  for(let y=0;y<image.height;y++)for(let x=0;x<half;x++){
    const i=4*(image.width*y+x);
    for(const u of [x,out.width-x-1])
      image.data.copy(out.data,4*(out.width*y+u),i,i+4);
  }
  return out;
}

// Polyline reduction in final texture pixels. Potrace emits closed rings in
// bottom-up coordinates, whereas the mesh uses top-left pixel edge coordinates.
function simplify(ring,width,height){
  const clamp=(x,max)=>Math.max(0,Math.min(max,Math.round(10*x)/10));
  const pts=ring.map(([x,y])=>[clamp(x,width),clamp(height-y,height)]);
  const keep=[];
  function visit(i,j){
    const [x,y]=pts[i], dx=pts[j][0]-x, dy=pts[j][1]-y;
    let far=-1,dist=.85;
    for(let k=i+1;k<j;k++){
      const u=pts[k][0]-x,v=pts[k][1]-y;
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(u-t*dx,v-t*dy);
      if(d>dist){dist=d;far=k;}
    }
    if(far<0) keep.push(pts[i]);
    else {visit(i,far);visit(far,j);}
  }
  visit(0,pts.length-1);
  return keep;
}

function trace({width,height,data}){
  const mask=Buffer.alloc(width*height);
  for(let i=0;i<mask.length;i++) mask[i]=255-data[4*i+3];
  const input=Buffer.concat([Buffer.from('P5\n'+width+' '+height+'\n255\n'),mask]);
  const paths=JSON.parse(run('potrace',['-b','geojson','-a','.75','-t','5','-o','-','-'],{input}));
  const shapes=paths.features.map(({geometry})=>{
    const [outer,...holes]=geometry.coordinates.map(r=>simplify(r,width,height));
    return {outer,holes:holes.filter(h=>h.length>2)};
  });
  return {width,height,shapes};
}

mkdirSync(output,{recursive:true});
for(const [id,source,width] of input){
  let image=PNG.sync.read(run('unzip',['-p',archive,'icons/work/'+source+'_key.png']));
  if(id==='moretti_twin_40') image=firstPistol(image);
  if(shellAxes[id]) image=releasedCanister(image,shellAxes[id]);
  const {data}=image;
  for(let i=0;i<data.length;i+=4){
    // Remove residual green keying inside sights, guards and grenade rings.
    if(!data[i+3] || data[i+1]-Math.max(data[i],data[i+2])>28) {
      data.fill(0,i,i+4);
      continue;
    }
    // The shop bypasses scene grading. Lift dark metal for the world pass
    // without clipping the highlights, changing its hue or lifting black ink.
    const peak=Math.max(data[i],data[i+1],data[i+2])/255;
    const gain=1+.96*(1-peak)**2;
    for(let c=i;c<i+3;c++) data[c]=Math.round(data[c]*gain);
  }
  const webp=run('cwebp',['-quiet','-preset','drawing','-q','94','-m','6',
    '-resize',String(width),'0','-o','-','--','-'],{input:PNG.sync.write(image)});
  const decoded=PNG.sync.read(run('dwebp',['-quiet','-o','-','--','-'],{input:webp}));
  if(decoded.width!==width) throw Error('Unexpected image dimensions for '+id);
  profiles[id]=trace(decoded);
  if(profiles[id].shapes.length!==1 || profiles[id].shapes[0].outer.length<3)
    throw Error('Invalid profile for '+id);
  writeFileSync(new URL(id+'.webp',output),webp);
}
writeFileSync(new URL('profiles.json',output),JSON.stringify(profiles)+'\n');
