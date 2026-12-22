
// Floor furniture is positioned once for the renderer, navigation and ray casts.
// Dimensions are local to the model. All pieces share the room's floor grade.
function addNocturneRoomFittings(houses,box) {
  const arrangements={
    'west-winery':[
      ['village-cask-cradle',9.48,26.1,1.12,1.29,1.30,1],['village-cask-cradle',9.48,24.73,1.12,1.29,1.30,1],
      ['village-wine-press',9.57,22.42,1.09,1.77,.98,1],['village-bottle-rack',5.87,24.2,1.48,1.46,.60,1],
      ['wine-bottle-crate',6.06,25.53,.68,.42,.50,1]],
    'west-row-a':[
      ['daybed',4.75,43.36,.99,.64,2.08,0],['woven-cafe-chair',4.92,53.44,.49,.82,.51,2],
      ['village-potting-shelf',1.63,55,1.12,1.35,.53,1],['wide-herb-bowl',1.76,56.45,.55,.34,.48,0]],
    'west-row-b':[
      ['village-bottle-rack',7.24,68.66,1.48,1.50,.59,1],['village-bottle-rack',7.24,67.11,1.48,1.50,.59,1],
      ['village-cask-cradle',3.99,75.03,.99,1.12,1.29,1],['wine-bottle-crate',4,76.45,.67,.45,.51,1]],
    'rue-end-house':[
      ['daybed',23.23,31.04,1.05,.65,2.1,0],['round-cafe-table',23.09,29.50,.67,.70,.67,0],
      ['village-laundry-frame',25.85,23.10,1.44,1.1,.70,0],['village-umbrella-stand',26.25,24.45,.38,.80,.34,0]],
    'market-bakery':[
      ['bread-oven',38.87,39.48,1.70,2.18,1.14,0],['village-bread-rack',34.85,36.19,1.08,1.59,.59,0],
      ['bakery-display-table',38.99,41.22,1.23,.90,.60,0]],
    'olive-villas':[
      ['terracotta-amphora',87.54,27.57,.65,1.07,.65,0],['painted-courtyard-urn',87.58,26.62,.71,.84,.68,0],
      ['olive-oil-jar',87.48,25.61,.77,.88,.70,0],['village-potting-shelf',91.3,36.85,1.37,1.49,.55,3]],
    'bistro':[
      ['round-cafe-table',66.47,62.37,.84,.76,.84,0],['woven-cafe-chair',66.48,61.54,.52,.91,.52,2],
      ['woven-cafe-chair',66.48,63.20,.52,.91,.52,0],['square-bistro-table',65.68,70.75,.88,.76,.88,0],
      ['woven-cafe-chair',65.66,69.9,.52,.91,.52,2],['woven-cafe-chair',65.66,71.59,.52,.91,.52,0],
      ['menu-chalkboard',67.42,61.33,.55,1.12,.55,3]],
    'olive-corner':[
      ['olive-merchant-stand',69.30,50.57,1.48,1.92,.88,1],['terracotta-amphora',69.52,49.40,.53,.88,.53,0],
      ['lemon-produce-crate',70.80,39.42,.72,.42,.61,0],['orange-produce-crate',70.04,39.36,.70,.45,.57,0]]
  };
  for(const room of houses){
    room.fittings=(arrangements[room.id]||[]).map(([asset,x,z,w,h,d,q],index)=>{
      const odd=q%2, yaw=q*Math.PI/2, co=Math.round(Math.cos(yaw)),si=Math.round(Math.sin(yaw));
      const solid=(u,v,n,wid,ht,dep,mat='wood')=>{
        const cx=x+co*u+si*n,cz=z-si*u+co*n,dx=(odd?dep:wid)/2,dz=(odd?wid:dep)/2;
        box(room.id+'-fixture-'+index+'-'+v+'-'+u+'-'+n,[cx-dx,room.base+v,cz-dz],[cx+dx,room.base+v+ht,cz+dz],mat,{render:false,cap:true});
      };
      if(asset.includes('cafe-table')||asset==='square-bistro-table'){
        solid(0,h-.09,0,w,.09,d);solid(0,0,0,.17,h-.09,.17,'iron');
      }else if(asset==='woven-cafe-chair'){
        solid(0,.43,0,w,.075,d);solid(0,.50,-d*.41,w,h-.50,.065);
        for(const u of [-1,1])for(const n of [-1,1])solid(u*w*.39,0,n*d*.39,.05,.43,.05);
      }else if(asset==='village-bread-rack'||asset==='village-bottle-rack'){
        for(const u of [-1,1])solid(u*(w-.08)/2,0,0,.08,h,d);
        for(const v of [.12,h*.47,h*.83])solid(0,v,0,w-.16,.085,d);
      }else{
        solid(0,0,0,w,h,d,asset==='bread-oven'?'limestone':'wood');
      }
      return {asset,position:[x,room.base,z],size:[w,h,d],yaw};
    });
  }
}

// Fronts, fittings and lamps follow the same openings and cabinet footprints
// as the room collision. The local horizontal axis reads left to right when
// looking at a facade from its street.
function dressNocturneHouses(G,layout,kit,{cuboid,polygon,beam,place,carpet,framed,lamps}) {
  const shops = {
    'west-winery':   {label:'CAVE DU VIGNERON', paint:'#534439', goods:['village-demijohn','wine-bottle-crate'], trim:'wood'},
    'west-row-a':    {label:'MAISON AUBERT', paint:'#4d5650', goods:['village-watering-can','wide-herb-bowl'], trim:'shutter', domestic:true},
    'west-row-b':    {label:'MAISON DES VINS', paint:'#643d39', goods:['village-grape-hod','village-demijohn'], trim:'wood'},
    'rue-end-house': {label:'CHEZ MIREILLE', paint:'#555267', goods:['painted-courtyard-urn','village-coffee-mill'], trim:'shutter', domestic:true},
    'market-bakery': {label:'BOULANGERIE', paint:'#885340', goods:['village-flour-scale','village-pasta-frame'], trim:'wood'},
    'olive-villas':  {label:'ATELIER DE POTERIE', paint:'#47584d', goods:['painted-courtyard-urn','terracotta-amphora'], trim:'wood'},
    'bistro':        {label:'BISTROT DU PONT', paint:'#28514c', goods:['village-coffee-mill','village-flour-scale'], trim:'shutter'},
    'olive-corner':  {label:'HUILES & OLIVES', paint:'#63633c', goods:['village-oil-tins','olive-oil-jar'], trim:'shutter'}
  };
  const rooms=layout.houses.filter(h=>shops[h.id]);
  const T=G.THREE, sheet=document.createElement('canvas'), w=640,h=114,cols=2;
  sheet.width=cols*w;sheet.height=Math.ceil(rooms.length/cols)*h;
  const ctx=sheet.getContext('2d');
  rooms.forEach((room,i)=>{
    const shop=shops[room.id], x=(i%cols)*w, y=Math.floor(i/cols)*h;
    ctx.fillStyle=shop.paint;ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='#c6a97c';ctx.lineWidth=3;ctx.strokeRect(x+8,y+7,w-16,h-14);
    ctx.fillStyle='#f4e1b8';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 45px Georgia, serif';ctx.fillText(shop.label,x+w/2,y+h*.53,w-44);
  });
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const signMat=new T.MeshStandardMaterial({name:'nocturne-shop-signs',map:tex,roughness:.81});
  function frame({position:[x,y,z],axis,sign}) {
    const across=(axis==='x'?-1:1)*sign;
    const point=(u,v,n)=>axis==='x'?[x+n*sign,y+v,z+u*across]:[x+u*across,y+v,z+n*sign];
    const block=(mat,u,v,n,w,h,d,shade=1)=>cuboid(mat,...point(u,v,n),axis==='x'?d:w,h,axis==='x'?w:d,shade);
    return {point,block,normal:axis==='x'?[sign,0,0]:[0,0,sign]};
  }
  rooms.forEach((room,i)=>{
    const store=shops[room.id], door=room.entrance, d=frame(door), half=door.width/2;
    const {min,max}=room.bounds;
    const spanX=max[0]-min[0],spanZ=max[2]-min[2],acrossX=spanX<spanZ;
    const first=acrossX?min[2]:min[0],last=acrossX?max[2]:max[0];
    for(let u=first+.55;u<last-.15;u+=2.25){
      cuboid(kit.wood,acrossX?(min[0]+max[0])/2:u,room.ceiling-.16,acrossX?u:(min[2]+max[2])/2,
        acrossX?spanX:.16,.16,acrossX?.16:spanZ,.67);
    }
    for(const {asset,position,size:[w,h,depth],yaw} of room.fittings){
      const [x,y,z]=position;
      if(asset==='daybed'){
        for(const u of [-1,1])for(const n of [-1,1])cuboid(kit.wood,x+u*(w/2-.07),y,z+n*(depth/2-.07),.10,.34,.10);
        cuboid(kit.wood,x,y+.23,z,w,.15,depth);cuboid(kit.plaster,x,y+.38,z,w-.06,h-.38,depth-.06);
        cuboid(kit.wood,x,y,z-depth*.48,w,.89,.08);
        cuboid(kit.plaster,x,y+h,z-depth*.34,w*.77,.12,.35);carpet(x,y+h+.003,z+.28,w-.03,depth*.63);
      }else if(asset==='bread-oven'){
        cuboid(kit.darkStone,x,y,z,w,.57,depth);cuboid(kit.ochre,x,y+.57,z,w,1.11,depth);
        cuboid(kit.limestone,x,y+1.68,z,w-.06,.23,depth-.04);cuboid(kit.ochre,x,y+1.91,z,w*.65,h-1.91,depth*.70);
        cuboid(kit.terracotta,x,y+h,z,w*.30,room.ceiling-y-h,depth*.43);
        const front=z+depth/2,cy=y+1.02,r=w*.26;
        const arch=(radius,depthOffset)=>Array.from({length:17},(_,k)=>{
          const theta=k*Math.PI/16;return [x+radius*Math.cos(theta),cy+radius*Math.sin(theta),front+depthOffset];
        });
        polygon(kit.shadow,[[x-r,cy-.18,front+.008],[x+r,cy-.18,front+.008],...arch(r,.008)],[0,0,1]);
        const inner=arch(r,.036),outer=arch(r+.145,.038);
        for(let k=0;k<16;k++)polygon(kit.tileEdge,[inner[k],inner[k+1],outer[k+1],outer[k]],[0,0,1],.73+.24*(k%3)/2);
        for(const side of [-1,1])cuboid(kit.tileEdge,x+side*(r+.07),cy-.19,front+.024,.14,.19,.07);
        cuboid(kit.limestone,x,cy-.26,front+.02,w*.79,.09,.24);
        for(let j=0;j<5;j++)cuboid(kit.tileEdge,x+(j-2)*.12,cy-.155,front+.027,.14,.035+.022*(j%2),.045,.59);
      }else{
        place(asset,...position,yaw,[w,h,depth]);
      }
    }
    // The two stone jambs sit clear of the capsule opening. The leaf folds
    // back against the facade and stays visible when viewed down the street.
    for(const side of [-1,1]){
      d.block(kit.limestone,side*(half+.085),0,.21,.17,door.height,.19);
      d.block(kit.darkStone,side*(half+.085),0,.23,.21,.35,.21);
    }
    d.block(kit.marble,0,-.023,0,door.width,.037,.51);
    d.block(kit.brass,0,.014,.21,door.width,.004,.036);
    d.block(kit.limestone,0,door.height,.20,door.width+.49,.16,.27);
    const win=room.window, f=frame(win), tangent=door.axis==='x'?2:0;
    const right=d.point(1,0,0)[tangent]-door.position[tangent];
    const windowSide=Math.sign((win.position[tangent]-door.position[tangent])*right);
    const u=-windowSide*(half+.55), leaf=Math.min(.83,door.width*.38);
    d.block(kit.wood,u,.055,.225,leaf,door.height-.13,.10);
    for(let j=0;j<4;j++)d.block(kit[store.trim],u-leaf*.37+j*leaf*.245,.10,.287,leaf*.225,door.height-.23,.03,.88);
    for(const v of [.28,door.height-.41])d.block(kit.iron,u,v,.312,leaf*.88,.048,.036);
    const labelWidth=store.domestic?1.88:2.85, labelHeight=store.domestic?.35:.50;
    const bottom=door.height+.20;
    d.block(kit.wood,0,bottom-.037,.24,labelWidth+.09,labelHeight+.074,.15);
    const col=i%cols,row=Math.floor(i/cols), x0=(col*w+1)/sheet.width,x1=((col+1)*w-1)/sheet.width;
    const y0=1-((row+1)*h-1)/sheet.height,y1=1-(row*h+1)/sheet.height;
    const s=labelWidth/2;
    polygon(signMat,[d.point(-s,bottom,.322),d.point(s,bottom,.322),d.point(s,bottom+labelHeight,.322),d.point(-s,bottom+labelHeight,.322)],d.normal,1,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
    for(const side of [-1,1]){
      if(side===-windowSide)continue; // A narrow pier separates the door and window.
      const off=side*(win.width/2+.24);
      f.block(kit.shutter,off,.012,.23,.41,win.height-.02,.095);
      for(let j=0;j<7;j++)f.block(kit.shutter,off,.10+j*(win.height-.22)/7,.285,.34,.055,.032,.82);
    }
    f.block(kit.limestone,0,-.12,.19,win.width+.20,.12,.34);
    f.block(kit.wood,0,win.height,.13,win.width+.12,.11,.28);
    const yawFront=door.axis==='x'?door.sign*Math.PI/2:door.sign<0?Math.PI:0;
    if(['market-bakery','bistro','west-row-b'].includes(room.id))
      place('striped-shop-awning',...f.point(0,win.height+.22,.53),yawFront,[win.width+.44,.37,.95]);

    // Give the front room a visible use as soon as its doorway comes into view.
    // All fittings on the alcove screen are shallower than the capsule radius.
    const screen=layout.boxes.find(b=>b.id.startsWith(room.id+'-back-room-'));
    const depthAxis=door.axis==='x'?0:2;
    const center=door.position.slice();
    center[tangent]=Math.min(screen.max[tangent]-.90,Math.max(screen.min[tangent]+.90,center[tangent]));
    center[depthAxis]=(door.sign>0?screen.max:screen.min)[depthAxis];
    const wall=frame({...door,position:center}), wallWidth=screen.max[tangent]-screen.min[tangent];
    const lo=screen.min[tangent],hi=screen.max[tangent];
    const panelCenter=(lo+hi)/2, panelOffset=(panelCenter-center[tangent])*right;
    wall.block(kit[store.trim],panelOffset,.36,.018,wallWidth-.04,.48,.035,.81);
    wall.block(kit.wood,panelOffset,.84,.036,wallWidth-.03,.045,.065);
    if(room.id==='market-bakery'){
      place('village-bread-peels',...wall.point(-.30,.98,.07),yawFront);
      place('village-tile-number',...wall.point(.59,1.71,.06),yawFront);
    }else if(store.domestic||room.id==='bistro'){
      framed(store.domestic?'painting5':'painting4',...wall.point(0,1.12,0),1.35,.85,door.axis==='x'?'z':'x',door.sign);
    }else{
      wall.block(kit.wood,0,1.24,.105,1.46,.075,.20);
      for(const end of [-.52,.52])wall.block(kit.iron,end,1.09,.08,.05,.17,.14);
      const goods=room.id==='olive-corner'?'village-oil-tins':room.id==='olive-villas'?'painted-courtyard-urn':'village-demijohn';
      for(const end of [-.34,.33])place(goods,...wall.point(end,1.315,.12),yawFront,[.25,.30,.17]);
    }

    const unit=room.furnishing, a=frame(unit);
    const width=unit.size[unit.axis==='x'?2:0], height=unit.size[1], depth=unit.size[unit.axis==='x'?0:2];
    // Cupboards share their dimensions with the native cover proxy. Recessed
    // panel doors, a worktop and stock give each room a recognisable purpose.
    a.block(kit.wood,0,0,0,width-.035,height-.055,depth-.04,.81);
    a.block(kit[store.trim],0,.07,depth*.49,width-.06,height-.16,.045);
    for(const side of [-1,1]){
      a.block(kit.wood,side*width*.235,.14,depth*.52,width*.42,height-.29,.027,.83);
      a.block(kit.iron,side*width*.08,height*.68,depth*.56,.067,.09,.043);
    }
    a.block(kit[room.id==='bistro'||room.id==='market-bakery'?'limestone':'wood'],0,height-.06,0,width,.06,depth);
    const yaw=a.normal[0] ? a.normal[0]*Math.PI/2 : a.normal[2]<0?Math.PI:0;
    for(const [j,id] of store.goods.entries())place(id,...a.point((j-.5)*width*.51,height,0),yaw+(j-.5)*.24);
    // The wall cabinet back carries its shelves and their brackets.
    const shelfHeight=height+1.10;
    a.block(kit.wood,0,height,-depth*.42,width*.87,1.15,.065,.75);
    a.block(kit.wood,0,shelfHeight-.07,-depth*.31,width*.94,.07,.23);
    for(const side of [-1,1])a.block(kit.iron,side*width*.35,shelfHeight-.23,-depth*.37,.037,.18,.13);
    if(store.domestic){
      const p=a.point(0,height+.20,-depth*.38);
      framed(i%2?'painting5':'painting1',...p,Math.min(width*.6,1.04),.60,unit.axis==='x'?'z':'x',unit.sign);
      carpet(room.inside[0],room.base+.012,room.inside[2],unit.axis==='x'?1.5:1.1,unit.axis==='x'?1.1:1.5);
    }else{
      for(let j=0;j<3;j++) {
        const mug=a.point((j-1)*width*.25,shelfHeight,-depth*.28);
        cuboid(kit[j===1?'shutter':'ochre'],...mug,.16,.19,.14);
        cuboid(kit.wood,mug[0],mug[1]+.19,mug[2],.17,.034,.15);
      }
    }
    // A working pendant just behind the doorway illuminates the threshold
    // and makes the interior visible from the street.
    const [ex,,ez]=door.position, [ix,,iz]=room.inside, x=ex+(ix-ex)*.92, z=ez+(iz-ez)*.92;
    const top=room.ceiling, lampY=Math.max(room.base+2.30,top-.57);
    beam(kit.iron,[x,top,z],[x,lampY+.18,z],.035);
    cuboid(kit.iron,x,lampY+.14,z,.36,.075,.35);
    cuboid(kit.lantern,x,lampY-.045,z,.20,.21,.19);
    lamps.push([x,lampY-.08,z]);
    const back=a.point(0,height+.88,depth*.47);
    lamps.push([back[0],room.ceiling-.25,back[2]]);
    cuboid(kit.iron,back[0],room.ceiling-.11,back[2],.23,.11,.22);
    cuboid(kit.lantern,back[0],room.ceiling-.21,back[2],.18,.10,.16);
  });
}

export { addNocturneRoomFittings, dressNocturneHouses };
