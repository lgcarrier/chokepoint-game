import {Ka,Qa,Ef,e0,av,lv,oi,harborProps,ob,$e,ot,rb,By} from '../../../engine/world.js';
import {robotAtlas} from './robots.js';
import {harborGround} from './harbor-ground.js';
import {harborBackdrop} from './harbor-backdrop.js';
import {isOriginalBlackSquall} from './harbor-format.js';

function polygon(T,data) {
  const g=new T.BufferGeometry();
  for(const key of ['position','normal','uv'])g.setAttribute(key,new T.Float32BufferAttribute(data[key],key==='uv'?2:3));
  if(data.index)g.setIndex(data.index);
  return g;
}
function ventilator(T,position,paint,metal){
  const fan=new T.Group();
  fan.position.fromArray(position);
  fan.userData.noMerge=true;
  for(let i=0;i<5;i++){
    const blade=$e(.012,.42,.2);
    blade.rotateY(.5);
    blade.translate(0,.3,0);
    blade.rotateX(i/5*Math.PI*2);
    const obj=new T.Mesh(blade,paint);
    obj.castShadow=obj.receiveShadow=true;
    fan.add(obj);
  }
  const hub=new T.Mesh(ot(.1,.1,.1,12).rotateZ(Math.PI/2),metal);
  hub.castShadow=true;
  fan.add(hub);
  return fan;
}
function buildYard(G,layout){
  const T=G.THREE,root=new T.Group();
  root.name='level';
  G.scene.add(root);
  G.props=harborProps(G);
  const kit=ob(G),materials=[],relays=[],lights=[],fans=[];
  const surface=ref=>typeof ref==='string'?ref:materials[ref.paint];
  for(const [kind,args,scale] of layout.pieces) {
    const [a,b,c,...more]=args;
    switch(kind){
      case 'basket':Ka(kit,...args);break;
      case 'bin':Qa(kit,...args);break;
      case 'rebar':Ef(kit,...args);break;
      case 'chock':e0(kit,...args);break;
      case 'platforms':av(kit,...args);break;
      case 'cabinet':lv(kit,...args);break;
      case 'paint':
        materials.push(a==='bulb'?G.mats.emissive(b,c):a==='outside'?kit.M(b):kit.MI(b));
        break;
      case 'mesh':kit.add(polygon(T,a),surface(b),c);break;
      case 'fan':{
        const node=ventilator(T,a,surface(b),surface(c));
        kit.dynRoot.add(node);
        fans.push(node);
        break;
      }
      case 'lamp':{
        const lamp=new T.PointLight(new T.Color(...b),c,...more);
        lamp.position.fromArray(a);
        kit.dynRoot.add(lamp);
        lights.push(lamp);
        break;
      }
      case 'prop':{
        const node=kit.place(...args);
        if(scale!==undefined)node.scale.x=scale;
        if(a==='relay_node')relays.push(node);
        break;
      }
      case 'stack':kit.stack(...args);break;
      case 'stairs':kit.stairs(...args);break;
      case 'catwalk':kit.catwalk(...args);break;
      case 'collider':kit.col(...args);break;
      case 'decal':kit.decal(...args);break;
      case 'label':kit.label(...args);break;
      case 'box':kit.box(surface(a),b,c,...more);break;
      case 'slab':kit.slab(surface(a),b,c,...more);break;
      case 'beam':kit.ibeam(surface(a),b,c,...more);break;
      case 'cylinder':kit.cyl(surface(a),b,c,...more);break;
      case 'rod':kit.rod(surface(a),b,c,...more);break;
      case 'tube':kit.tube(surface(a),b,c,...more);break;
      default:throw Error('Unsupported harbor element');
    }
  }
  kit.metalRects.push(...layout.metal);
  const {staticRoot,dynRoot}=kit;
  staticRoot.updateMatrixWorld(true);
  // Preserve articulated attachments and their transforms outside the static batch.
  const moving=[];
  staticRoot.traverse(node=>{
    if (!node.userData.noMerge)return;
    for(let a=node.parent;a&&a!==staticRoot;a=a.parent)if(a.userData.noMerge)return;
    moving.push(node);
  });
  for(const item of moving)dynRoot.attach(item);
  const seen=new Set(),unify=new Map();
  staticRoot.traverse(node=>{if(node.isMesh&&!Array.isArray(node.material))seen.add(node.material);});
  for(const mat of seen){
    if(!mat.isMeshStandardMaterial||mat.vertexColors||mat.transparent||!mat.name||
        !G.mats.names?.includes(mat.name))continue;
    const opts=mat.userData.interior?{interior:true}:{};
    if(G.mats.get(mat.name,opts)!==mat)continue;
    const painted=G.mats.get(mat.name,{...opts,vertexColors:true});
    if(painted!==mat&&seen.has(painted))unify.set(mat,painted);
  }
  staticRoot.traverse(node=>{
    if(!node.isMesh||Array.isArray(node.material))return;
    if(unify.has(node.material))node.material=unify.get(node.material);
    node.castShadow=!node.material.transparent&&!node.material.isMeshBasicMaterial;
    node.receiveShadow=!node.material.isMeshBasicMaterial;
  });
  const atlas=rb(staticRoot),batch=By(staticRoot);
  batch.name='level-merged';
  root.add(batch,dynRoot);
  for(const node of relays){node.clear();dynRoot.add(node);}
  let tris=0,meshes=batch.children.length;
  batch.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index||o.geometry.attributes.position).count/3;});
  dynRoot.traverse(o=>{if(o.isMesh)meshes++;});
  const stats={labelsAtlased:atlas.count,containers:kit.placed.filter(p=>p.name.startsWith('container')).length,
    props:kit.placed.length,tris:Math.round(tris),meshes};
  const vec=p=>new T.Vector3(...p);
  const enemySpawns=layout.enemySpawns.map(({type,at})=>({type,zone:at.at(-1),
    pos:type==='ground'?vec([at[0],0,at[1]]):vec(at)}));
  const coverPoints=layout.coverPoints.map(vec);
  function align(p){
    const nav=G.physics.nav;
    if(!nav?.isWalkable||p.y>.2||nav.isWalkable(p.x,p.z))return;
    for(const distance of [.5,1,1.5,2])for(let k=0;k<8;k++){
      const x=p.x+Math.cos(k*.7854)*distance,z=p.z+Math.sin(k*.7854)*distance;
      if(nav.isWalkable(x,z)){p.x=x;p.z=z;return;}
    }
  }
  coverPoints.forEach(align);
  for(const e of enemySpawns)if(e.type==='ground')align(e.pos);
  return {
    root,stats,placed:kit.placed,enemySpawns,coverPoints,instructions:layout.instructions,
    playerStart:{pos:vec(layout.playerStart),yaw:-Math.PI/2},
    objectives:layout.relays.map(([id,label,zone,pos],i)=>({id,label,zone,pos:vec(pos),object:relays[i]})),
    extraction:{pos:vec(layout.exit),radius:2.5},zones:layout.zones,
    interiorBoxes:[{min:vec(layout.interior[0]),max:vec(layout.interior[1])}],
    cinematicPath:layout.cinematicPath,skylights:layout.skylights,shedLights:lights,
    vantage:{stairsFoot:vec(layout.vantage[0]),roof:vec(layout.vantage[1])},
    packageAudio:{emitters:layout.audio},
    groundSurfaceAt(x,z){return kit.isMetal(x,z)?'metal':'concrete';},
    update(dt){
      for(const fan of fans)fan.rotation.x+=dt*1.7;
      atlas.update(dt);
      for(const animate of kit.updaters)animate(dt);
    }
  };
}
// Old harbor packages contain printed signs as data. Repaint that edition
// without editing the installed archive, its replay hash or mission script.
function harborPrints(data) {
  const {port, yard, apron} = data;
  if (!isOriginalBlackSquall(data)) return data;
  const signs = new Map([['BERTH 4 WORKSHOP', 'TERMINAL 07 WORKSHOP'], ['BOAT STN 4', 'LAUNCH 07']]);
  return {
    port: {...port, shipName:'FRIMAS', craneId:'QUAI 67'},
    yard: {...yard, pieces:yard.pieces.map(piece => {
      const [kind, args] = piece;
      if (kind !== 'label' || !signs.has(args[0])) return piece;
      return [kind, [signs.get(args[0]), ...args.slice(1)]];
    })},
    apron: {...apron, marks:apron.marks.map(mark =>
      mark[0] === 'label' && mark[1] === 'BERTH 4'
        ? ['label', 'TERMINAL 07', mark[2], mark[3], mark[4]*.68, ...mark.slice(5)] : mark)},
  };
}
export function createHarbor(data,variant){
  const {port, yard, apron} = harborPrints(data);
  return {
    boxPhysics:true,
    configure(){
      const {groundY,seaY,quayX}=data.world;
      Object.assign(oi,{groundY,seaY,quayX});
    },
    level(G){
      const level=buildYard(G,yard);
      level.harbor=true;
      level.solo=variant==='original';
      level.visitorSalt=data.yard.visitor[variant];
      if(level.solo)level.robots=robotAtlas(data.robots);
      else level.training=data.training;
      return level;
    },
    backdrop:G=>harborBackdrop(G,port),
    ground:G=>harborGround(G,apron),
    installRounds(){}
  };
}
