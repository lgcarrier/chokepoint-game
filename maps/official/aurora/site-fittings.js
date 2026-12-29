// Shallow wall-mounted displays and service hatches. The depth of the
// backing includes the existing panel joints and coloured conduit stripe.
function instrumentation(k,{box},plate) {
  const {steel,dark,enamel,teal,glow,brass}=k;
  function wall(x,z,nx,nz){
    const at=(a,y,d)=>[x+nz*a+nx*d,y,z-nx*a+nz*d];
    const block=(mat,a,b,y,Y,d,D)=>{
      const p=at(a,y,d),q=at(b,Y,D);
      box(mat,Math.min(p[0],q[0]),y,Math.min(p[2],q[2]),Math.max(p[0],q[0]),Y,Math.max(p[2],q[2]));
    };
    const insert=(id,a,y,w,h,d)=>plate(id,...at(a,y,d),nx,nz,w,h);
    function screen(id,y,w,h,warm=false){
      const a=w/2,b=h/2;
      block(dark,-a-.085,a+.085,y-b-.085,y+b+.085,-.006,.082);
      block(steel,-a-.03,a+.03,y-b-.035,y+b+.035,.081,.093);
      insert(id,0,y,w,h,.098);
      for(const s of [-1,1]){
        block(warm?brass:teal,s*a-.061,s*a+.061,y-b-.039,y+b+.039,.082,.12);
        block(warm?k.warm:glow,s*a-.021,s*a+.021,y-b*.88,y+b*.88,.115,.125);
      }
      block(dark,-a*.62,a*.62,y-b-.163,y-b-.082,.035,.121);
      block(warm?brass:k.ice,-a*.56,a*.56,y-b-.142,y-b-.105,.118,.124);
    }
    function hatch(warm=false,y=3.2,monitor=false){
      block(dark,-.815,.815,y-1.146,y+1.18,-.004,.069);
      block(warm?steel:enamel,-.774,.774,y-1.103,y+1.142,.062,.083);
      block(warm?brass:teal,-.773,.773,y+.815,y+.928,.079,.096);
      insert(monitor?'bay1':warm?'filter':'chiller',0,y+.204,1.324,1.05,.09);
      insert('night',0,y-.724,1.32,.554,.09);
      if(!monitor&&!warm)for(let j=0;j<5;j++){
        const v=y+.604-j*.202;
        block(steel,-.391,.084,v-.016,v+.023,.089,.121);
      }
      if(warm)insert('stripe',0,y+.87,1.51,.093,.101);
      for(const s of [-1,1]){
        block(steel,s*.619-.103,s*.619+.103,y+.977,y+1.053,.08,.102);
        block(warm?k.warm:glow,s*.619-.058,s*.619+.058,y+1.009,y+1.035,.1,.107);
      }
    }
    return {screen,hatch};
  }
  // Cryo dome. The ice cap section sits below the three return grilles.
  wall(10.24,23.76,1,0).screen('survey',3.29,5.85,1.94);
  for(const z of [19.64,27.83,32.34,34.08,35.82,37.56])wall(10.24,z,1,0).hatch(false,3.2,z===35.82);
  wall(12.56,29.4,0,1).screen('zone0',3.45,3.78,1.41);
  wall(19.8,39.46,-1,0).screen('B',3.42,3.15,1.52);
  wall(19.5,18,0,1).screen('A',3.35,2.63,1.41);
  wall(21.64,29.2,0,-1).screen('B',3.38,3.67,1.78);
  wall(22.41,29.4,0,1).screen('lift',3.86,3.65,.92);
  wall(20,31.53,1,0).hatch(false,3.2,true);
  wall(23.2,42,0,-1).screen('zone0',4.71,4.26,1.61);
  wall(31.9,18,0,1).screen('survey',4.74,5.44,1.81);
  for(const x of [11.71,13.5])wall(x,29.2,0,-1).hatch();
  for(const x of [27.3,29.1,30.9,32.7])wall(x,42,0,-1).hatch();
  for(const [x,z,nx] of [[20,38.36,1],[20,40.2,1],[35.76,27.38,-1],[35.76,29.22,-1]])
    wall(x,z,nx,0).hatch();
  // Geothermal returns line the wall behind the turbines. A larger
  // schematic faces the stairs so it reads from the bridge landing.
  wall(75.69,16,0,1).screen('zone1',5.02,3.96,1.49,true);
  wall(73.8,42,0,-1).screen('exchange',4.45,5.62,2.8,true);
  wall(91.76,29.41,-1,0).screen('zone1',4.59,4.51,1.7,true);
  wall(64.24,30.08,1,0).screen('zone1',4.46,4.36,1.64,true);
  for(const x of [67.81,69.59,71.37,80.47,82.25,84.03,87.94,89.72])wall(x,16,0,1).hatch(true);
  for(const x of [67.48,69.3,86,87.82,89.64])wall(x,42,0,-1).hatch(true);
  for(const z of [20.15,21.91,25.45,27.21,31.61,33.37,37.72,39.48])wall(91.76,z,-1,0).hatch(true);
}

// Fit recessed louvers into the broad flat sides of each stair landing.
// The clear doorway and the slope of the inner rail are left untouched.
function landings(k,{box,beam},plate){
  for(const [x,z,nx,nz,width] of [[27.8,35,-1,0,2.95],[29.7,36.9,0,1,2.96],
    [33.62,33.1,0,-1,3.7],[33.62,36.9,0,1,3.7],[66.78,33.1,0,-1,4.29],[66.78,36.9,0,1,4.29]]){
    const at=(u,y,d)=>[x+nx*d+nz*u,y,z+nz*d-nx*u];
    const w=width/2,lab=x<36;
    beam(k.trim,at(-w,2.648,.014),at(w,2.648,.014),.039,.437);
    plate('night',...at(0,2.648,.059),nx,nz,width-.102,.763);
    for(const u of [-w*.5,0,w*.5])beam(k.steel,at(u,2.238,.075),at(u,3.062,.075),.028);
    beam(lab?k.ice:k.orange,at(-w,3.238,.022),at(w,3.238,.022),.032,.054);
  }
  // Reinforce the tall exposed stringer skins below the yellow railing.
  for(const z of [33.1,36.9]){
    const back=z<35?z-.013:z+.013;
    for(const [x,h] of [[31.63,3.99],[35.58,5.27],[64.48,5.21],[69.2,3.49]]){
      box(k.hull,x-.057,1.85,back-.035,x+.057,h,back+.035);
      box(k.steel,x-.09,1.86,back-.047,x+.09,2.07,back+.047);
    }
  }
}

// The bridge crane parks between the first two rows of pendant lights.
// Its block is raised above the clear aisle between the two steam chests.
function gantry({steel,dark,brass,orange,warm},{box,beam},plate){
  const x=75.95,z=22.8;
  for(const a of [65.32,88.68]){
    box(steel,a-.15,7.31,16.7,a+.15,7.58,29.45);
    box(dark,a-.21,7.265,16.66,a+.21,7.35,29.48);
    for(const b of [17.2,22.8,28.4]){
      box(steel,a-.084,7.54,b-.14,a+.084,7.92,b+.14);
      box(brass,a-.212,7.36,b-.155,a+.212,7.505,b+.155);
    }
    box(dark,a-.33,6.77,z-1.11,a+.33,7.24,z+1.11);
    for(const s of [-1,1]){
      const b=z+s*.842;
      beam(steel,[a-.39,7.07,b],[a+.39,7.07,b],.199,.199,12);
      box(orange,a-.21,6.62,b-.11,a+.21,6.81,b+.11);
      box(warm,a-.141,6.578,b-.075,a+.141,6.623,b+.075);
    }
  }
  box(brass,65.1,6.26,z-.34,88.9,7.04,z+.34);
  for(const y of [6.23,7.04])box(dark,65.04,y,z-.438,88.96,y+.078,z+.438);
  for(const s of [-1,1]){
    const a=z+s*.347;
    for(const i of [66,68,70,72,74,78,80,82,84,86,88]){
      box(brass,i-.051,6.306,a-.067,i+.051,7.03,a+.067);
      for(const y of [6.405,6.926])box(dark,i-.025,y,a-.074,i+.025,y+.043,a+.074);
    }
    for(const u of [67,69,85,87])plate('stripe',u,6.669,a,0,s,1.83,.48);
    box(dark,x-.984,6.012,a-.178,x+.984,7.23,a+.178);
    plate('hoist',x,6.668,a+s*.184,0,s,1.84,.511);
    for(const u of [x-.688,x+.688]){
      box(orange,u-.18,6.113,a-.187,u+.18,6.251,a+.187);
      box(warm,u-.12,6.156,a-.193,u+.12,6.224,a+.193);
    }
    // Insulated bus bars feed the traversing motor from both ends.
    for(const [lo,hi] of [[70,75],[76.9,84]]){
      for(const y of [6.56,6.787]){
        const b=z+s*.464;
        beam(steel,[lo,y,b],[hi,y,b],.041,.041,8);
        for(let u=lo;u<=hi;u+=2)box(dark,u-.057,y-.069,b-.146,u+.057,y+.069,b+.146);
      }
    }
    const cable=z+s*.18;
    for(const u of [x-.201,x+.201])beam(dark,[u,6.16,cable],[u,5.47,cable],.022);
  }
  box(dark,x-.86,5.961,z-.39,x+.86,6.27,z+.39);
  box(brass,x-.319,5.33,z-.246,x+.319,5.61,z+.246);
  beam(steel,[x,5.46,z-.282],[x,5.46,z+.282],.102,.102,10);
  const hook=[[0,5.36],[0,5.22],[-.119,5.12],[-.108,4.98],[.032,4.94],[.157,5.04],[.157,5.149]];
  for(let i=1;i<hook.length;i++){
    const at=([dx,y])=>[x+dx,y,z];
    beam(dark,at(hook[i-1]),at(hook[i]),.042,.042,6);
  }
}

export function siteFittings(k,mesh,plate){
  instrumentation(k,mesh,plate);
  landings(k,mesh,plate);
  gantry(k,mesh,plate);
}
