// The roster renderer consumes the clip and the flattened tick selected by
// the game. In particular, a recovery pose can share a drawing with a stride
// only when the approval catalog explicitly contains that exact alias.
import {isPole as pole} from './operator-pose.js';
export {isPole as pole, elevationBand as band, operatorPivot as anchor} from './operator-pose.js';

export function loadout(pose) {
  // The active atlas carries suppressor and shield-companion variants.
  // Never match an unarmed placeholder while the equipped sheet is loading.
  if(pose.clip==='death')return 'unarmed';
  const prefix=pose.skin+'-';
  if(!pose.atlas?.startsWith(prefix) || pose.heldProp)return null;
  const item=pose.atlas.slice(prefix.length);
  if(item==='unarmed' && pose.item && !pose.clip.startsWith('objective'))return null;
  return item;
}

export function paintingKey(clip,elevation,direction,tick) {
  return [clip,elevation,pole(elevation)?0:direction,tick].join('/');
}

export function paintingURL(record,clip,elevation,direction,tick,detail){
  const id=paintingKey(clip,elevation,direction,tick);
  if(!record?.ready.has(id))return null;
  return '/__d8/'+(detail?'detail':'frames')+'/'+record.skin+'/'+record.item+'/'+id+'.png';
}

// Decodes only populate a keyed cache. They never assign to an actor. On
// every redraw, the actor either gets its exact current key or stays native.
export function paintingCache(decode,capacity=48,concurrency=4) {
  const ready=new Map(),pending=new Set(),failed=new Set(),wanted=new Set();
  let disposed=false;
  function get(url) {
    if(!url || disposed || failed.has(url))return null;
    if(!ready.has(url)){
      if(!pending.has(url))wanted.add(url);
      return null;
    }
    const texture=ready.get(url);
    ready.delete(url);
    ready.set(url,texture);
    return texture;
  }
  async function request(url) {
    pending.add(url);
    try{
      const texture=await decode(url);
      if(disposed){texture.dispose();return;}
      ready.set(url,texture);
      if(ready.size>capacity){
        const oldest=ready.keys().next().value;
        ready.get(oldest).dispose();
        ready.delete(oldest);
      }
    }catch{
      // A revoked, corrupt or missing file can retry on page reload.
      if(!disposed)failed.add(url);
    }finally{pending.delete(url)}
  }
  return {get,
    failed:url=>failed.has(url),
    flush(){
      for(const url of wanted){
        if(pending.size>=concurrency)break;
        request(url);
      }
      // A busy decoder should not build a backlog of obsolete poses.
      wanted.clear();
    },
    dispose(){
      disposed=true;
      for(const texture of ready.values())texture.dispose();
      ready.clear();wanted.clear();failed.clear();
    }
  };
}
