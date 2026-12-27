import { CP_WEAPON_DATA } from '../../../engine/combat/arsenal.js';
import { crouchedSight } from '../../../engine/simulation/hit-volumes.js';

// The steel plates and course cutouts share their silhouette with the hit test.
// Each pair is a height above the hinge base and a half width in metres.
const provingOutline=[[.58,.23],[.68,.33],[1.35,.33],[1.47,.22],[1.47,.14],[1.73,.14],[1.8,.075]];

function provingRaycast(targets,origin,dir,distance=300){
  let result=null;
  for(const target of targets){
    if(!target.alive)continue;
    const n=target.normal, dot=n.dot(dir);
    if(Math.abs(dot)<1e-6)continue;
    const t=((target.pos.x-origin.x)*n.x+(target.pos.z-origin.z)*n.z)/dot;
    if(t<.001 || t>distance)continue;
    const h=origin.y+dir.y*t-target.pos.y;
    const offset=Math.abs((origin.x+dir.x*t-target.pos.x)*n.z-(origin.z+dir.z*t-target.pos.z)*n.x);
    for(let i=1;i<provingOutline.length;i++){
      const [low,w]=provingOutline[i-1], [high,end]=provingOutline[i];
      if(h<low || h>high || low===high || offset>w+(end-w)*(h-low)/(high-low))continue;
      distance=t;
      result={enemy:target,dist:t,point:origin.clone().addScaledVector(dir,t),
        part:h>=1.47?'weak':'body',normal:dot<0?n.clone():n.clone().negate()};
      break;
    }
  }
  return result;
}

function provingPlateMaterial(T,kind){
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=1024;
  const c=sheet.getContext('2d'), safe=kind==='safe', bot=kind==='sentry';
  const ink={steel:'#994b26',moving:'#127784',panel:'#4c5351',hostile:'#bd472c',safe:'#117a76',sentry:'#cc4228'}[kind];
  c.fillStyle=bot?'#26343e':safe?'#e4fcf5':'#ffebc5';
  c.fillRect(0,0,512,1024);
  c.save();
  c.translate(256,0);c.scale(1,1.08);
  c.fillStyle=ink;
  c.beginPath();
  c.roundRect(-232,281,464,648,62);c.fill();
  c.beginPath();c.roundRect(-84,12,168,210,40);c.fill();
  c.fillStyle='#fff6d9';c.strokeStyle=c.fillStyle;c.lineWidth=8;
  if(safe){
    c.lineWidth=54;
    c.beginPath();c.moveTo(-153,393);c.lineTo(153,692);c.moveTo(153,393);c.lineTo(-153,692);c.stroke();
  }else{
    for(const radius of [38,94,149,195]){
      c.beginPath();c.arc(0,527,radius,0,2*Math.PI);c.stroke();
      if(radius===38)c.fill();
    }
    c.fillRect(-28,88,56,46);
  }
  c.font='bold 57px monospace';c.textAlign='center';
  c.fillText({steel:'PG / 01',moving:'←  →',panel:'PG / 02',hostile:'▲  CQB',safe:'✕  STOP',sentry:'AUTO'}[kind],0,868);
  c.restore();
  for(const x of [53,459])for(const y of [374,902]){
    c.fillStyle='#342e24';c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fill();
    c.fillStyle='#bab8b1';c.beginPath();c.arc(x-1,y-2,7,0,Math.PI*2);c.fill();
  }
  let seed=19;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<14000;i++){
    c.fillStyle=i%2?'#452e1b31':'#ffffff3a';
    c.fillRect(noise()*sheet.width,noise()*sheet.height,noise()*2.5,noise()*4);
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'PG '+kind,map,roughness:.64,metalness:.09,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:bot?.56:.23});
}

function provingPlates(T,root,targets){
  const vertices=provingOutline.map(([h,w])=>new T.Vector2(w,h));
  for(const [h,w] of [...provingOutline].reverse())vertices.push(new T.Vector2(-w,h));
  const plate=new T.ExtrudeGeometry(new T.Shape(vertices),{
    depth:.03,bevelEnabled:true,bevelSize:.006,bevelThickness:.005,bevelSegments:1
  });
  plate.translate(0,0,-.015);
  const {position,uv}=plate.attributes;
  for(let i=0;i<position.count;i++){
    const side=Math.sign(position.getZ(i));
    uv.setXY(i,.5+side*position.getX(i)/.68,(position.getY(i)-.57)/1.24);
  }
  const batches=new Map();
  function batch(geometry,material,count){
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.name=material.name;mesh.frustumCulled=false;
    root.add(mesh);
    return mesh;
  }
  for(const kind of new Set(targets.map(t=>t.kind))){
    const group=targets.filter(t=>t.kind===kind);
    group.forEach((t,i)=>t.index=i);
    batches.set(kind,batch(plate,provingPlateMaterial(T,kind),group.length));
  }
  const parts=[
    [0,.055,0,.72,.11,.46,0x26323c],[0,.126,0,.58,.045,.34,0x53606a],
    [-.24,.17,0,.05,.06,.35,0xd3952d],[.24,.17,0,.05,.06,.35,0xd3952d],
    [0,.35,0,.086,.45,.083,0x485458],[0,.57,0,.32,.073,.11,0x3b454b]
  ];
  const frames=batch(new T.BoxGeometry(),new T.MeshStandardMaterial({
    name:'PG hinged plate mounts',metalness:.47,roughness:.52
  }),parts.length*targets.length);
  const base=new T.Matrix4(),part=new T.Matrix4(),pivot=new T.Matrix4(),hidden=new T.Matrix4().makeTranslation(0,-500,0);
  const mounts=parts.map(([x,y,z,w,h,d])=>new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  targets.forEach((target,i)=>parts.forEach((part,j)=>frames.setColorAt(i*parts.length+j,new T.Color(part[6]))));
  return function draw(){
    targets.forEach((target,i)=>{
      const {yaw,pos,index,kind}=target;
      const off=kind==='sentry'&&!target.alive;
      base.makeRotationY(yaw).setPosition(pos);
      for(let j=0;j<parts.length;j++){
        frames.setMatrixAt(i*parts.length+j,off?hidden:part.multiplyMatrices(base,mounts[j]));
      }
      // Fold on the stand's crossbar. Keep the feet in contact with the floor.
      const angle=target.fold*Math.PI*.5;
      pivot.makeRotationX(angle).setPosition(0,.57*(1-Math.cos(angle)),-.57*Math.sin(angle));
      batches.get(kind).setMatrixAt(index,off?hidden:part.multiplyMatrices(base,pivot));
    });
    for(const mesh of batches.values())mesh.instanceMatrix.needsUpdate=true;
    frames.instanceMatrix.needsUpdate=true;
  };
}

function installProvingDrills(G){
  const T=G.THREE,{layout}=G.level, player=G.player, equipment=G.cpEquipment;
  const root=new T.Group();
  root.name='Proving Grounds · training systems';
  G.scene.add(root);
  const vec=p=>new T.Vector3(...p);
  const at=(point,radius=2.45)=>Math.abs(player.pos.y-point[1])<1.2 &&
    Math.hypot(player.pos.x-point[0],player.pos.z-point[2])<radius;
  const area=()=>layout.zones.find(zone=>player.pos.x>=zone.min[0]&&player.pos.x<=zone.max[0]&&
    player.pos.z>=zone.min[1]&&player.pos.z<=zone.max[1])?.id || 'hub';
  const entry=[42,0,60],exit=[29,3.6,66];
  const plates=layout.targets.concat((layout.retake||[]).map((s,i)=>({...s,id:'retake-'+i,kind:'sentry'})));
  const targets=plates.map(({position,id,kind,yaw=0,move},i)=>{
    const moving=kind==='moving', course=kind==='hostile'||kind==='safe', bot=kind==='sentry';
    // Offset the three carriage stops within their lane so nearer plates
    // leave a sightline to the two farther stations from the floor.
    const home=vec(position);
    if(kind==='steel')home.z+=({58:-.74,73:.78,98:0}[home.x]||0);
    return {pos:home.clone(),home,normal:new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),
      id,kind,yaw,course,bot,passive:!bot,hp:100,alive:!bot,fold:0,
      axis:moving?vec(move?.axis||[1,0,0]).normalize():null,amplitude:move?.amplitude??2,
      speed:move?.speed??1.18,phase:move?.phase??i,
      practiceSurface:course?'wood':'metal',
      damage(amount,point,dir,part){return strike(this,amount,point,part);}};
  });
  const drawTargets=provingPlates(T,root,targets);
  const hostRaycast=G.enemies.raycast;
  const trace=(origin,dir,maxDist)=>provingRaycast(targets,origin,dir,maxDist);
  G.enemies.raycast=trace;
  const options={ammo:true,utility:true,arc:false,bots:false};
  const courseCount=targets.filter(t=>t.kind==='hostile').length;
  const utility={frag_grenade:1,smoke_grenade:1,stun_grenade:2};
  const seals=new Set(), surfaces=new Set();
  let course,range,clock=0,previousX=70,notice=null,noticeUntil=0,nextPaint=0;
  let contact=null,rangeContact=false,bomb=null,beeps=0,attempts=0,defuses=0,detonations=0,disposed=false;
  const announce=(en,fr,seconds=2)=>{notice=[en,fr];noticeUntil=clock+seconds;nextPaint=0;};
  const onCourseStart=()=>at(entry,2.5);
  const onCourseExit=()=>at(exit,2.1);
  const isRack=()=>layout.racks?.some(s=>at(s.position,2.8));
  const isRefill=()=>layout.refill?.some(s=>at(s.position,2.6));
  const fr=()=>document.documentElement.lang.startsWith('fr');
  const local=(en,frText)=>fr()?frText:en;

  function rearm(t,active=true){
    t.alive=active;t.hp=100;t.downUntil=0;t.fold=0;t.cpBlindRemaining=0;
    t.nextPulse=clock+2;t.exposedAt=null;
  }
  function resetCourse(run=false){
    course={running:run,completed:false,ascent:false,seconds:0,hits:0,shots:0,accurate:0,penalties:0,total:courseCount};
    for(const t of targets)if(t.course)rearm(t);
    contact=null;
  }
  function resetRange(){
    range={hits:0,shots:0,lastTarget:null};
    for(const t of targets)if(!t.course&&!t.bot)rearm(t);
    rangeContact=false;
  }
  function reset(){
    clock=nextPaint=nextArc=radius=0;notice=surface=null;noticeUntil=0;previousX=player.pos.x;
    arc.visible=points.visible=false;
    attempts=defuses=detonations=beeps=0;bomb=null;
    resetCourse();resetRange();seals.clear();surfaces.clear();
    for(const t of targets)if(t.bot)rearm(t,false);
    // The practice host owns a fresh empty list on each deployment. Populate
    // it so blast, flash and melee use the same actor set as the shot trace.
    for(const t of targets)if(!G.enemies.list.includes(t))G.enemies.list.push(t);
    drawTargets();
  }
  function stepCourse(dt){
    if(previousX>=43 && player.pos.x<43 && onCourseStart())resetCourse(true);
    // The return stair also opens beside the start. Require the intended
    // westbound passage up the opposite stair before accepting the finish.
    if(course.running&&previousX>11.2&&player.pos.x<=11.2&&at([10,3.6,43],2.5)){
      course.ascent=true;
      announce('Upper floor · Find the finish','Étage · Trouvez l’arrivée');
    }
    previousX=player.pos.x;
    if(!course.running)return;
    course.seconds+=dt;
    if(course.ascent&&onCourseExit()){
      course.running=false;course.completed=true;
      G.events.emit('practice:drillComplete');
      announce('Course complete','Parcours terminé',3);
    }else if(area()!=='west'&&!onCourseStart())resetCourse();
  }
  function strike(target,amount,point,part){
    if(!target.alive||amount<=0)return false;
    target.hp=Math.max(0,target.hp-amount);
    const killed=!target.bot||target.hp===0;
    if(killed){
      target.alive=false;
      target.downUntil=target.course||target.bot?Infinity:clock+1.65;
    }
    if(target.course&&course.running){
      if(target.kind==='safe'){course.penalties++;announce('Protected target · +5 s','Cible protégée · +5 s');}
      else {course.hits++;contact=target.id;}
    }else if(!target.course&&!target.bot){
      rangeContact=true;
      range.lastTarget=target.id;
      const d=player.eye.distanceTo(point).toFixed(1);
      announce('Hit · '+d+' m','Touché · '+d+' m',.85);
    }
    G.events.emit('practice:target',{id:target.id,position:point.clone(),part,amount});
    nextPaint=0;
    return killed;
  }
  function topUp(id){
    const profile=id&&CP_WEAPON_DATA.guns[id];
    if(!profile)return;
    G.inventory.setReserveFor(id,profile.reserveMax);
    G.inventory.reloadAmmoFor(id);
    G.inventory.setReserveFor(id,profile.reserveMax);
  }
  // Native fire events come once per trigger after all pellet traces.
  function shot(){
    if(area()==='north'||rangeContact){
      range.shots++;
      if(rangeContact)range.hits++;
    }
    if(course.running){course.shots++;if(contact)course.accurate++;}
    contact=null;rangeContact=false;nextPaint=0;
  }
  function replenishReserve(){
    const weapon=G.weapon;
    if(!options.ammo||!(weapon.reserve<weapon.reserveMax))return;
    // The shield uses a holstered pistol whose rounds live in the inventory.
    if(equipment?.active==='ballistic_shield'){
      const id=equipment.ballisticShieldCompanion;
      const profile=CP_WEAPON_DATA.guns[id];
      if(profile)G.inventory.setReserveFor(id,profile.reserveMax);
    }else if(!equipment?.active){
      weapon.reserve=weapon.reserveMax;
    }
  }
  function restock(all){
    equipment?.setRoundCounts(utility);
    if(all){
      for(const id of G.inventory?.state().owned||[])topUp(id);
      player.armor=100;player.helmet=true;
    }
    G.audio?.emitGameplaySound?.({type:'pickup',local:true,source:player});
    announce(all?'Arsenal replenished':'Utility replenished',all?'Arsenal réapprovisionné':'Grenades réapprovisionnées');
  }
  function smoke(e){
    if(e.type==='frag_grenade'){contact=null;rangeContact=false;}
    if(e.type!=='smoke_grenade')return;
    for(const {id,position} of layout.smokePads||[]){
      if(e.position.distanceTo(vec(position))>2)continue;
      const before=seals.size;
      seals.add(id);
      if(seals.size>before&&seals.size===layout.smokePads.length)G.events.emit('practice:drillComplete');
      announce(id==='alley'?'Alley sealed':'Bridge sealed',id==='alley'?'Ruelle bloquée':'Passerelle bloquée');
    }
  }
  function beginPit(e){
    bomb=e.position.clone();beeps=attempts=0;
    for(const t of targets)if(t.bot)rearm(t,options.bots);
  }
  function finishPit(success){
    bomb=null;
    if(success)defuses++;else detonations++;
    for(const t of targets)if(t.bot)rearm(t,false);
    announce(success?'Defused':'Time expired',success?'Désamorçage réussi':'Temps écoulé');
  }
  // Optional stationary practice bots on the two balconies. They turn to
  // track the player and lose contact behind cover, smoke or a flash.
  const sensor=new T.Vector3(),aim=new T.Vector3();
  function sentry(t){
    sensor.copy(t.pos);sensor.y+=1.63;
    aim.copy(player.pos).sub(sensor);
    aim.y+=player.crouching ? crouchedSight.chest : 1.06;
    t.yaw=Math.atan2(aim.x,aim.z);
    t.normal.set(Math.sin(t.yaw),0,Math.cos(t.yaw));
    if(!player.alive||t.cpBlindRemaining>0||!G.physics.lineOfSight(sensor,player.eye)||
       equipment?.occludes(sensor,player.eye)){
      t.exposedAt=null;return;
    }
    if(t.exposedAt===null){
      t.exposedAt=clock;
      G.events.emit('enemy:telegraph',{pos:sensor.clone(),enemy:t});
    }
    if(clock-t.exposedAt<.9||clock<t.nextPulse)return;
    t.nextPulse=clock+1.8;
    G.combat.enemyShot(sensor,aim.normalize(),{damage:11,range:50});
    G.events.emit('enemy:fire',{enemy:t,pos:sensor.clone(),weapon:'kestrel_m4'});
    G.fx?.sparks?.(sensor,t.normal,4);
  }
  function animate(dt){
    for(const target of targets){
      if(target.bot){if(target.alive)sentry(target);continue;}
      if(target.axis)target.pos.copy(target.home).addScaledVector(target.axis,
        target.amplitude*Math.sin(target.phase+clock*target.speed));
      if(!target.alive&&clock>=target.downUntil){
        target.fold=Math.max(0,target.fold-6*dt);
        if(target.fold===0)rearm(target);
      }else if(!target.alive)target.fold=Math.min(1,target.fold+6*dt);
    }
    drawTargets();
  }
  const guide=new T.BufferGeometry(), path=new T.BufferAttribute(new Float32Array(91*3),3);
  guide.setAttribute('position',path);
  const arc=new T.Line(guide,new T.LineBasicMaterial({color:0x6bfbea,depthWrite:false,toneMapped:false}));
  // Screen-space dots stay unobtrusive even at the first sample near the eye.
  const points=new T.Points(guide,new T.PointsMaterial({color:0xffcb68,size:3,sizeAttenuation:false,
    depthWrite:false,toneMapped:false}));
  arc.frustumCulled=points.frustumCulled=arc.visible=points.visible=false;
  root.add(arc,points);
  let nextArc=0;
  function updateGuide(){
    if(clock<nextArc&&options.arc)return;
    const count=options.arc ? equipment?.previewTrajectory(path.array)||0 : 0;
    arc.visible=points.visible=count>0;
    if(count){
      nextArc=clock+1/30;
      path.needsUpdate=true;
      guide.setDrawRange(0,count);
    }
  }

  const surfaceNames={concrete:['Concrete','Béton'],grate:['Grate','Caillebotis'],metal:['Steel','Acier'],
    wood:['Wood','Bois'],water:['Water','Eau'],gravel:['Gravel','Gravier'],ladder:['Ladder','Échelle'],
    brick:['Brick','Brique'],plate:['Plate','Cible'],glass:['Glass','Verre'],sand:['Sand','Sable']};
  const rangeByArea={hub:19,west:22,north:25,east:18,pit:27,canyon:19};
  function stepRange(surface,walking=false){
    if(walking)return surface==='water'?5:0;
    const here=area();
    return here==='canyon'?({wood:25,metal:28,grate:28,water:28}[surface]||19):rangeByArea[here];
  }
  let surface=null,radius=0;
  function updateSurface(){
    const p=player.pos;
    surface=G.level.onLadder?'ladder':player.onGround?
      (G.audio?.audioMaterialAt?.(p)||G.level.groundSurfaceAt(p.x,p.z)):null;
    const walking=player.walking||player.crouching||player.ducking;
    const moving=G.level.onLadder?Math.abs(player.vel.y)>.6:Math.hypot(player.vel.x,player.vel.z)>(walking?.6:3.4);
    radius=surface&&moving?stepRange(surface,walking):0;
    if(surface&&p.x>=18&&p.x<54&&p.z>=103&&p.z<=108&&Math.abs(p.y+4)<.18)surfaces.add(surface);
  }

  const panel=document.createElement('section');
  panel.className='pg-drill';
  panel.innerHTML=`
    <div class="pg-head"><strong></strong><span></span></div>
    <div class="pg-metrics"></div>
    <div class="pg-ring" hidden><i></i></div>
    <div class="pg-hint"></div>
    <div class="pg-actions"></div>`;
  const [heading,metrics,ring,hint,actions]=panel.children;
  const host=document.getElementById('app')||document.body;
  host.dataset.provingGrounds='true';
  host.append(panel);
  const labels={ammo:['Y','Reserve','Réserve'],utility:['M','Utility','Grenades'],
    arc:['H','Arc','Arc'],bots:['O','Sentries','Sentinelles'],reset:['U','Reset','Reprise']};
  const bank=G.audio?.weaponBank, impacts=G.audio?.impactBank;
  const pilotWeapon=()=>equipment?.active==='ballistic_shield'?equipment.ballisticShieldCompanion:
    equipment?.active?null:G.inventory.active;
  const listen=document.createElement('div');
  if(bank){
    listen.className='pg-actions pg-listen';
    panel.append(listen);
    labels.nextGun=['X','Next weapon · Shift + X for previous','Arme suivante · Maj + X pour revenir'];
    labels.compare=['Z','Original sounds · Shift + Z for Phase 2','Sons d’origine · Maj + Z pour la phase 2'];
    if(impacts)labels.impacts=[',','Toggle ricochets over Phase 3 impacts','Activer ou couper les ricochets sur les impacts de la phase 3'];
  }
  const buttons={};
  for(const [action,[key]] of Object.entries(labels)){
    const button=buttons[action]=document.createElement('button');
    button.type='button';button.innerHTML='<kbd>'+key+'</kbd><span></span>';
    button.addEventListener('mousedown',e=>e.stopPropagation());
    button.addEventListener('click',e=>{
      activate(action,e.shiftKey);document.getElementById('view')?.focus({preventScroll:true});
    });
    if(action==='impacts'){
      const row=document.createElement('div');
      row.className='pg-actions pg-impacts';
      row.append(button,document.createElement('span'));
      panel.append(row);
    }else (action==='nextGun'||action==='compare'?listen:actions).append(button);
  }
  const zones={north:['Ballistics','Stand de tir'],west:['CQB course','Parcours CQB'],
    east:['Utility village','Village'],pit:['Retake pit','Fosse'],hub:['Armory','Armurerie'],
    canyon:['Acoustic canyon','Canyon acoustique']};
  const zoneIndex=['hub','north','west','east','pit','canyon'];
  const put=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const accuracy=(hits,shots)=>shots?Math.round(100*hits/shots)+'%':'—';
  const report=()=>({...course,score:course.seconds+course.penalties*5,accuracy:accuracy(course.accurate,course.shots)});
  const tickRange=globalThis.CPAudioSFX?.profile({type:'c4_tick'}).range??24;
  function paint(){
    panel.hidden=disposed||G.game.state!=='playing'||!player.alive||!!equipment?.menuOpen;
    if(panel.hidden)return;
    const here=area(),watch=report();
    put(heading.firstElementChild,local(...zones[here]));
    put(heading.lastElementChild,'PG  /  0'+zoneIndex.indexOf(here));
    ring.hidden=here!=='canyon';
    buttons.bots.hidden=here!=='pit';
    buttons.reset.hidden=here==='hub'||here==='pit';
    for(const [action,[key,en,frText]] of Object.entries(labels)){
      const button=buttons[action],toggle=action in options;
      if(toggle)button.setAttribute('aria-pressed',String(options[action]));
      if(action==='nextGun'||action==='compare'||action==='impacts'){
        button.title=local(en,frText);
        continue;
      }
      put(button.lastElementChild,local(en,frText)+(action==='ammo'||action==='utility'?options[action]?' ∞':'':''));
    }
    if(bank){
      const id=pilotWeapon(),index=bank.ids.indexOf(id);
      const ready=bank.state==='ready',testing=ready&&bank.enabled;
      const name=index>=0?(index+1)+'/'+bank.ids.length+' '+CP_WEAPON_DATA.guns[id].name:
        local('Try 24 weapons','Essayer 24 armes');
      put(buttons.nextGun.lastElementChild,name);
      const mode=bank.state==='loading'?local('Loading','Chargement'):
        bank.fallback(id)?local('Fallback','Secours'):
        testing?'Phase '+bank.mode:local('Original','Origine');
      put(buttons.compare.lastElementChild,local('Guns · ','Armes · ')+mode);
      buttons.compare.disabled=!ready||!id;
      buttons.compare.setAttribute('aria-pressed',String(testing));
      if(impacts){
        const button=buttons.impacts, active=bank.mode===3 && impacts.enabled;
        button.disabled=impacts.state!=='ready'||bank.mode!==3;
        button.setAttribute('aria-pressed',String(active));
        const label=impacts.state==='loading'?local('Loading','Chargement'):
          active?local('On','Oui'):local('Off','Non');
        put(button.lastElementChild,'Ricochets · '+label);
        const hit=bank.mode===3 && impacts.last;
        put(button.nextElementSibling,hit && surfaceNames[hit.kind]?
          local(...surfaceNames[hit.kind])+(hit.ricochet?' · Ricochet':''):'');
      }
    }
    let stat,help;
    if(here==='north'){
      stat=range.hits+' / '+range.shots+'  ·  '+accuracy(range.hits,range.shots);
      help=local('Hits per shot · 10, 25 and 50 m','Touches par tir · 10, 25 et 50 m');
    }else if(here==='west'){
      stat=watch.score.toFixed(2)+' s  ·  '+watch.hits+'/'+watch.total+'  ·  '+watch.accuracy;
      if(watch.completed)help=local('Finish · E at either gate to reset','Arrivée · E à chaque porte pour reprendre');
      else if(watch.running)help=(watch.ascent?local('Upper finish','Arrivée à l’étage'):local('NW stair','Escalier nord-ouest'))+
        local(' · Teal X +5 s',' · X turquoise +5 s');
      else help=local('Cross the entrance to start','Franchissez le départ');
    }else if(here==='east'){
      stat=(seals.has('alley')?'✓ ':'○ ')+local('Alley','Ruelle')+'   '+(seals.has('bridge')?'✓ ':'○ ')+local('Bridge','Passerelle');
      help=isRefill()?local('E · Refill utility','E · Refaire le plein de grenades'):
        local('Land smoke on each marked pad','Déployez la fumée sur les deux repères');
    }else if(here==='pit'){
      const timing=(player.hasDefusalKit?'5 s':'10 s');
      stat=(bomb?Math.ceil(equipment.practiceFuse)+' s  ·  ':local('Defuse ','Désamorçage ')+timing+'  ·  ')+
        (bomb?player.eye.distanceTo(bomb).toFixed(1)+' / '+tickRange+' m':defuses+' ✓');
      help=bomb?local('Beep range · Hold E for ','Portée sonore · Tenir E pendant ')+timing:
        local('B · C4 or kit   /   Hold fire on the site','B · C4 ou trousse   /   Tenir le tir sur le site');
    }else if(here==='canyon'){
      stat=(surfaceNames[surface]?local(...surfaceNames[surface]):surface||'—')+'  ·  '+radius+' m';
      ring.firstElementChild.style.transform='scale('+radius/30+')';
      help=local('Step radius','Portée des pas')+'   /   '+surfaces.size+' / 4';
    }else{
      stat=local('1–5  Weapons   ·   B  Gear','1–5  Armes   ·   B  Équipement');
      help=isRack()?local('E · Replenish arsenal','E · Réapprovisionner l’arsenal'):
        local('Q  Last item   ·   3  Knife   ·   4  Grenades','Q  Dernier objet   ·   3  Couteau   ·   4  Grenades');
    }
    const activeNotice=notice&&clock<noticeUntil;
    put(metrics,stat);put(hint,activeNotice?local(...notice):help);
    hint.classList.toggle('pg-notice',!!activeNotice);
  }
  function activate(action,shift=false){
    if(disposed||G.game.state!=='playing'||!player.alive||equipment?.menuOpen)return false;
    if(action==='nextGun'&&bank){
      const inventory=G.inventory, {busy,owned}=inventory.state();
      if(busy||equipment?.busy||equipment?.grenadePrimed)return false;
      const available=bank.ids.filter(id=>owned.includes(id));
      if(!available.length)return false;
      const index=available.indexOf(pilotWeapon());
      const next=index<0&&shift?-1:index+(shift?-1:1);
      const id=available[(next+available.length)%available.length];
      inventory.select(id);
    }else if(action==='impacts'&&impacts){
      if(impacts.state!=='ready'||bank.mode!==3)return false;
      impacts.toggle();
      announce(impacts.enabled?'Phase 3 impacts + ricochets':'Phase 3 impacts only',
        impacts.enabled?'Impacts phase 3 + ricochets':'Impacts phase 3 seulement',1.5);
    }else if(action==='compare'&&bank){
      if(bank.state!=='ready'||!pilotWeapon())return false;
      bank.toggle(shift);
      const phase='Phase '+bank.mode;
      announce(bank.enabled?phase:'Original weapon sounds',bank.enabled?phase:'Sons d’origine de l’arme',1.25);
    }else if(action in options){
      const enabled=options[action]=!options[action];
      if(enabled&&action==='utility')equipment?.setRoundCounts(utility);
      if(enabled&&action==='ammo')replenishReserve();
      if(action==='bots'&&bomb)for(const t of targets)if(t.bot)rearm(t,enabled);
      const [,en,frText]=labels[action];
      announce(en+(enabled?' on':' off'),frText+(enabled?' · activé':' · désactivé'),1.25);
    }else if(action==='use'){
      if(equipment?.blocksInteract||G.inventory?.blocksInteract)return false;
      if(isRack())restock(true);
      else if(isRefill())restock(false);
      else if(onCourseStart()||onCourseExit()){resetCourse(onCourseStart());notice=null;}
      else return false;
    }else if(action==='reset'){
      switch(area()){
        case 'north':resetRange();break;
        case 'west':resetCourse(onCourseStart());break;
        case 'east':seals.clear();break;
        case 'canyon':surfaces.clear();break;
        default:return false;
      }
      announce('Station reset','Station réinitialisée');
    }
    paint();return true;
  }
  function keyboard(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.('input,select,textarea,[contenteditable=true]'))return;
    const action={KeyE:'use',KeyU:'reset',KeyY:'ammo',KeyM:'utility',KeyH:'arc',KeyO:'bots',
      KeyX:bank&&'nextGun',KeyZ:bank&&'compare',Comma:impacts&&'impacts'}[e.code];
    if(action&&activate(action,e.shiftKey))e.preventDefault();
  }
  const off=[
    G.events.on('game:state',paint),
    G.events.on('weapon:fire',shot),G.events.on('equipment:ballisticShieldFire',shot),
    G.events.on('equipment:combat_knife',()=>{contact=null;rangeContact=false;}),
    G.events.on('equipment:detonate',smoke),
    G.events.on('equipment:plant',beginPit),
    G.events.on('equipment:beep',()=>beeps++),
    G.events.on('equipment:defuseStart',()=>attempts++),
    G.events.on('equipment:defused',()=>finishPit(true)),
    G.events.on('equipment:bombExploded',()=>finishPit(false))
  ];
  window.addEventListener('keydown',keyboard);
  reset();paint();
  return {
    reset,stepRange,
    get infiniteReserve(){return options.ammo;},
    get infiniteUtility(){return options.utility;},
    update(dt){
      if(disposed||G.game.state!=='playing')return;
      replenishReserve();
      clock+=dt;
      stepCourse(dt);animate(dt);updateGuide();
      if(clock>=nextPaint){
        nextPaint=clock+.075;
        updateSurface();paint();
      }
    },
    course:report,
    snapshot(){
      return {zone:area(),options:{...options},course:report(),range:{...range},
        weaponAudio:bank?.diagnostics(),impactAudio:impacts?.diagnostics(),
        step:{surface,radius,visited:[...surfaces]},arcPoints:arc.visible?guide.drawRange.count:0,
        seals:[...seals],pit:{beeps,attempts,defuses,detonations,active:!!bomb,
          sentries:targets.filter(t=>t.bot&&t.alive).length},
        targets:targets.map(t=>({id:t.id,kind:t.kind,active:t.alive,position:t.pos.toArray()}))};
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      for(const unsub of off)unsub?.();
      window.removeEventListener('keydown',keyboard);
      panel.remove();delete host.dataset.provingGrounds;
      if(G.enemies.raycast===trace)G.enemies.raycast=hostRaycast;
      for(const t of targets){
        const index=G.enemies.list.indexOf(t);
        if(index>=0)G.enemies.list.splice(index,1);
      }
      root.removeFromParent();
      const resources=new Set();
      root.traverse(o=>{
        if(o.isInstancedMesh)resources.add(o);
        if(o.geometry)resources.add(o.geometry);
        if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}
      });
      for(const resource of resources)resource.dispose();
    }
  };
}

export { installProvingDrills };
