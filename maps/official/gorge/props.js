// Use the same catalogue objects as the neighbouring villages. Consolidate
// industrial hardware into the map palette before the static batch is built.
function catalogue(G,k,mesh){
  const cache=new Map();
  const palette=new Map(Object.entries({
    wood_pallet:k.wood,steel_galv:k.iron,steel_bare:k.brass,steel_dark:k.iron,
    paint_teal:k.shutter,paint_blue:k.blue,paint_red:k.wine,paint_grey:k.darkStone
  }).map(([name,m])=>[G.mats.get(name),m]));
  return (id,x,y,z,yaw=0,scale=1)=>{
    if(!cache.has(id)){
      const entry=window.portProps.find(e=>e.id===id);
      const model=window.buildPortInventoryProp(G,entry,'industrial');
      model.traverse(o=>{if(o.isMesh&&palette.has(o.material))o.material=palette.get(o.material);});
      cache.set(id,model);
    }
    const obj=cache.get(id);
    obj.position.set(x,y,z);obj.scale.setScalar(scale);obj.rotation.y=yaw;
    mesh.model(obj);
  };
}

// A short-wheelbase patrol vehicle with split windshield and roof basket.
function patrol(k,{box,beam,face},{x,y,z,w,h,d}){
  const p=(u,v,t)=>[x+u*w,y+v*h,z+t*d];
  const b=(m,u,v,t,U,V,T)=>box(m,...p(u,v,t),...p(U,V,T));
  const olive=k.olive;
  const axle=.44*Math.cos(Math.PI/24)/h;
  b(k.iron,-.48,.16,-.36,.48,.33,.36);
  b(olive,-.455,.31,-.426,.446,.58,.426);
  b(olive,-.326,.57,-.418,.231,.858,.418);
  b(olive,-.347,.851,-.441,.26,.883,.441);
  b(k.iron,-.488,.194,-.463,-.447,.294,.463);
  b(k.iron,.431,.194,-.463,.49,.294,.463);
  b(k.shadow,.445,.34,-.24,.452,.54,.24);
  for(let i=-4;i<=4;i++)b(olive,.453,.336,i*.05-.009,.464,.546,i*.05+.009);
  b(k.iron,.32,.579,-.29,.39,.593,.29);
  for(let i=-4;i<=4;i++)b(olive,.315,.591,i*.061-.018,.397,.606,i*.061+.018);
  b(k.shadow,.489,.207,-.138,.492,.28,.138);
  b(k.ochre,.492,.22,-.12,.495,.268,.12);
  for(let i=-3;i<=3;i++)b(k.iron,.495,.227,i*.029-.008,.496,.258,i*.029+.008);
  for(const s of [-1,1]){
    const edge=.43*s,outer=.478*s;
    for(const u of [-.294,.284]){
      beam(k.shadow,p(u,axle,s*.31),p(u,axle,outer),.44,.44,24);
      beam(olive,p(u,axle,outer),p(u,axle,s*.483),.246,.246,16);
      beam(k.iron,p(u,axle,s*.483),p(u,axle,s*.494),.122,.122,12);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const bolt=t=>p(u+.036*Math.cos(a),axle+.082*Math.sin(a),s*t);
        beam(k.brass,bolt(.483),bolt(.49),.016,.016,6);
      }
      b(olive,u-.116,.431,Math.min(edge,outer),u+.117,.466,Math.max(edge,outer));
    }
    for(const u of [-.211,-.037,.137]){
      b(k.shadow,u-.081,.592,.425*s-.009,u+.081,.835,.425*s+.009);
      b(k.glass,u-.076,.607,.433*s-.004,u+.076,.82,.433*s+.004);
      b(k.iron,u-.07,.524,edge-.012,u-.027,.54,edge+.012);
      beam(k.iron,p(u-.083,.328,edge),p(u-.083,.841,edge),.009);
    }
    // Slatted engine intake, sill, running board and rubber bumper stops.
    for(let i=0;i<6;i++){
      const u=.306+i*.017;
      b(k.shadow,u,.42,.428*s-.004,u+.009,.524,.428*s+.004);
    }
    beam(k.iron,p(-.163,.269,.466*s),p(.155,.269,.466*s),.061,.041);
    beam(k.brass,p(-.16,.305,.49*s),p(.155,.305,.49*s),.012);
    beam(olive,p(-.45,.573,edge),p(.44,.573,edge),.021);
    b(k.shadow,.469,.17,.321*s-.045,.5,.33,.321*s+.045);
    beam(k.iron,p(.44,.462,s*.33),p(.456,.462,s*.33),.152,.152,12);
    beam(k.brass,p(.45,.362,s*.377),p(.458,.362,s*.377),.049,.049,8);
    beam(k.iron,p(.419,.575,s*.352),p(.419,.483,s*.352),.022);
    beam(k.iron,p(.243,.581,s*.37),p(.43,.581,s*.37),.02);
    face(k.glass,[p(.244,.834,0),p(.244,.834,.395*s),p(.30,.58,.395*s),p(.30,.58,0)],[1,.4,0]);
    beam(olive,p(.237,.844,.405*s),p(.305,.57,.405*s),.047);
    beam(k.iron,p(.303,.58,.06*s),p(.282,.687,.24*s),.012);
    beam(k.shadow,p(.278,.695,.08*s),p(.284,.672,.342*s),.017);
    b(k.glass,-.329,.598,.192*s-.165,-.325,.806,.192*s+.165);
    beam(k.iron,p(.208,.683,edge),p(.185,.68,.49*s),.017);
    b(k.iron,.171,.631,.478*s-.031,.20,.72,.478*s+.031);
    beam(k.marble,p(.447,.462,s*.33),p(.462,.462,s*.33),.119,.119,12);
    beam(k.glass,p(.462,.462,s*.33),p(.466,.462,s*.33),.101,.101,12);
    for(const dc of [-.024,0,.024])
      beam(k.marble,p(.467,.431,s*.33+dc),p(.467,.493,s*.33+dc),.009);
    beam(k.iron,p(.468,.462,s*.29),p(.468,.462,s*.37),.009);
    beam(k.wine,p(-.46,.422,s*.35),p(-.453,.422,s*.35),.087,.087,8);
    beam(k.iron,p(-.29,.968,s*.368),p(.19,.968,s*.368),.029);
    for(const u of [-.29,-.13,.03,.19])beam(k.iron,p(u,.872,s*.368),p(u,.968,s*.368),.02);
  }
  beam(olive,p(.24,.846,0),p(.306,.573,0),.03);
  for(const u of [-.29,-.13,.03,.19])beam(k.iron,p(u,.907,-.37),p(u,.907,.37),.031);
  for(const u of [-.29,.19])beam(k.iron,p(u,.968,-.37),p(u,.968,.37),.029);
  // Strapped canvas pack and a latching equipment case in the roof basket.
  b(k.shutter,-.27,.921,-.31,-.067,.998,.294);
  b(k.iron,-.043,.921,-.32,.168,.992,.052);
  for(const s of [-1,1]){
    b(k.shadow,-.271,.922,s*.19-.02,-.066,1,s*.19+.02);
    b(k.brass,.045+s*.078,.944,.052,.061+s*.078,.984,.057);
  }
  beam(k.shadow,p(-.492,.551,0),p(-.407,.551,0),.427,.427,24);
  beam(olive,p(-.498,.551,0),p(-.49,.551,0),.23,.23,16);
}

export function crate(k,{box,beam,face},{x,y,z,w,h,d}){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  box(k.wood,a+.054,y+.024,c+.054,b-.054,y+h-.03,e-.054,{shade:.74});
  for(let j=0;j<6;j++)box(k.wood,a+.01,y+h-.06,c+d*j/6,b-.01,y+h,e-d*(5-j)/6-.01,{shade:.74+j%3*.11});
  for(const X of [a+.053,b-.053]){
    for(const Z of [c+.053,e-.053])box(k.wood,X-.053,y,Z-.053,X+.053,y+h,Z+.053);
    for(const t of [y+.07,y+h-.11])box(k.wood,X-.051,t-.06,c,X+.051,t+.06,e);
    beam(k.wood,[X,y+.13,c+.13],[X,y+h-.17,e-.13],.045,.063);
  }
  for(const Z of [c+.053,e-.053]){
    for(const t of [y+.07,y+h-.11])box(k.wood,a,t-.06,Z-.05,b,t+.06,Z+.05);
    beam(k.wood,[a+.13,y+.13,Z],[b-.13,y+h-.17,Z],.043,.066);
    const s=Z<z?-1:1;
    for(const X of [a+.24,b-.24]){
      box(k.iron,X-.024,y,Z-.055,X+.024,y+h,Z+.055);
      const outer=Z+s*.055;
      box(k.brass,X-.039,y+.224,outer-.012,X+.039,y+.306,outer+.012);
      box(k.iron,X-.021,y+.246,outer-.018,X+.021,y+.288,outer+.018);
    }
  }
  // Shipping bands turn over the lid. Paint a pair of handling arrows on
  // the recessed panel to the left of each diagonal. Keep the lid walkable.
  for(const X of [a+.24,b-.24])box(k.iron,X-.024,y+h-.016,c,X+.024,y+h+.004,e);
  for(const [Z,s] of [[c,-1],[e,1]]){
    const p=(u,v)=>[a+u*w,y+v*h,Z-s*.048];
    const ink=(...points)=>face(k.shadow,points.map(([u,v])=>p(u,v)),[0,0,s]);
    for(const u of [.295,.39]){
      ink([u-.01,.584],[u+.01,.584],[u+.01,.677],[u-.01,.677]);
      ink([u,.735],[u+.036,.677],[u-.036,.677]);
    }
    ink([.25,.564],[.435,.564],[.435,.58],[.25,.58]);
  }
}

// Shallow crates let the fruit mound above the lip at player height.
// The tight lower layer sits on a solid insert, with a few stems left on.
function harvest(k,{box,lathe,face},x,y,z,seed){
  const palette=[k.tomato,k.lemon,k.leaf,k.wine];
  const mat=palette[seed%4];
  box(k.wood,x-.339,y,z-.255,x+.339,y+.078,z+.255,{shade:.51});
  for(const s of [-1,1]){
    const a=x+s*.32,b=z+s*.238;
    box(k.wood,a-.016,y+.06,z-.216,a+.016,y+.185,z+.216);
    for(const h of [.045,.13])box(k.wood,x-.34,y+h,b-.018,x+.34,y+h+.055,b+.018);
    for(const t of [-1,1]){
      const c=x+t*.291;
      box(k.wood,c-.022,y+.042,b-.024,c+.022,y+.22,b+.024,{shade:.7});
    }
  }
  for(let j=0;j<15;j++){
    const high=j>=12,a=j*2.4+seed,u=x+(high?j-13:j%4-1.5)*.142;
    const v=z+(high?(seed%2?.5:-.5):Math.floor(j/4)-1)*.14;
    const r=.069+.006*Math.sin(a),base=y+(high?.154:.076),h=.134+.012*Math.cos(a*2.23);
    lathe(mat,u,base,v,[[0,.024],[.026,.78*r],[.52*h,r],[.78*h,.869*r],[h,.028]],10,a);
    if((j+seed)%3===0){
      const tip=(t,w,H)=>[u+t*Math.sin(a)-w*Math.cos(a),base+h+H,v+t*Math.cos(a)+w*Math.sin(a)];
      face(k.leaf,[tip(0,0,-.004),tip(.046,.032,.034),tip(.11,0,.012),tip(.046,-.032,.026)]);
      face(k.foliage,[tip(0,0,-.003),tip(-.022,.021,.017),tip(-.068,0,.042),tip(-.022,-.02,.027)]);
    }
  }
}

function pitcher(k,{lathe,beam},x,y,z,m,h){
  const band=(finish,profile)=>lathe(finish,x,y,z,profile.map(([v,r])=>[v*h,r*h]),14);
  band(m,[[0,.19],[.07,.207],[.43,.336],[.64,.337],[.8,.23],[.85,.136],[.98,.131],[1,.162]]);
  band(k.marble,[[.43,.344],[.51,.345]]);
  band(k.brass,[[.562,.346],[.59,.346]]);
  band(k.shadow,[[.995,.118],[1.004,.118]]);
  for(const s of [-1,1]){
    const p=(u,v)=>[x+u*h*s,y+v*h,z];
    beam(m,p(.13,.9),p(.401,.837),.021,.021,6);
    beam(m,p(.401,.837),p(.284,.668),.021,.021,6);
  }
}

export function bottleCase(k,{box,lathe},x,y,z){
  box(k.wood,x-.31,y,z-.195,x+.31,y+.07,z+.195,{shade:.5});
  for(const s of [-1,1]){
    const a=x+s*.295,b=z+s*.18;
    box(k.wood,a-.014,y+.05,z-.165,a+.014,y+.31,z+.165,{shade:.73});
    for(const t of [.061,.164])box(k.wood,x-.31,y+t,b-.015,x+.31,y+t+.081,b+.015);
  }
  for(let i=0;i<8;i++){
    const u=x+(i%4-1.5)*.139,v=z+(i>3?.082:-.082);
    lathe(i%2?k.enamel:k.shutter,u,y+.07,v,[[0,.063],[.239,.063],[.296,.029],[.391,.029]],8);
    lathe(k.wine,u,y+.07,v,[[.354,.034],[.397,.034]],8);
  }
}

function stall(k,mesh,place,{x,y,z,h,w,d},index){
  const {box,face,beam}=mesh;
  const f=z<44||z>60?1:-1,edge=z+f*d/2,rear=z-f*d/2,top=y+h;
  const cloth=[k.wine,k.shutter,k.tomato,k.enamel,k.lemon][index%5];
  const a=x-w/2,b=x+w/2;
  box(k.wood,a+.025,y,z-d/2+.024,b-.025,top-.055,z+d/2-.024,{shade:.35});
  for(let i=0;i<9;i++)box(k.wood,a+i*w/9,y+.066,edge-.021,a+(i+1)*w/9-.012,top-.08,edge+.021,{shade:.73+i%3*.095});
  for(const t of [y+.017,top-.211]){
    box(cloth,a-.012,t,z-d/2-.029,b+.012,t+.118,z+d/2+.029,{shade:.62});
    const v=t+.059;
    for(let i=0;i<9;i++){
      const u=a+(i+.5)*w/9;
      face(k.brass,[[u-.034,v,edge+.033*f],[u,v+.031,edge+.033*f],
        [u+.034,v,edge+.033*f],[u,v-.031,edge+.033*f]],[0,0,f]);
    }
  }
  for(const X of [a+.065,b-.065]){
    const side=X<x?-1:1;
    for(let i=0;i<5;i++){
      const t=z-d/2+d*i/5;
      box(k.wood,X+side*.065-.02,y+.128,t,X+side*.065+.02,top-.164,t+d/5-.012,{shade:.67+.11*(i%3)});
    }
    for(const t of [y+.08,top-.15])box(cloth,X-.092,t-.056,z-d/2-.036,X+.092,t+.056,z+d/2+.036,{shade:.61});
    beam(k.wood,[X+.079*side,y+.142,rear+.12*f],[X+.079*side,top-.21,edge-.16*f],.012,.048);
    for(const [t,u] of [[y+.167,rear+.166*f],[top-.239,edge-.218*f]])
      beam(k.iron,[X+.082*side,t,u],[X+.101*side,t,u],.022,.022,6);
    beam(k.wood,[X,y,rear],[X,y+2.94,rear],.068);
    beam(k.wood,[X,y+1.97,rear],[X,y+2.53,edge],.05);
    beam(k.iron,[X,y,edge],[X,top,edge],.035);
    for(const t of [y+.14,top-.134])beam(k.brass,[X,t-.027,edge],[X,t+.027,edge],.047);
  }
  beam(k.wood,[a,y+2.53,edge],[b,y+2.53,edge],.044);
  beam(k.wood,[a,y+2.871,rear],[b,y+2.871,rear],.039);
  for(let i=0;i<13;i++){
    const u=a+i*w/13,v=a+(i+1)*w/13,m=i%2?k.marble:cloth;
    const pt=(X,t)=>[X,y+2.91-.335*t-.115*Math.sin(Math.PI*t),rear+t*(edge-rear)];
    for(let j=0;j<5;j++)face(m,[pt(u,j/5),pt(v,j/5),pt(v,(j+1)/5),pt(u,(j+1)/5)],[0,1,0]);
    const hem=(t,h)=>[u+(v-u)*t,y+2.424-.099*Math.sin(Math.PI*t)+h,edge+.063*f];
    const fold=t=>[u+(v-u)*t,y+2.575,edge+.063*f];
    face(m,[pt(u,1),pt(v,1),fold(1),fold(0)]);
    for(let j=0;j<4;j++){
      const l=j/4,r=(j+1)/4;
      face(m,[fold(l),fold(r),hem(r,0),hem(l,0)],[0,0,f]);
      face(k.lemon,[hem(l,0),hem(r,0),hem(r,-.021),hem(l,-.021)],[0,0,f]);
    }
  }
  box(k.wood,a-.038,top-.084,z-d/2-.038,b+.038,top,z+d/2+.038);
  for(let j=0;j<4;j++){
    const u=x+(j-1.5)*.746;
    if(index%3===1&&j<2)bottleCase(k,mesh,u,top,z+f*.36);
    else harvest(k,mesh,u,top,z+f*.425,index+j);
  }
  for(let i=0;i<3;i++){
    const u=x+(i-1)*.78,v=z-f*.395;
    if(index%3===2&&i===1)place('village-flour-scale',u,top,v,f<0?Math.PI:0);
    else pitcher(k,mesh,u,top,v,[k.enamel,k.tomato,k.ochre,k.shutter][(index+i)%4],
      .58+.21*Math.sin(index*2.4+i)**2);
  }
}

function pew(k,{box,face},{x,y,z,w,h,d}){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,top=y+h;
  box(k.wood,a,y+.403,c,b,y+.482,e-.018,{shade:.62});
  box(k.wood,a+.044,y+.462,e-.123,b-.044,top-.06,e-.04,{shade:.43});
  box(k.wood,a,y+.46,e-.145,b,y+.557,e,{shade:.72});
  box(k.wood,a,top-.09,e-.153,b,top,e,{shade:.85});
  box(k.wine,a+.17,y+.482,c+.026,b-.17,y+.54,e-.136,{shade:.72});
  // Paneled backs with lozenge inlays facing the side doors and aisle.
  for(let i=0;i<4;i++){
    const u=a+.1+(i+.5)*(w-.2)/4;
    box(k.wood,u-.201,y+.582,e-.134,u+.201,top-.117,e-.019,{shade:.69});
    const diamond=(m,r,v)=>face(m,[[u-r,y+.78,v],[u,y+.78+r,v],[u+r,y+.78,v],[u,y+.78-r,v]],[0,0,1]);
    diamond(k.brass,.098,e-.013);
    diamond(k.wine,.069,e-.007);
  }
  for(const u of [a+.083,b-.083]){
    box(k.wood,u-.062,y,c+.044,u+.062,y+.67,e-.052,{shade:.62});
    box(k.wood,u-.081,y+.67,c+.012,u+.081,y+.735,e-.06);
    box(k.wood,u-.078,y,c+.015,u+.078,y+.1,e-.017,{shade:.38});
    box(k.wood,u-.067,y+.08,e-.154,u+.067,top-.06,e-.003,{shade:.5});
    box(k.brass,u-.07,top-.149,e-.157,u+.07,top-.12,e-.002);
  }
}

function counter(k,mesh,place,{x,y,z,w,h,d}){
  const {box,lathe,face}=mesh;
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,top=y+h;
  // Match the cap height to the solid counter. Face the concrete with
  // recessed blue panels and a repeating marquetry sun under the lip.
  box(k.darkStone,a+.025,y,c+.032,b-.025,top-.115,e-.032);
  box(k.marble,a,top-.115,c,b,top,e);
  for(const t of [y+.04,top-.205])box(k.wood,a,t,c,b,t+.09,e,{shade:.57});
  box(k.brass,a,top-.153,c-.006,b,top-.132,c+.026);
  for(let i=0;i<7;i++){
    const u=a+(i+.5)*w/7,v=y+.544;
    box(k.shutter,u-.475,y+.131,c+.023,u+.475,top-.202,e-.023);
    box(k.enamel,u-.388,y+.194,c+.013,u+.388,top-.268,c+.026);
    for(let j=0;j<8;j++){
      const p=(t,r)=>[u+r*Math.cos(t*Math.PI/4),v+r*Math.sin(t*Math.PI/4),c+.007];
      face(j%2?k.lemon:k.marble,[p(j,.049),p(j-.5,.108),p(j,.274),p(j+.5,.108)],[0,0,-1]);
    }
  }
  for(let i=0;i<=7;i++){
    const u=a+.045+i*(w-.09)/7;
    box(k.wood,u-.04,y+.12,c+.002,u+.04,top-.17,e-.002,{shade:.72});
  }
  harvest(k,mesh,69.55,top,z,1);
  harvest(k,mesh,70.32,top,z,0);
  place('village-flour-scale',71.33,top,z,Math.PI-.11,1.12);
  place('village-coffee-mill',74.03,top,z,Math.PI+.06,1.15);
  pitcher(k,mesh,74.76,top,z,k.enamel,.511);
  pitcher(k,mesh,75.36,top,z,k.tileEdge,.69);
  // Wall display. Different shelf heights for bottles and short preserves.
  for(const u of [70.31,72.15,74,75.85,77.69])
    box(k.wood,u-.044,2.14,77.216,u+.044,4.1,77.665,{shade:.61});
  for(const [row,t] of [2.28,2.95,3.51,4.04].entries()){
    box(k.wood,70.23,t,77.19,77.77,t+.067,77.675);
    box(k.brass,70.26,t+.016,77.18,77.74,t+.04,77.2);
    if(row===3)continue;
    for(let i=0;i<28;i++){
      if((i*5+row*3)%11===0)continue;
      const u=70.31+(i+.5)*7.38/28,v=t+.067;
      const mat=[k.wine,k.enamel,k.tileEdge,k.shutter][(Math.floor(i/4)+row)%4];
      const height=(row===0?.441:.31)+.038*Math.cos(i*.55+row);
      const band=(m,profile)=>lathe(m,u,v,77.394,profile,8);
      band(mat,[[0,.091],[.65*height,.091],[.78*height,.064],[height,.056]]);
      band(k.marble,[[.14*height,.095],[.49*height,.095]]);
      band(k.brass,[[height,.062],[height+.032,.062]]);
    }
  }
}

// Ceramic street pots with curved, folded leaves and a few tropical sprays.
// The leaves grow out of the mouth and arch over the rim toward the cobbles.
export function planter(k,{lathe,face,beam},x,y,z){
  const seed=x+z*1.6,glaze=Math.sin(seed)>.42?k.tileEdge:k.shutter;
  const profile=(m,points)=>lathe(m,x,y,z,points,16);
  profile(glaze,[[0,.17],[.05,.194],[.34,.282],[.51,.28],[.62,.219],[.675,.238]]);
  profile(k.marble,[[.291,.275],[.323,.286]]);
  profile(k.enamel,[[.342,.287],[.48,.286]]);
  profile(k.marble,[[.498,.286],[.523,.281]]);
  profile(glaze,[[.641,.237],[.664,.25],[.7,.245]]);
  profile(k.shadow,[[.699,.201],[.705,.201]]);
  for(let i=0;i<32;i++){
    const angle=seed+i*2.4,s=Math.sin(angle),c=Math.cos(angle);
    const p=(r,h,w=0)=>[x+c*r-s*w,y+.705+h,z+s*r+c*w];
    if(i%5===1){
      const r=.175+.09*s,h=.47+.13*Math.cos(i*7+seed);
      beam(k.foliage,p(.045,-.02),p(r,h),.006);
      face(k.tomato,[p(r-.04,h+.035),p(r+.025,h-.017),p(r+.137,h+.094)],[0,1,0]);
      for(const f of [-1,1])face(k.lemon,[p(r,h),p(r+.042,h,.029*f),p(r-.021,h+.149,.061*f)],[c,.1,s]);
    }else{
      const outward=i/32,h=.64-.45*outward+.089*s,r=.134+.287*outward;
      const root=p(.068,-.018),mid=p(.66*r,h*.83),tip=p(r,h-.36*outward**3);
      for(const f of [-1,1]){
        const edge=p(.61*r,h*.74,.069*f);
        const m=i%3?k.leaf:k.foliage;
        face(m,[root,edge,mid],[0,1,0],.64);
        face(m,[mid,edge,tip],[0,1,0],.97+.21*f);
      }
    }
  }
}

// Rings hang from existing guardrails. The fishing net and cork floats
// drape down the river side of the timber sill, outside the landing.
function wharf(k,{beam,face,lathe}){
  for(const [x,y,z,s] of [[37.14,-3.5,80,1],[36,-3.5,98,-1],[73.7,1.5,82,-1]]){
    const ring=(i,j)=>{
      const a=i*Math.PI/16,b=j*Math.PI/4,r=.369+.085*Math.cos(b);
      return [x+r*Math.cos(a),y+.818+r*Math.sin(a),z+s*(.157+.085*Math.sin(b))];
    };
    for(let i=0;i<32;i++)for(let j=0;j<8;j++)
      face((i+1)%8<3?k.marble:k.tomato,[ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1)],
        [Math.cos(i*Math.PI/16)*Math.cos(j*Math.PI/4),Math.sin(i*Math.PI/16)*Math.cos(j*Math.PI/4),s*Math.sin(j*Math.PI/4)]);
    for(const i of [7,9])beam(k.ochre,ring(i,2),[x,1.26+y,z],.019);
  }
  for(const [a,b,z] of [[38.07,43.94,92.08],[32.05,33.94,92.08]]){
    const p=(u,h)=>[a+(b-a)*u,-2.26-.24*Math.abs(Math.sin(u*2*Math.PI))-.98*h,z+.07+.075*Math.sin(h*Math.PI)];
    const n=Math.round((b-a)/.18);
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n;
      beam(k.ochre,p(u,0),p(v,0),.023);
      if(i%2===1){
        const [x,y,Z]=p(u,0);
        lathe(i%4===1?k.marble:k.tileEdge,x,y,Z,[[-.083,.046],[0,.067],[.077,.045]],6);
      }
      for(let j=0;j<5;j++){
        beam(k.shutter,p(u,j/5),p(v,(j+1)/5),.009);
        beam(k.shutter,p(v,j/5),p(u,(j+1)/5),.009);
      }
    }
    for(const u of [0,.5,1])beam(k.ochre,p(u,0),[a+(b-a)*u,-2.27,91.98],.024);
  }
  // Loose gravel gathers along the sheltered rail. The middle of the
  // extraction rectangle stays empty and the pier opening stays clear.
  for(let i=0;i<115;i++){
    const f=.3+.61*Math.sin(i*8)**4,r=.014+.057*Math.sin(i*7.1)**4;
    const x=i%2?43.94-f:32.5+11*Math.abs(Math.sin(i*2.39)),z=i%2?80.4+11*Math.abs(Math.sin(i*5.63)):80+f;
    lathe(i%3?k.limestone:k.darkStone,x,-3.512,z,[[0,r],[.01+r*.25,r*.9],[.014+.4*r,r*.4]],5,i);
  }
}

export function buildProps(G,l,k,mesh){
  const place=catalogue(G,k,mesh);
  let no=0;
  for(const p of l.props){
    if(p.kind==='truck')patrol(k,mesh,p);
    if(p.kind==='pew')pew(k,mesh,p);
    if(p.kind==='counter')counter(k,mesh,place,p);
    if(p.kind==='crate')crate(k,mesh,p);
    if(p.kind==='stall')stall(k,mesh,place,p,no++);
  }
  // Goods stay on the solid cover. Narrow edge planting softens the stone
  // without occupying the through path on either of the stair landings.
  place('coiled-mooring-rope',33.55,-2.36,89.4,.3,1.27);
  place('wicker-fish-trap',34.67,-3.5,96,-1.19);
  place('fishing-net-drying-frame',42.26,-3.5,90.95,Math.PI,.93);
  place('coiled-mooring-rope',38.8,-3.5,91.32,.17,1.6);
  place('harbor-lantern',42.33,-1.34,82.3);
  wharf(k,mesh);
  for(const [x,z] of [[34.1,92.3],[37.9,94.2],[34.1,97.8],[37.9,97.8]]){
    mesh.lathe(k.wood,x,-3.5,z,[[0,.165],[1.53,.165],[1.586,.146]],10);
    for(let i=0;i<5;i++)mesh.lathe(k.ochre,x,-2.58+.055*i,z,[[0,.17],[.022,.197],[.055,.17]],10);
  }
  harvest(k,mesh,13.6,-.68,76.6,0);
  pitcher(k,mesh,73,5.74,48.5,k.tileEdge,.77);
  harvest(k,mesh,65,2.82,66.5,1);
  for(const [x,y,z] of [[15.26,-2,70.62],[26.41,-2,68.68],[6.43,-2,74],[19.47,2.5,49.47],[29.41,2.5,41.6],
    [18.52,8,16.43],[29.42,8,21.66],[58.3,9.5,5.96],[73.07,9.5,18.4],[79.03,8.5,34.96],[88.71,8.5,28.65],
    [80.45,4.5,42.36],[70.5,4.5,49.47],[84.57,1.5,62.53],[67.62,1.5,77.3],[79.76,1.5,78.4]]){
    planter(k,mesh,x,y,z);
  }
}
