import {validatePresentation} from './presentation.js';
import {validateRobots} from './robots.js';
import {validatePort} from './harbor-port.js';
import {validateApron} from './harbor-apron.js';
import {validatePractice} from '../../../engine/practice/format.js';

export const isHarbor=d=>d?.format==='cpmap/2'&&d.kit==='harbor/1';
// Limit the visual refresh to the original edition. Other harbor authors
// choose their own signage and cover, even if they use the same vessel.
export const isOriginalBlackSquall=d=>isHarbor(d)&&d.id==='mod-black-squall'&&d.version==='1.0.0'&&
  d.port.shipName==='KITTIWAKE'&&d.port.craneId==='QUAY 04';
const check=(ok,name)=>{if(!ok)throw Error('Invalid harbor '+name);};
const dict=v=>v&&Object.getPrototypeOf(v)===Object.prototype;
const has=(o,k)=>Object.hasOwn(o,k);
const fields=(v,names)=>dict(v)&&Object.keys(v).length===names.length&&names.every(k=>has(v,k));
const size=(a,min,max=min)=>Array.isArray(a)&&a.length>=min&&a.length<=max;
const num=(n,min=-256,max=256)=>Number.isFinite(n)&&n>=min&&n<=max;
const uint=(v,max)=>Number.isInteger(v)&&num(v,0,max);
const vec=(a,n=3)=>size(a,n)&&a.every(x=>num(x));
const label=s=>typeof s==='string'&&/^[\p{L}\p{N} _.,'’—-]{1,72}$/u.test(s);
const axis=v=>['x','y','z'].includes(v);
const bool=v=>typeof v==='boolean';
const flags=(o,kinds)=>dict(o)&&Object.keys(o).every(k=>has(kinds,k)&&kinds[k](o[k]));
const colors='white yellow green grey blue teal orange red'.split(' ');
const materials=new Set(('steel_worn steel_rust wood_dark rubber paint_yellow paint_red steel_dark paint_blue concrete '+
  'paint_grey hazard_stripes paint_orange chainlink corrugated_roof concrete_painted steel_galv floor_epoxy aluminium '+
  'diamond_plate paint_white glass_dirty wood_pallet steel_bare concrete_dirty tire paint_teal').split(' '));
const models=new Set(('barrel bollard_mooring bollard_post cable_reel cardboard_boxes crate_stack crate_wood dumpster '+
  'fence_panel floodlight_stand forklift gas_cylinders gate_arm generator guard_booth ibc_tote jerry_can jersey_barrier '+
  'light_mast pallet pallet_stack pipe_stack relay_node sandbags shelf_rack sign_post tarp_cargo tire_stack toolbox_cart traffic_cone').split(' '));
const decals=new Set('arrow berth4 caution_stripes grime_streak hazard_voltage hazard_general leak_stain no_entry oil_stain rust_run'.split(' '));
const prop={marking:label,seed:v=>Number.isInteger(v)&&num(v,-1e6,1e6),color:v=>colors.includes(v),
  sign:v=>decals.has(v),posts:v=>['left','both'].includes(v),forksUp:v=>num(v,0,1)};
const positive=v=>num(v,.0001,256);
const options={seg:v=>uint(v,32)&&v>=3,cast:bool,recv:bool,r:v=>vec(v),p:v=>vec(v),axis,
  depthAxis:axis,depth:positive,width:positive,bevel:v=>num(v,0,1),radial:v=>uint(v,12)&&v>=3,
  tension:v=>num(v,0,1),rTop:positive};
function validatePieces(pieces){
  let paints=0,vertices=0,props=0,lamps=0,relays=0,labels=0;
  const mat=v=>materials.has(v)||fields(v,['paint'])&&uint(v.paint,paints-1);
  const extra=o=>o===undefined||flags(o,options);
  const numeric=(a,start,end)=>a.slice(start,end).every(x=>num(x));
  check(size(pieces,1,3500),'piece count');
  for(const row of pieces){
    check(size(row,2,3)&&size(row[1],2,8),'piece');
    const [kind,a,scale]=row,[x,y,z,r,o]=a;
    check(row.length===2||kind==='prop'&&num(scale,.02,5),'scale');
    switch(kind){
      case 'chock':case 'cabinet':case 'rebar':
        check(++props<=512&&size(a,2,kind==='rebar'?4:3)&&numeric(a,0,3)&&(a.length<4||uint(r,20)),kind);break;
      case 'basket':case 'bin':
        check(++props<=512&&size(a,2,kind==='bin'?4:5)&&numeric(a,0,3)&&
          (a.length<4||materials.has(r))&&(a.length<5||uint(o,65535)),kind);break;
      case 'platforms':
        check(++props<=512&&size(a,2,5)&&num(x)&&num(y)&&(a.length<3||uint(z,5)&&z>0)&&
          (a.length<4||bool(r))&&(a.length<5||num(o)),kind);break;
      case 'paint':
        check(++paints<=128&&(x==='bulb'?size(a,3)&&uint(y,0xffffff)&&num(z,0,40):
          size(a,2)&&['inside','outside'].includes(x)&&materials.has(y)),kind);break;
      case 'prop':
        check(++props<=512&&size(a,5,7)&&models.has(x)&&numeric(a,1,4)&&flags(o,prop)&&
          (a.length<6||num(a[5]))&&(a.length<7||flags(a[6],{noCol:bool})),kind);
        if(x==='relay_node')relays++;
        break;
      case 'stairs':case 'catwalk':
        check(++props<=512&&size(a,5,kind==='stairs'?5:6)&&numeric(a,0,4)&&flags(o,prop)&&
          (a.length===5||size(a[5],2)&&a[5].every(bool)),kind);break;
      case 'stack':
        check(size(a,3,5)&&num(x)&&num(y)&&size(z,1,5)&&numeric(a,3,5)&&(props+=z.length)<=512,kind);
        for(const v of z)check(size(v,2,3)&&[20,40,'hc'].includes(v[0])&&colors.includes(v[1])&&
          (v.length===2||flags(v[2],{doors:f=>num(f,0,1),flip:bool,reefer:bool,dx:f=>num(f,-16,16)})),'container');
        break;
      case 'label':case 'decal':
        check(++labels<=120&&size(a,6,7)&&positive(y)&&numeric(a,2,5)&&['x+','x-','z+','z-','y+','y-'].includes(a[5])&&
          (kind==='label'?label(x)&&fields(a[6],['font','color','distress'])&&a[6].font==='stencil'&&
            ['white','black','yellow'].includes(a[6].color)&&num(a[6].distress,0,1):decals.has(x)&&(a.length===6||num(a[6]))),kind);break;
      case 'box':case 'slab':
        check(size(a,7,8)&&mat(x)&&numeric(a,1,7)&&extra(a[7]),kind);break;
      case 'collider':
        check(size(a,7,8)&&numeric(a,0,6)&&['metal','wood','concrete'].includes(a[6])&&
          (a.length===7||flags(a[7],{playerOnly:bool,noNav:bool})),kind);break;
      case 'beam':check(size(a,7)&&mat(x)&&axis(y)&&numeric(a,2,6)&&extra(a[6]),kind);break;
      case 'cylinder':check(size(a,7)&&mat(x)&&numeric(a,1,6)&&extra(a[6]),kind);break;
      case 'tube':check(size(a,4)&&mat(x)&&size(y,2,20)&&y.every(v=>vec(v))&&positive(z)&&extra(r),kind);break;
      case 'rod':check(size(a,4,5)&&mat(x)&&vec(y)&&vec(z)&&positive(r)&&extra(o),kind);break;
      case 'lamp':check(++lamps<=12&&size(a,5)&&vec(x)&&vec(y)&&num(z,0,160)&&num(r,0,64)&&num(o,1,3),kind);break;
      case 'fan':check(++props<=512&&size(a,3)&&vec(x)&&dict(y)&&mat(y)&&dict(z)&&mat(z),kind);break;
      case 'mesh':{
        check(size(a,2,3)&&mat(y)&&extra(z)&&fields(x,['position','normal','uv','index']),kind);
        const n=x.position.length/3;
        check(Number.isInteger(n)&&(vertices+=n)<=80000&&n>=3&&vec(x.position,n*3)&&vec(x.normal,n*3)&&vec(x.uv,n*2)&&
          (x.index===null?n%3===0:size(x.index,3,30000)&&x.index.length%3===0&&x.index.every(k=>uint(k,n-1))),'vertices');
        break;
      }
      default:throw Error('Unknown harbor element');
    }
  }
  check(relays===3,'relay objects');
}
export function validateHarbor(data) {
  check(isHarbor(data)&&fields(data,['id','author','names','description','format','kit','version','variants',
    'presentation','world','yard','robots','training','port','apron']),'header');
  check(size(data.variants,2)&&data.variants.every((v,i)=>fields(v,['id','group','names'])&&v.group==='solo'&&
    v.id===['original','practice'][i]&&fields(v.names,['fr','en'])&&label(v.names.fr)&&label(v.names.en)),'variants');
  validatePresentation(data.presentation);
  validateRobots(data.robots);
  validatePractice(data.training);
  validatePort(data.port);
  validateApron(data.apron);
  const w=data.world,d=data.yard;
  check(fields(w,['min','max','bounds','shadow','groundY','seaY','quayX'])&&vec(w.min)&&vec(w.max)&&
    w.min.every((v,i)=>num(w.max[i]-v,1,256))&&vec(w.bounds,4)&&num(w.bounds[1]-w.bounds[0],2,180)&&
    num(w.bounds[3]-w.bounds[2],2,180)&&size(w.shadow,4)&&w.shadow.every((v,i)=>vec(v)&&
    (i%2||v.every((x,j)=>x<w.shadow[i+1][j])))&&num(w.groundY)&&num(w.seaY,-256,w.groundY)&&num(w.quayX),'world');
  check(fields(d,['pieces','skylights','metal','enemySpawns','zones','playerStart','cinematicPath','coverPoints',
    'exit','interior','vantage','relays','audio','visitor','instructions']),'yard');
  check(fields(d.instructions,['intro','all','done'])&&Object.values(d.instructions).every(text=>
    typeof text==='string'&&/^[\p{L}\p{N} _.,'’!?—-]{1,200}$/u.test(text)),'instructions');
  validatePieces(d.pieces);
  check(size(d.skylights,0,32)&&d.skylights.every(v=>fields(v,['x','y','z','w','d'])&&Object.values(v).every(x=>num(x)))&&
    size(d.metal,0,256)&&d.metal.every(v=>vec(v,4)),'surfaces');
  check(size(d.zones,1,16)&&d.zones.every(v=>fields(v,['name','min','max'])&&label(v.name)&&vec(v.min,2)&&vec(v.max,2)),'zones');
  const zone=s=>d.zones.some(r=>r.name===s);
  check(size(d.enemySpawns,1,128)&&d.enemySpawns.every(s=>fields(s,['type','at'])&&
    size(s.at,s.type==='ground'?3:s.type==='air'?4:0)&&zone(s.at.at(-1))&&s.at.slice(0,-1).every(x=>num(x))),'spawns');
  check(vec(d.playerStart)&&vec(d.exit)&&size(d.coverPoints,1,256)&&d.coverPoints.every(x=>vec(x))&&
    size(d.interior,2)&&size(d.vantage,2)&&[...d.interior,...d.vantage].every(x=>vec(x)),'positions');
  check(size(d.cinematicPath,2,36)&&d.cinematicPath.every(c=>fields(c,['pos','look'])&&vec(c.pos)&&vec(c.look)),'cameras');
  check(size(d.relays,3)&&d.relays.every(r=>size(r,4)&&label(r[0])&&label(r[1])&&zone(r[2])&&vec(r[3])),'relays');
  check(fields(d.visitor,['original','practice'])&&Object.values(d.visitor).every(v=>size(v,1,100)&&v.every(x=>uint(x,255))),'visitor');
  check(size(d.audio,0,12)&&d.audio.every(v=>fields(v,['id','position','synth','gain','range',
    ...(v.synth==='waltz'?['eqProfile','breakable']:[])])&&label(v.id)&&vec(v.position)&&num(v.gain,0,1)&&positive(v.range)&&
    (v.synth==='sea'||v.synth==='waltz'&&v.eqProfile==='am_radio'&&bool(v.breakable))),'audio');
  return data;
}
