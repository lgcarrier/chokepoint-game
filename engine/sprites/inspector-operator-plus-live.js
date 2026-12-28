// Match rendering only. Let native simulation advance and follow the pilot
// once, then hand camera control back to the spectator.
import {anchor,band,loadout,pole} from './inspector-operator-paintings.js';
import {VintageAssets as plus} from './inspector-operator-plus-assets.js';

const params=new URLSearchParams(location.search),art=params.get('art');
const vertical=art!=='c'&&art!=='d8';
const paired=['cpp','cppp','cpppp'].includes(art);
const target=paired&&params.get('operator')==='gi_7'?'gi_7':'cold_front';
const sheets=paired?new Set(document.querySelector('meta[name="operator-'+art+'"]').content.split(' ')):null;

export async function createVintageActors(G,options) {
  const actorModule=art==='d8'?await import('./inspector-operator-roster.js'):await import('./actors.js?pilot');
  const group=await actorModule.createVintageActors(G,options);
  if(options.localOnly)return group;
  let followed=false,match=options.match;
  const portraits=new Map(),T=G.THREE;

  function restore(){
    for(const [source,portrait] of portraits){
      source.material.visible=true;
      portrait.mesh.visible=false;
    }
  }
  function clear(){
    for(const {mesh} of portraits.values()){
      mesh.removeFromParent();mesh.material.map.dispose();mesh.geometry.dispose();mesh.material.dispose();
    }
    portraits.clear();
  }
  function updatePortrait(actor){
    const pose=group.diagnostics.poses[actor.id];
    if(!pose?.visible||!(pose.skin==='cold_front'||(paired&&pose.skin==='gi_7')))return;
    const item=loadout(pose);
    if(!item||(sheets&&!sheets.has(pose.skin+'-'+item)))return;
    const source=group.root.children.find(n=>n.userData.actorId===actor.id);
    if(!source?.visible)return;
    const pivot=anchor(pose.clip,pose.frame+1);
    const eye=G.camera.position,pos=actor.position;
    const pitch=Math.atan2(eye.y-pos.y-pivot,Math.hypot(eye.x-pos.x,eye.z-pos.z));
    let rec=portraits.get(source);
    const view=band(pitch,rec?.view);
    if(!pole(view)){
      if(rec)rec.view=view;
      return;
    }
    if(!rec){
      const surface=plus.createActorSurface(T);
      const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
        map:surface.texture,alphaTest:.46,toneMapped:false
      }));
      mesh.name=(pose.skin==='gi_7'?'GI-7':'Cold Front')+' vertical · '+actor.id;
      mesh.userData.flashbangActor=true;
      mesh.visible=false;
      G.scene.add(mesh);
      rec={mesh,surface};
      portraits.set(source,rec);
    }
    rec.view=view;
    const key=pose.skin+'-'+item+'.'+view;
    if(rec.key!==key){
      rec.key=key;
      rec.atlas=null;
      plus.loadHeldActor(T,key).then(atlas=>{
        if(rec.key===key){rec.atlas=atlas;rec.row=-1}
      }).catch(e=>console.warn('Keeping level art',e));
    }
    // Keep the current level drawing until the exact vertical sheet arrives.
    if(!rec.atlas)return;
    const {mesh,surface,atlas}=rec;
    if(rec.row!==pose.row){
      plus.applyActorFrame(mesh,atlas,pose.row,0,surface);
      rec.row=pose.row;
    }
    const color=source.geometry.attributes.color;
    mesh.material.color.setRGB(color.getX(0),color.getY(0),color.getZ(0));
    mesh.position.set(pos.x,pos.y+pivot,pos.z);
    mesh.scale.copy(source.scale);
    const delta=source.rotation.y-actor.yaw-(G.actorYawOffset||0);
    mesh.rotation.set(-pitch,source.rotation.y,0,'YXZ');
    mesh.rotateZ(view==='top'?Math.PI-delta:delta);
    mesh.userData.elevation=view;
    mesh.visible=true;
    source.material.visible=false;
  }

  return {...group,
    update(dt,next=match,hidden){
      match=next;
      restore();
      group.update(dt,next,hidden);
      if(!followed&&window.__ready&&G.spectator.neutral&&window.__spectator){
        const actor=match.state.players.find(p=>p.skin===target&&p.alive);
        if(actor){
          followed=true;
          window.__spectator.follow(actor.id);
          window.__spectator.setPose({orbitYaw:-2.4,orbitPitch:.18,distance:3.65});
        }
      }
      if(vertical)for(const actor of match.state.players)updatePortrait(actor);
    },
    reset(next=match){clear();match=next;group.reset(next)},
    dispose(){clear();group.dispose()}
  };
}
