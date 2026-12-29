import {wayfinding} from './wayfinding.js';
import {fixtures,glassStreet} from './fixtures.js';
import {kowloonKit,kowloonFrame} from '../kowloon/kowloon-art.js';
import {kowloonIrradiance} from '../kowloon/kowloon-environment.js';
import {dressStreets} from './streets.js';
import {dressVenues} from './venues.js';
import {venueFloors} from './venue-surfaces.js';
import {dressTransit} from './transit.js';
import {festivalPrint} from './festival.js';

function structure(ctx){
  const {draw,high,layout,kit:k,wallBands}=ctx;
  const {polygon,box,beam}=draw;
  const base=k.stone.clone();base.name='yokocho-baseboard';base.color.setHex(0x343d55);
  function trim(id,a,b,d){
    const {slab,len}=kowloonFrame(a,b,draw);
    slab(base,-.004,len+.004,0,.35,-d-.029,d+.029);
    wallBands.push({id,a,b});
  }
  for(const w of layout.walls){
    const {a,b,height:h,kind,id}=w,d=w.depth*.5;
    const {slab,len,q}=kowloonFrame(a,b,draw);
    trim(id,a,b,d);
    if(w.rail){
      for(const y of [.44,h-.2,h])slab(k.iron,0,len,y,y+.04,-.045,.045);
      for(let i=0;i<=w.rail.n;i++){
        const u=len*i/w.rail.n;
        beam(k.iron,q(u,.35),q(u,h+.04),i%10?.028:.073);
      }
      slab(k.chrome,0,len,h+.04,h+.056,-.06,.06);
      continue;
    }
    const sub=kind==='station',utility=kind==='service';
    const mat=sub?k.tile:kind==='arcade'?k.steel:kind==='karaoke'?k.wood:k.concrete;
    const cut=Math.min(h,kind==='shop'?4.15:2.05);
    slab(mat,0,len,.35,cut,-d,d);
    if(cut<h)kowloonFrame(a,b,high).slab(mat,0,len,cut,h,-d,d);
    if(sub||utility){
      slab(sub?k.glaze:k.iron,0,len,.35,.79,-d-.011,d+.011);
      slab(k.chrome,0,len,.79,.83,-d-.016,d+.016);
      for(const y of [2.13,2.3])slab(sub?k.glaze:k.yellow,0,len,y,y+(y>2.2?.044:.13),-d-.016,d+.016);
    }
    if(a[1]!==b[1]&&w.inward){
      const side=Math.sign(w.inward[0]*(b[2]-a[2])-w.inward[2]*(b[0]-a[0]));
      beam(k.chrome,q(.09,1,side*(d+.11)),q(len-.09,1,side*(d+.11)),.066);
      for(let u=.24;u<len;u+=1.34)beam(k.iron,q(u,.87,side*d),q(u,.99,side*(d+.11)),.048);
    }
  }
  // Additional wall contacts along mezzanine walls and both stair strings.
  for(const [id,a,b,d] of [
    ['gallery-back',[8,4,16],[32,4,16],.2],['gallery-west',[8,4,16],[8,4,22],.2],
    ['gallery-east',[32,4,16],[32,4,29],.2],['gallery-return',[32,4,32.5],[32,4,33],.2],
    ['inside-string',[8,4,22],[8,.5,32],.2],['fire-string',[32,.5,22],[32,4,29],.2],
    ['stair-bottom',[12,.5,22],[12,.5,32],.06]])trim(id,a,b,d);
  polygon(k.steel,[[36.068,.5,22],[36.068,.5,29],[36.068,4,29]],[1,0,0]);
  polygon(k.steel,[[12.05,.5,22],[12.05,4,22],[12.05,.5,32]],[1,0,0]);
  for(const gate of layout.gates)high.box(k.iron,gate.min,gate.max);
  const {carpet,lino}=venueFloors(ctx);
  for(const f of layout.floors){
    const {x0,x1,z0,z1,ya,yb,id,surface}=f;
    const mat=surface==='wet_asphalt'?k.road:surface==='metal_fire_stairs'?k.deck:
      surface==='arcade_linoleum'?lino:surface==='karaoke_carpet_tile'?carpet:
      surface==='concrete_basement_reverb'?k.concrete:k.floor;
    if(ya===yb){
      const stacked=['bridge','landing','apron'].includes(id);
      (stacked?high:draw).polygon(mat,f.top,[0,1,0]);
      if(id==='gallery'||id==='balcony')box(k.iron,[x0,3.68,z0],[x1,3.991,z1]);
      continue;
    }
    const n=Math.ceil(Math.abs(yb-ya)/.162),rise=(yb-ya)/n;
    // Keep the station nosings inside the tiled stair strings.
    const inset=surface==='subway_tile_reverb'?.26:0;
    for(let i=0;i<n;i++){
      const y=ya+rise*i+Math.max(rise,0),start=i/n,end=(i+1)/n,edge=rise>0?start:end;
      const pt=(u,v,t,d=inset)=>f.axis==='x'?[x0+(x1-x0)*u,y+v,t?z1-d:z0+d]:[t?x1-d:x0+d,y+v,z0+(z1-z0)*u];
      box(mat,pt(start,-Math.abs(rise)-.04,0,0),pt(end,0,1,0));
      box(k.yellow,pt(edge-.0029,-.022,0),pt(edge+.0029,.005,1));
      box(k.iron,pt(edge-.003,-.067,0),pt(edge+.003,-.022,1));
    }
  }
  for(const {base,top,id} of layout.roofs){
    high.polygon(k.concrete,base,[0,-1,0],id==='karaoke'||id==='arcade'?.28:.84);
    high.polygon(k.paving,top,[0,1,0]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      high.polygon(k.stone,[base[i],base[j],top[j],top[i]],[base[i][2]-base[j][2],0,base[j][0]-base[i][0]]);
    }
  }
}

export function buildDistrict(G,layout,root,climate){
  const ctx=kowloonKit(G,layout,{climate,streetAt:(x,z)=>z>40||x>36&&x<66,
    streetMask:`bool road=p.x>22.&&p.x<78.&&p.y>84.&&p.y<96.;
      bool west=p.x>12.&&p.x<26.&&p.y>42.&&p.y<84.;
      bool north=p.x>38.&&p.x<56.&&p.y>6.&&p.y<22.;
      bool bridge=p.x>40.&&p.x<55.&&p.y>32.&&p.y<50.&&(p.x<45.||p.y>46.);
      if(facing<.01||!(west||road||north||bridge))discard;`});
  const {draw,high,kit:k,T,lamps,wallBands,halos,inventory}=ctx;
  ctx.climate=climate;
  ctx.press=festivalPrint(T);
  structure(ctx);
  dressVenues(ctx);
  for(const lamp of lamps)lamp[4]*=.47;
  dressStreets(ctx);
  glassStreet(ctx);
  fixtures(ctx);
  wayfinding(ctx);
  dressTransit(ctx);
  const lids=new T.Group();lids.name='yokocho-upper-storeys';
  const lower=draw.build(root),upper=high.build(lids);
  root.add(lids);
  const mirror=ctx.sign.reflections(root,k.road.normalMap);
  root.traverse(o=>{
    const m=o.material;
    if(m?.transparent||m?.isMeshBasicMaterial||m?.emissiveMap||[k.amber,k.white,k.pink,k.cyan].includes(m))o.castShadow=false;
  });
  kowloonIrradiance(T,root,lamps,k,halos,climate);
  return {asphalt:k.road,draws:lower.draws+upper.draws+1+Number(mirror>0),triangles:lower.triangles+upper.triangles+2*halos.length+mirror,
    trim:{height:.35,walls:layout.walls.length,bands:wallBands.length,missing:layout.walls.filter(w=>!wallBands.some(b=>b.id===w.id)).map(w=>w.id)},
    lampSites:lamps.map(([x,y,z,color,power=1])=>({x,y,z,color,power:power*.62})),beaconSites:[],inventory,
    cutaway(active){lids.visible=!active;}};
}
