
// All relief is fixed to existing walls, furniture or the ceiling over the
// atrium. Local u increases along each wall. Positive depth faces the room.
function dressNocturneInteriors(layout,kit,{cuboid,polygon,beam,lamps}) {
  const {wood,iron,brass,marble,enamel,wine,lantern}=kit;
  function wall(axis,plane,sign) {
    const x=axis==='x', normal=x?[sign,0,0]:[0,0,sign];
    const point=(u,y,d)=>x?[plane+sign*d,y,u]:[u,y,plane+sign*d];
    const bar=(mat,u,y,w,h,d,t,shade=1)=>cuboid(mat,...point(u,y,d),x?t:w,h,x?w:t,shade);
    const face=(mat,outline,d,shade=1)=>polygon(mat,outline.map(([u,y])=>point(u,y,d)),normal,shade);
    const diamond=(mat,u,y,w,h,d)=>face(mat,[[u-w,y],[u,y+h],[u+w,y],[u,y-h]],d);
    return {point,bar,face,diamond};
  }

  // The same glazed lozenge appears on the estate, its shops and the
  // apartments. The flat inlays share the relief of their supporting rail.
  function ribbon(frame,lo,hi,y,paint,spacing=.62) {
    const u=(lo+hi)/2, w=hi-lo, count=Math.max(1,Math.round(w/spacing));
    frame.bar(paint,u,y,w,.15,.02,.045);
    frame.bar(wood,u,y+.15,w,.052,.035,.08);
    frame.face(brass,[[lo,y+.012],[hi,y+.012],[hi,y+.027],[lo,y+.027]],.045);
    for(let i=0;i<count;i++){
      const center=lo+(i+.5)*w/count;
      frame.diamond(marble,center,y+.085,.083,.052,.046);
      frame.diamond(paint,center,y+.085,.035,.024,.049);
    }
  }
  function sconce(frame,u,y) {
    const {bar,point}=frame;
    bar(iron,u,y-.31,.15,.58,.027,.065);
    bar(brass,u,y-.23,.24,.045,.115,.24);
    bar(lantern,u,y-.185,.165,.35,.15,.148);
    for(const i of [-1,1])bar(brass,u+i*.086,y-.185,.016,.35,.217,.024);
    bar(brass,u,y+.165,.24,.041,.15,.21);
    bar(iron,u,y+.206,.145,.05,.15,.135);
    lamps.push(point(u,y,.26));
  }
  function casing(frame,center,base,width,height,paint) {
    for(const s of [-1,1]){
      const u=center+s*(width/2+.062);
      frame.bar(wood,u,base,.12,height,.027,.07);
      frame.bar(paint,u,base+.35,.07,height-.35,.066,.02);
      frame.bar(brass,u,base+height-.13,.128,.042,.048,.094);
    }
    frame.bar(wood,center,base+height,width+.27,.14,.04,.09);
    frame.bar(brass,center,base+height+.13,width+.33,.025,.06,.105);
    frame.diamond(brass,center,base+height+.065,.13,.058,.09);
  }

  // The existing lamp over the manor rug hangs from a forged octagonal ring.
  const chandelier=(i,r,y)=>[52+Math.cos(i*Math.PI/4)*r,y,23+Math.sin(i*Math.PI/4)*r];
  cuboid(wood,51.63,9.345,23,3.7,.155,.27);
  cuboid(wood,52,9.32,23,.66,.18,.66);
  cuboid(brass,52,9.20,23,.48,.12,.48);
  cuboid(iron,52,5.90,23,.075,3.30,.075);
  for(let i=0;i<8;i++){
    for(const [y,mat,size] of [[5.90,brass,.048],[5.99,wine,.13],[6.08,brass,.048]])
      beam(mat,chandelier(i,1.32,y),chandelier(i+1,1.32,y),.088,size);
    if(i%2===0)beam(iron,chandelier(i,1.32,6.08),chandelier(i,0,8.58),.028);
    const p=chandelier(i,1.32,6.1);
    cuboid(brass,...p,.21,.073,.21);
    cuboid(lantern,...chandelier(i,1.32,6.173),.123,.265,.123);
    cuboid(brass,...chandelier(i,1.32,6.438),.147,.026,.147);
  }
  for(const [axis,at,sign,lo,hi] of [
    ['z',21.7,1,42.16,67.8],['z',21.7,1,32.2,37.84],['z',29,-1,42.16,67.8],
    ['x',36.2,1,21.71,28.99],['x',63.8,-1,21.71,28.99]
  ])ribbon(wall(axis,at,sign),lo,hi,5.988,enamel,.94);
  const north=wall('z',14.21,1);
  // The gallery slab meets the garden door. Finish only the two jambs.
  for(const x of [48.16,51.84]){
    north.bar(wood,x,3,.17,2.98,.04,.09);
    north.bar(brass,x,3.35,.044,2.63,.09,.02);
  }
  for(const x of [36,62]){
    sconce(north,x,5.12);
    sconce(north,x,8.16);
  }
  for(const x of [38,42])for(let i=0;i<5;i++){
    const cheek=layout.boxes.find(b=>b.id==='manor-stair-cheek-'+x+'-'+i);
    const {min,max}=cheek, z=(min[2]+max[2])/2, w=max[2]-min[2], h=max[1]-3.35;
    const outer=wall('x',x===38?min[0]:max[0],x===38?-1:1);
    outer.bar(wine,z,3.37,w-.1,h-.11,.012,.035);
    outer.bar(wood,z,3.45,w-.24,h-.27,.033,.026,.72);
    outer.diamond(brass,z,3.35+h*.5,.15,.19,.05);
    outer.diamond(enamel,z,3.35+h*.5,.092,.125,.055);
    cuboid(wood,x,max[1]-.086,z,.40,.09,w,.86);
    cuboid(brass,x,max[1]-.1,z,.38,.023,w-.01);
  }

  // Brass-edged linings mark all the openings onto the bedroom landing.
  // The footbridge door in the upper north wall is left open.
  for(const [base,ceiling] of [[0,2.98],[3.2,5.98],[6.2,9.2]]){
    const paint=base===3.2?wine:enamel;
    const landing=wall('z',38.085,1), bedroom=wall('z',34.21,1);
    for(const [u,w] of [[25.05,3.1],[29.9,3.6]])casing(landing,u,base,w,2.38,paint);
    for(const [a,b] of [[22.23,23.37],[26.73,27.97],[31.83,33.77]]){
      landing.bar(wood,(a+b)/2,base+.35,b-a,.56,.018,.04,.74);
      ribbon(landing,a,b,base+.91,paint);
    }
    for(const frame of [bedroom,wall('z',65.79,-1)]){
      const end=frame===bedroom&&base===6.2?28.1:33.79;
      frame.bar(wood,(22.21+end)/2,base+.35,end-22.21,.55,.021,.05,.78);
      ribbon(frame,22.21,end,base+.90,paint);
    }
    for(let z=35;z<44;z+=2.7)cuboid(wood,28,ceiling-.115,z,11.6,.115,.145,.73);
    sconce(bedroom,25.91,base+1.82);
    if(!base)continue;
    casing(wall('z',58.915,-1),28.25,base,4.1,2.38,paint);
    casing(wall('x',26.585,1),62.65,base,2.7,2.38,paint);
    const head=wall('z',34.555,1);
    head.bar(paint,23.64,base+.70,1.28,.30,.008,.023);
    head.bar(brass,23.64,base+1.075,1.47,.025,-.041,.132);
    for(let j=-2;j<=2;j++)head.diamond(brass,23.64+.225*j,base+.85,.06,.105,.022);
  }

  // Repurposed cask heads on the cellar's blind end. Faceted hoops project
  // only a hand's breadth from the masonry. The openings are all farther south.
  const cellar=wall('z',42.26,1);
  for(const u of [23.5,26.8,30.1]){
    const edge=(i,r,d)=>cellar.point(u+r*Math.cos(i*Math.PI/14),-1.47+r*Math.sin(i*Math.PI/14),d);
    for(let i=0;i<28;i++){
      const normal=[Math.cos((i+.5)*Math.PI/14),Math.sin((i+.5)*Math.PI/14),0];
      polygon(iron,[edge(i,1,0),edge(i+1,1,0),edge(i+1,1,.11),edge(i,1,.11)],normal);
      polygon(brass,[edge(i,1,.11),edge(i+1,1,.11),edge(i+1,.923,.11),edge(i,.923,.11)],[0,0,1],.8);
      if(i<14){
        const plank=[i,i+1];
        if(i<13)plank.push(27-i);
        if(i>0)plank.push(28-i);
        polygon(wood,plank.map(k=>edge(k,.926,.107)),[0,0,1],.72+(i%3)*.1);
      }
    }
    for(const sign of [-1,1])cellar.bar(iron,u,-1.5+sign*.47,1.62,.06,.116,.017);
    cellar.diamond(wine,u,-1.47,.51,.43,.115);
    cellar.diamond(brass,u,-1.47,.35,.31,.12);
    cellar.diamond(wood,u,-1.47,.30,.26,.125);
  }
  for(const x of [21.8,28.45])sconce(cellar,x,-1.21);
  // The open side of the wine vault faces the labels on two recessed bins.
  // Only the projecting corks and rails stand proud of the original wall.
  const west=wall('x',16.26,1);
  for(const center of [48.6,54.9]){
    west.bar(kit.shadow,center,-2.37,3.05,1.84,.016,.04);
    for(let j=0;j<=6;j++)west.bar(wood,center+(j-3)*.5,-2.37,.051,1.84,.071,.14);
    for(let j=0;j<=4;j++)west.bar(wood,center,-2.35+j*.45,3.1,.046,.067,.135);
    for(let row=0;row<4;row++)for(let col=0;col<6;col++){
      const u=center+(col-2.5)*.5, y=-2.327+(row+.5)*.45;
      west.bar(brass,u,y-.222,.155,.034,.14,.015);
      for(const i of [-1,0,1]){
        if((row*5+col*11+i)%7===0)continue;
        const cx=u+i*.119, cy=y+(i===0?-.027:-.126);
        const disk=r=>Array.from({length:8},(_,k)=>[cx+r*Math.cos(k*Math.PI/4),cy+r*Math.sin(k*Math.PI/4)]);
        west.face((col+row)%2?wine:enamel,disk(.058),.041);
        west.face((row+col)%3?kit.ochre:brass,disk(.023),.047);
      }
    }
  }
  sconce(west,51.75,-1.25);
  for(const z of [45.5,47.6,50.7,54.1,57.4]){
    cuboid(wood,25,-.35,z,17.48,.13,.19,.76);
    for(const x of [16.39,33.56])cuboid(iron,x,-.45,z,.24,.22,.215);
  }

  for(const room of layout.houses){
    if(!room.furnishing)continue;
    const {base,ceiling,bounds:{min,max},entrance,window}=room;
    const paint=/winery|bakery|row-b/.test(room.id)?wine:enamel;
    const {axis,sign}=entrance, depth=axis==='x'?0:2, across=2-depth;
    const front=wall(axis,(sign>0?max:min)[depth],-sign);
    casing(front,entrance.position[across],base,entrance.width,entrance.height,paint);
    front.bar(wood,window.position[across],window.position[1]-.088,window.width+.12,.088,.035,.13);
    const split=layout.boxes.find(b=>b.id.startsWith(room.id+'-back-room-'));
    const screen=wall(axis,(sign>0?split.max:split.min)[depth],sign);
    const lo=Math.max(min[across],split.min[across]), hi=Math.min(max[across],split.max[across]);
    ribbon(screen,lo,hi,ceiling-.41,paint);
    const panels=Math.ceil((hi-lo)/.72);
    for(let j=0;j<panels;j++){
      const span=(hi-lo)/panels, u=lo+(j+.5)*span;
      screen.bar(paint,u,base+.408,span-.075,.374,.035,.018);
      screen.diamond(brass,u,base+.595,.052,.079,.048);
    }
    const end=room.furnishing.position[across]<(hi+lo)*.5?min:max;
    const facing=wall(axis==='x'?'z':'x',end[across],end===min?1:-1);
    const start=sign>0?split.max[depth]:min[depth], stop=sign>0?max[depth]:split.min[depth];
    const center=(start+stop)*.5;
    facing.bar(wood,center,base+.35,stop-start,.545,.009,.042,.72);
    ribbon(facing,start,stop,base+.895,paint);
    ribbon(facing,start,stop,ceiling-.412,paint);
    sconce(facing,center,base+2.20);
    for(const s of [-1,1]){
      const u=center+s*(stop-start)*.36;
      facing.bar(wood,u,base+1.1,.063,ceiling-base-1.51,.014,.042);
      facing.diamond(brass,u,base+1.89,.061,.104,.039);
    }
    for(const item of room.fittings){
      const [x,y,z]=item.position,[w,h,d]=item.size;
      if(item.asset==='bread-oven'){
        const side=wall('x',x-w/2,-1);
        for(const level of [.58,1.46])ribbon(side,z-d/2,z+d/2,y+level,paint,.28);
        const hearth=wall('z',z+d/2,1);
        for(let i=-2;i<=2;i++)hearth.diamond(lantern,x+.124*i,y+.927,.082,.053+.019*(i%2),.055);
      }
      if(item.asset==='round-cafe-table'||item.asset==='square-bistro-table'){
        const top=y+h;
        cuboid(paint,x,top,z,.205,.006,d*.75);
        cuboid(brass,x,top+.006,z,.126,.025,.126);
        cuboid(marble,x,top+.031,z,.054,.128,.054);
        cuboid(lantern,x,top+.159,z,.017,.041,.017);
      }
    }
  }
}

export { dressNocturneInteriors };
