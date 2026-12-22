
// Climbing rig, suspension bridge and acoustic runway. The posts, ladder,
// pads and hurdle profiles all follow the native collision placements.
function decorateProvingCanyon(G,layout,art){
  const {T,k,draw,lids,cub,sign,lampSites,note}=art;
  const {beam,polygon}=draw,{sin,cos,PI}=Math,up=[0,1,0];
  const fr=globalThis.CZMapLanguage?.language==='fr';
  function fixture(x,y,z,w=1.36,batch=draw){
    batch.box(k.iron,[x-w/2-.07,y,z-.16],[x+w/2+.07,y+.191,z+.16]);
    batch.box(k.light,[x-w/2,y-.051,z-.124],[x+w/2,y+.045,z+.124]);
    lampSites.push({x,y:y-.24,z});
  }
  const post=(x,z,y,Y,metal=k.steel,w=.13)=>beam(metal,[x,y,z],[x,Y,z],w);
  function stripe(m,x,y,z,w,d,t=1){
    polygon(m,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],up,t);
  }
  provingRelayTower(art,fr);
  provingCanyonBanks(art);
  // Channel flanges and splice plates follow the actual stringer grade.
  // No supports extend below the existing incline or across the walking line.
  for(const f of layout.ramps.filter(f=>f.zone==='canyon'&&f.finish!=='concrete')){
    for(const x of [f.x0,f.x1]){
      const {slab,len}=art.frame([x,f.ya,f.z0],[x,f.yb,f.z1]);
      slab(k.iron,0,len,-.218,-.179,-.081,.081);
      slab(k.steel,0,len,-.045,-.011,-.069,.069,1.34);
      const n=Math.ceil(len/1.74);
      for(let j=1;j<n;j++){
        const u=j*len/n;
        slab(k.steel,u-.092,u+.092,-.18,-.043,-.049,.049,1.23);
        for(const t of [-.05,.05])slab(k.iron,u+t-.016,u+t+.016,-.125,-.092,-.059,.059);
      }
    }
    // Thin cover strips stay flush under the slab. Deep diagonal webs
    // would catch the player where the flight approaches the ground.
    const {slab,len}=art.frame([f.x0,f.ya,f.z0],[f.x0,f.yb,f.z1]);
    const width=f.x1-f.x0;
    for(const t of [.19,width/2,width-.19])
      slab(k.iron,0,len,-.247,-.219,t-.061,t+.061);
    for(let i=0;i<5;i++){
      const u=len*(i+.5)/5;
      slab(k.steel,u-.053,u+.053,-.258,-.235,.057,width-.057,1.26);
      for(const t of [.19,width-.19])slab(k.iron,u-.032,u+.032,-.268,-.252,t-.081,t+.081);
    }
  }
  // The lower section stays open under both staging platforms. Cross
  // members sit above overhead clearance, with a separate central ladder bay.
  for(const {position:[x,y,z],size:[,h]} of layout.props.filter(p=>p.kind==='post'&&p.zone==='canyon')){
    cub(k.concrete,x,y,z,.48,.21,.48);
    cub(k.iron,x,y+.21,z,.44,.069,.44);
    for(const s of [-1,1])for(const t of [-1,1])
      cub(k.steel,x+s*.156,y+.279,z+t*.156,.063,.048,.063,1.41);
    for(const v of [-3.61,-1.44,-.58,...(h>5?[.11,2.72,4.38,5.93]:[])])
      cub(k.iron,x,v,z,.311,.126,.311);
    cub(k.yellow,x,-3.39,z,.25,.37,.25);
    for(const dz of [-.121,.121])cub(k.steel,x,y+.28,z+dz,.302,h-.52,.046,1.24);
  }
  for(const [x,X] of [[16.18,21.82],[46.18,49.82]]){
    const levels=x<30?[0,6.5]:[0];
    for(const y of levels){
      for(const z of [84.2,87.8]){
        beam(k.iron,[x,y-.33,z],[X,y-.33,z],.167,.22);
        // Keep the rungs and dismount free of a horizontal crossbar.
        if(x<30&&z<85)continue;
        for(const s of [x,X]){
          const delta=s===x?1:-1;
          beam(k.steel,[s,y-1.39,z],[s+delta*1.31,y-.386,z],.119,.16);
        }
      }
      for(const u of [x,X]){
        beam(k.iron,[u,y-.33,84.16],[u,y-.33,87.83],.17,.22);
        const bottom=y===0?-1.46:2.81;
        for(const z of [84.2,87.8])beam(k.steel,[u,bottom,z],[u,y-.405,172-z],.13);
        beam(k.steel,[u,bottom,84.2],[u,bottom,87.8],.14);
      }
      cub(k.steel,(x+X)/2,y-.259,86,X-x,.067,.34);
      fixture((x+X)/2,y-.455,86);
      note('braced-platform');
    }
  }
  // The switchback landing hangs from a truss on each side, leaving the
  // shared passage below the stair unobstructed.
  for(const x of [16.14,21.86]){
    for(const h of [6.28,7.57])beam(k.steel,[x,h,87.77],[x,h,98.82],.146,.157);
    post(x,87.8,6.19,7.66);post(x,98.8,3.04,7.66);
    for(let i=0;i<8;i++){
      const z=87.8+i*1.375;
      beam(k.iron,[x,i%2?6.33:7.52,z],[x,i%2?7.52:6.33,z+1.375],.082);
    }
    post(x,96.09,3.07,6.27,k.steel,.145);
    beam(k.steel,[x,3.23,98.78],[x,6.22,96.11],.143);
    for(const z of [96.09,98.81])cub(k.yellow,x,3.36,z,.184,.35,.187);
    beam(k.steel,[x,2.91,96],[x,2.91,98.83],.14,.19);
  }
  for(const z of [96.09,98.81])beam(k.iron,[16.14,2.91,z],[21.86,2.91,z],.16,.214);
  fixture(19,2.62,98.82);
  const ladder=layout.ladders[0].bounds;
  const [a,b,z]=ladder.min,[A,B]=ladder.max,x=(a+A)/2;
  for(const u of [a,A]){
    post(u,z,b,B+.94,k.yellow,.094);
    for(const y of [b+.24,-.28,3.25,B-.25]){
      const t=u<x?16.18:21.82;
      beam(k.iron,[u,y,z+.084],[t,y,84.18],.108,.124);
      cub(k.steel,u,y-.099,z,.144,.195,.193);
    }
    beam(k.yellow,[u,B+.91,z],[u,B+.91,z+.37],.084);
    post(u,z+.37,B,B+.91,k.yellow,.084);
  }
  const n=Math.ceil((B-b)/.307);
  for(let j=1;j<=n;j++){
    const y=b+(B-b)*j/n-.051;
    cub(k.steel,x,y,z,A-a,.049,.082,1.59);
    if(j%3===0)cub(k.yellow,x,y,z-.046,.41,.037,.017);
  }
  cub(k.iron,17.13,1.2,84,1.72,.47,.101);
  sign(fr?'ÉCHELLE':'LADDER',[17.13,1.435,83.94],PI,1.65,.41);
  note('climbing-ladder');

  // Individual slats rest on three stringers. All ropes hang from the two
  // end frames, with a nearly level hand line at the real rail height.
  const f=layout.floors.find(f=>f.id==='rope-bridge'),span=f.x1-f.x0,mid=(f.z0+f.z1)/2;
  const count=Math.round(span/.285),step=span/count;
  for(let i=0;i<count;i++){
    const x=f.x0+(i+.5)*step;
    const wood=i%5===0?k.ply:k.wood;
    cub(wood,x,.002,mid,step-.013,.031,2.55+.047*sin(5.622*i),.84+.259*cos(i*27.1)**2);
    for(const s of [-1,1]){
      cub(k.iron,x,.033,mid+s*1.077,.052,.009,.055);
      if(i%3===0)cub(k.steel,x,-.112,mid+s*1.21,.074,.153,.141);
    }
  }
  for(const d of [-1.07,0,1.07])beam(k.wood,[f.x0,-.146,mid+d],[f.x1,-.146,mid+d],.15,.123);
  for(const z of [f.z0,f.z1]){
    const cat=t=>1.3+2.02*(2*t-1)**2;
    for(const x of [f.x0,f.x1]){
      post(x,z,-.27,3.45,k.wood,.185);
      for(const h of [.113,1.04,3.24])cub(k.iron,x,h,z,.224,.158,.224);
      cub(k.yellow,x,3.405,z,.207,.139,.207);
      for(const s of [-1,1]){
        cub(k.iron,x+s*.101,.14,z,.027,.94,.152);
        for(const h of [.23,.42,.89,1.09,3.33])cub(k.steel,x+s*.12,h,z,.039,.064,.064,1.7);
      }
      for(let j=0;j<5;j++)cub(k.ply,x,2.07+.043*j,z,.21,.036,.21,.82+j*.084);
    }
    for(let i=0;i<24;i++){
      const x=f.x0+i,t=i/24,T=(i+1)/24;
      beam(k.wood,[x,cat(t),z],[x+1,cat(T),z],.086);
      for(const h of [.56,1.085]){
        beam(k.ply,[x,h,z],[x+.5,h-.043,z],.043);
        beam(k.ply,[x+.5,h-.043,z],[x+1,h,z],.043);
      }
      if(i>0){
        post(x,z,.01,cat(t),k.wood,.048);
        for(const h of [.06,1.05,cat(t)-.04]){
          cub(k.ply,x,h,z,.092,.092,.091);
          cub(k.iron,x,h+.024,z,.103,.034,.102);
        }
        if(i%3===0)cub(k.cyan,x,1.15,z,.061,.086,.061);
      }
      // The cable tray and paired diagonal stays brace the plank ends.
      beam(k.steel,[x,-.18,z],[x+.5,-.421,z],.048);
      beam(k.steel,[x+.5,-.421,z],[x+1,-.18,z],.048);
    }
    beam(k.iron,[f.x0,-.19,z],[f.x1,-.19,z],.061);
    beam(k.iron,[f.x0,-.421,z],[f.x1,-.421,z],.064);
  }
  for(const x of [f.x0,f.x1]){
    cub(k.wood,x,3.11,mid,.23,.163,2.83);
    cub(k.iron,x,2.93,mid,.302,.191,1.63);
    cub(k.light,x,2.89,mid,.214,.064,1.5);
    lampSites.push({x,y:2.69,z:mid});
    for(const s of [-1,1])beam(k.wood,[x,2.44,mid+s*1.25],[x,3.14,mid+s*.72],.109);
    cub(k.steel,x,3.27,mid,.146,.47,2.42);
    for(const s of [-1,1]){
      cub(k.red,x,3.32,mid+s*1.094,.157,.34,.15);
      sign('05   /   CANYON',[x+s*.081,3.503,mid],s*PI/2,1.93,.37,'#ffdb97');
    }
  }
  for(const x of [28,34,40]){
    cub(k.steel,x,-.25,mid,.235,.13,2.51);
    fixture(x,-.436,mid,1.08);
  }
  note('suspended-boardwalk');

  // Fastened practice panels and knotted webbing against the north
  // retaining wall. These are flush, non-playable parts of the wall.
  const holdGeo=new T.IcosahedronGeometry(1,0),hold=new T.Mesh(holdGeo,k.yellow);
  for(const centre of [27,40]){
    for(const sign of [-1,1])cub(k.ply,centre+1.19*sign,-3.6,76.255,2.363,3.281,.079,1.03);
    for(const x of [centre-2.41,centre,centre+2.41])cub(k.iron,x,-3.62,76.291,.061,3.31,.068);
    for(let i=0;i<28;i++){
      const x=centre+(i%7-3)*.604+.19*sin(i*19.21);
      const y=-3.29+Math.floor(i/7)*.756+.215*cos(i*7.71);
      hold.material=[k.red,k.yellow,k.cyan,k.iron][(i+centre)%4];
      hold.position.set(x,y,76.32);hold.rotation.z=i*2.1;
      hold.scale.set(.11+.084*sin(i*17)**2,.094,.12);
      draw.model(hold);
      cub(k.black,x,y-.018,76.419,.029,.03,.026);
    }
    note('climbing-panel');
  }
  holdGeo.dispose();
  for(const x of [30,36,43,45]){
    cub(k.steel,x,-3.65,76.315,.124,3.55,.12);
    cub(k.yellow,x,-.305,76.32,.19,.113,.18);
  }
  for(const x of [30,43]){
    const X=x===30?36:45;
    for(const y of [-3.48,-.317])beam(k.steel,[x,y,76.33],[X,y,76.33],.063);
    for(let u=x+.25;u<X;u+=.5){
      post(u,76.36,-3.51,-.29,k.wood,.042);
      for(let i=1;i<8;i++)cub(k.ply,u,-3.51+i*.395,76.36,.085,.073,.087);
    }
    for(let i=1;i<8;i++)beam(k.wood,[x,-3.48+i*.395,76.366],[X,-3.48+i*.395,76.366],.037);
  }
  for(const x of [23,33,46]){
    cub(k.steel,x,-.76,76.321,1.68,.26,.304);
    fixture(x,-.77,76.561);
  }
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(kind!=='hurdle')continue;
    const n=Math.ceil(h/.22);
    for(let j=0;j<n;j++)cub(k.ply,x,y+h*j/n,z,w,h/n-.008,d,.81+.21*cos(j)**2);
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        cub(k.steel,x+s*(w/2-.032),y,z+t*(d/2-.062),.092,h,.159);
        for(const v of [.087,h-.097])cub(k.black,x+s*w/2,y+v,z+t*(d/2-.062),.057,.043,.044);
      }
      cub(k.yellow,x+s*(w/2-.039),y+h,z,.095,.012,d);
      const label=Math.round(h*100)+' cm';
      cub(k.iron,x,y+h*.52-.187,z+s*d/2,1.041,.365,.083);
      sign(label,[x,y+h*.52,z+s*(d/2+.047)],s>0?0:PI,.97,.31,'#ffdc88');
    }
    note('timber-hurdle');
  }

  // Four adjacent, flush pads share their extent with the footstep queries.
  const pads=layout.floors.filter(f=>f.id.startsWith('test-'));
  for(const [i,pad] of pads.entries()){
    const {x0,x1,z0,z1,ya:y}=pad,x=(x0+x1)/2;
    for(const z of [z0,z1]){
      cub(k.iron,x,y+.001,z,8.992,.038,.194);
      stripe(k.yellow,x,y+.04,z,8.93,.034);
      for(let j=0;j<9;j++)stripe(k.white,x0+.5+j,y+.042,z,.078,.153);
    }
    for(const x of [x0+.058,x1-.058])cub(k.steel,x,y+.002,105.5,.111,.027,4.83);
    if(i===1)for(let j=0;j<29;j++){
      const step=8.77/29,u=x0+.115+step*(j+.5);
      cub(k.wood,u,y+.002,105.5,step-.012,.028,4.797,.95+.44*sin(j*24.93)**2);
      for(const z of [103.28,107.72])cub(k.steel,u,y+.03,z,.049,.008,.049);
    }
    if(i===2){
      stripe(k.iron,x,y+.005,105.5,8.74,4.79,.62);
      for(let j=0;j<81;j++)stripe(k.steel,x0+.18+j*.108,y+.019,105.5,.047,4.79,1.54);
      for(let j=0;j<28;j++)stripe(k.steel,x,y+.016,103.19+j*.17,8.74,.021,1.23);
      for(let j=0;j<6;j++)cub(k.grate,x0+.15+j*1.74,y+.02,105.5,.123,.024,4.79);
    }
    // Acoustic sign and spill belong to the removable south wall.
    for(const t of [-1,1]){
      lids.beam(k.steel,[x+t*3.88,-3.64,111.748],[x+t*3.88,.93,111.748],.138);
      lids.box(k.yellow,[x+t*3.88-.087,-2.33,111.62],[x+t*3.88+.087,-1.67,111.74]);
    }
    lids.box(k.steel,[x-1.28,-.71,111.33],[x+1.28,-.452,111.8]);
    fixture(x,-.736,111.34,2.36,lids);
  }
  provingPadSigns(T,k,lids,pads,fr,draw);
  // Water detail is local. Preserve the plaster's shared normal texture.
  provingTrough(T,k,draw,art,pads[3]);
}

// A relay mast and a bank of floodlights are bolted to the two outside
// corners of the tower. Keep the equipment west of the deck and the north
// ladder opening clear from floor to summit.
function provingRelayTower({k,cub,draw,sign,note,lampSites},fr){
  const {beam}=draw;
  for(const z of [84.2,87.8]){
    cub(k.iron,15.97,5.86,z,.34,.78,.34);
    for(const y of [6.03,6.41])cub(k.steel,15.94,y,z,.49,.078,.413);
    for(let j=0;j<4;j++)cub(j%2?k.white:k.red,15.9,6.6+j*.86,z,.184,.86,.184);
    beam(k.steel,[15.9,8.17,z],[15.9,9.61,z+(z<86?1:-1)],.092);
  }
  for(const y of [9.61,10.04])beam(k.iron,[15.9,y,84.04],[15.9,y,87.96],.102);
  for(let j=0;j<5;j++){
    const z=84.62+j*.69;
    cub(k.steel,15.97,9.51,z,.284,.64,.633);
    cub(k.iron,16.127,9.55,z,.077,.556,.545);
    for(const t of [-1,1])cub(k.light,16.179,9.626,z+t*.113,.057,.398,.17);
    cub(k.iron,16.121,10.103,z,.421,.064,.61);
  }
  lampSites.push({x:16.69,y:9.55,z:86,tint:[.64,.79,1],radius:2.4});
  for(let j=0;j<7;j++){
    const y=10+j*.64,m=j%4<2?k.red:k.white;
    const pair=i=>[15.9,10+i*.64,84.2+.81-i*.081];
    cub(m,15.9,y,84.2,.093,.64,.093);
    beam(m,pair(j),pair(j+1),.093);
    beam(m,[15.9,y,84.2],pair(j+1),.05);
    beam(m,[15.9,y,84.2],pair(j),.05);
  }
  cub(k.iron,15.9,14.47,84.32,.26,.186,.39);
  cub(k.red,15.9,14.64,84.32,.2,.224,.2);
  cub(k.light,15.9,14.7,84.32,.217,.089,.218);
  for(const y of [11.6,12.22]){
    cub(k.steel,15.9,y,84.04,.068,.058,.43);
    for(let j=0;j<4;j++)cub(k.white,15.9+(j-1.5)*.27,y,83.83,.045,.037,.18+.038*j);
    cub(k.steel,15.9,y,83.83,.9,.037,.042);
  }
  // The fascia sits on the closed edge of the top deck. Its lower lip
  // clears the bridge's timber lintel, leaving a full view from the summit.
  cub(k.iron,22.02,4.87,86,.118,1.42,3.826);
  cub(k.red,22.087,4.95,86,.028,1.27,3.68);
  sign(fr?'+  6,50  m':'+  6.50  m',[22.113,5.56,86],Math.PI/2,3.43,.82,'#fff3d6','#ac422b');
  for(const z of [84.3,87.7]){
    cub(k.steel,22.09,4.89,z,.074,1.43,.09);
    for(const y of [5.02,6.171])cub(k.white,22.13,y,z,.037,.053,.055);
  }
  note('relay-tower');
}

function provingCanyonBanks({T,k,cub,draw,lids,note,lampSites}){
  // Armoured service chase just below the retaining wall cap. Anchor ends
  // stop at the portal from the rotunda, which meets the steps on the east.
  for(const [x,s] of [[14,1],[58,-1]]){
    for(const h of [.53,.715])cub(h>.6?k.steel:k.iron,x+s*.26,h,94.97,.091,.085,33.54);
    for(const z of [78.44,82.95,87.46,91.97,96.48,101,110]){
      cub(k.steel,x+s*.216,-3.65,z,.129,4.61,.182);
      cub(k.iron,x+s*.28,-3.28,z,.035,3.67,.082);
      cub(k.yellow,x+s*.302,-2.61,z,.035,.417,.119);
      for(const h of [-3.48,.45])cub(k.iron,x+s*.26,h,z,.161,.405,.246);
    }
    for(const z of [87.46,96.48,105.5]){
      cub(k.steel,x+s*.351,.6,z,.31,.248,2.33);
      cub(k.light,x+s*.39,.54,z,.198,.077,2.08);
      lampSites.push({x:x+s*.86,y:.09,z,radius:1.68});
    }
  }
  // Gravel, rock chips and small clumps of bent fescue concentrate along
  // sheltered wall toes. Keep the acoustic strip and ladder approach bare.
  const grass=new T.MeshLambertMaterial({name:'proving-fescue',color:0x7c854a,
    vertexColors:true,side:T.DoubleSide});
  let seed=831;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function verge(batch,x,z){
    const {polygon}=batch;
    for(let i=0;i<5;i++){
      const a=random()*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r=.041+.104*random();
      const bx=x+c*.15,bz=z+s*.15,h=r*(.18+.31*random());
      const p=(u,v,dy)=>[bx+r*(c*u-s*v),-4+dy,bz+r*(s*u+c*v)];
      const edge=[p(-.86,-.33,-.006),p(.81,-.63,-.006),p(1,.22,-.006),p(-.23,.69,-.006)];
      const top=p(.09,-.17,h);
      const shade=.49+.74*random(),m=i%3?k.darkStone:k.gravel;
      for(let j=0;j<4;j++)polygon(m,[edge[j],top,edge[(j+1)%4]],[0,1,0],shade);
    }
    for(let i=0;i<17;i++){
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a),h=.064+.26*random();
      const bx=x+c*.074*random(),bz=z+s*.074*random();
      polygon(grass,[[bx+.017*s,-4.009,bz-.017*c],[bx-.017*s,-4.009,bz+.017*c],
        [bx+h*c*.54,-4+h,bz+h*s*.54]],[c,1,s],.53+.89*random());
    }
  }
  for(let j=0;j<9;j++){
    const z=77.4+j*3.73+random()*2.35;
    const x=15.31+j*4.62+random()*2.76;
    for(let i=0,n=1+Math.floor(4*random());i<n;i++){
      verge(draw,14.54+random()*.47,z+random()*1.36);
      verge(draw,57.46-random()*.28,z+random()*1.16);
      verge(lids,x+random()*1.53,111.42-random()*.47);
      if(x>21&&x<46)verge(draw,x+random()*1.53,76.55+random()*.43);
    }
  }
  note('retaining-bank');
}

function provingPadSigns(T,k,lids,pads,fr,draw){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const c=sheet.getContext('2d');
  const names=fr?['BÉTON','BOIS','ACIER','EAU']:['CONCRETE','TIMBER','STEEL','WATER'];
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'proving-acoustic-samples',map,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.43,roughness:.54});
  for(const [i,{x0,x1}] of pads.entries()){
    const x=(x0+x1)/2,y=128*i;
    c.fillStyle='#172735';c.fillRect(0,y,1024,128);
    c.fillStyle='#eabb53';c.fillRect(10,y+10,136,108);
    c.font='bold 84px Arial';c.fillStyle='#1b2936';c.fillText('0'+(i+1),27,y+95);
    c.fillStyle='#faf9ea';c.fillText(names[i],188,y+95,502);
    c.fillStyle='#53dbdd';
    for(let j=0;j<36;j++){
      const h=4+74*Math.abs(Math.sin(j*.32+i)*Math.cos(j*1.29));
      c.fillRect(740+7*j,y+64-h*.5,4,h);
    }
    lids.box(k.iron,[x-3.25,-2.34,111.65],[x+3.25,-1.39,111.81]);
    const lo=1-(y+125)/1024,hi=1-(y+3)/1024;
    lids.polygon(mat,[[x+3.19,-2.26,111.63],[x-3.19,-2.26,111.63],
      [x-3.19,-1.47,111.63],[x+3.19,-1.47,111.63]],[0,0,-1],1,[[0,lo],[1,lo],[1,hi],[0,hi]]);
  }
  // A screen-printed alpine profile and waveform identify both ends of the
  // strip. The lower half of the four material labels' atlas is one panel.
  c.save();c.translate(0,512);
  c.fillStyle='#192e39';c.fillRect(0,0,1024,512);
  for(let j=0;j<3;j++){
    c.fillStyle=['#386371','#29505b','#203c49'][j];
    c.beginPath();c.moveTo(0,512);
    for(let x=0;x<=1024;x+=4){
      const h=168+j*86+57*Math.sin(x*.017+j*1.6)+20*Math.sin(x*.063+3*j)+6*Math.cos(x*.41);
      c.lineTo(x,h);
    }
    c.lineTo(1024,512);c.fill();
  }
  c.fillStyle='#d26036';c.fillRect(0,0,350,512);
  c.fillStyle='#ffefd8';c.font='900 259px Arial';c.fillText('05',28,342,296);
  c.fillStyle='#fff5dc';c.font='900 127px Arial';c.fillText('CANYON',393,220,593);
  c.font='bold 44px Arial';c.fillText(fr?'ESSAIS ACOUSTIQUES':'ACOUSTIC TESTS',404,295,565);
  for(let j=0;j<72;j++){
    const h=12+118*Math.abs(Math.cos(j*.13)*Math.sin(j*.82));
    c.fillStyle=j%6?'#6ad3d4':'#f4df98';c.fillRect(401+j*8,395-h*.5,4,h);
  }
  c.strokeStyle='#edd7ad';c.lineWidth=4;c.strokeRect(18,18,988,476);c.restore();
  for(const [x,s,z] of [[14,1,105.5],[58,-1,105.5]]){
    const p=(u,y)=>[x+s*.269,y,z-s*u];
    draw.box(k.iron,[x+s*.206-.054,-3.11,z-3.27],[x+s*.206+.054,.21,z+3.27]);
    draw.polygon(mat,[p(-3.2,-3.05),p(3.2,-3.05),p(3.2,.15),p(-3.2,.15)],
      [s,0,0],1,[[.003,.003],[.997,.003],[.997,.497],[.003,.497]]);
  }
}

function provingTrough(T,k,draw,art,pad){
  const t={value:0},x=(pad.x0+pad.x1)/2,z=(pad.z0+pad.z1)/2;
  const water=k.water,foam=k.foam;
  water.normalMap=water.normalMap.clone();
  water.normalScale.set(.43,.43);water.color.setHex(0x3a7076);
  water.customProgramCacheKey=()=>'proving-trough-2';
  water.onBeforeCompile=s=>{
    s.uniforms.uCanyonSeconds=t;
    s.vertexShader='varying vec2 troughPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntroughPos=position.xz;');
    s.fragmentShader='varying vec2 troughPos;uniform float uCanyonSeconds;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 d=troughPos-vec2(${x.toFixed(3)},${z.toFixed(3)});
      float r=length(d);
      vec2 chop=sin(d.xy*vec2(17.,23.)+d.yx*vec2(8.,-12.)+uCanyonSeconds*vec2(1.8,-2.3));
      float phase=r*21.-uCanyonSeconds*7.+dot(chop,vec2(.28,.44));
      float spread=exp(-r*1.17)*(1.-smoothstep(.78,2.9,fwidth(phase)));
      float crest=spread*pow(.5+.5*cos(phase),6.);
      vec2 edge=vec2(4.5,2.5)-abs(d+chop*.014);
      diffuseColor.rgb*=mix(.52,1.,smoothstep(.025,.39,min(edge.x,edge.y)));
      diffuseColor.rgb+=vec3(.31,.49,.44)*crest;
      // Break up the reflected skyline on the advancing wavefront.
      vec2 canyonSlope=d/max(.09,r)*sin(phase)*spread*.24+.016*chop;`)
      .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(canyonSlope.x,0.,canyonSlope.y));`);
  };
  foam.customProgramCacheKey=()=>'proving-spray-1';
  foam.onBeforeCompile=s=>{
    s.uniforms.uCanyonSeconds=t;
    s.vertexShader='uniform float uCanyonSeconds;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float a=fract(uv.x+uCanyonSeconds*(1.37+uv.y*.78));
      transformed.xz+=vec2(cos(uv.x*293.),sin(uv.x*293.))*(.14+.57*uv.y)*a;
      transformed.y+=(.12+.69*pow(1.-uv.y,2.))*4.*a*(1.-a);`);
  };
  // A small spray of parabolic droplets above a recirculating grate.
  const points=[[1,0,0],[0,1.8,0],[-1,0,0],[0,-1.8,0],[0,0,1],[0,0,-1]];
  for(let j=0;j<137;j++){
    const r=.009+.016*Math.sin(19*j)**2,uv=[j/137,Math.sin(j*2.399)**2];
    for(let i=0;i<4;i++)for(const end of [4,5]){
      const tri=[i,(i+1)%4,end].map(n=>[x+points[n][0]*r,pad.ya+.018+points[n][1]*r,z+points[n][2]*r]);
      draw.polygon(foam,tri,[0,0,end===4?1:-1],1,[uv,uv,uv]);
    }
  }
  art.updateCanyon=dt=>{
    t.value+=Number.isFinite(dt)?dt:0;
    water.normalMap.offset.set(t.value*.024,t.value*.037);
  };
}

export { decorateProvingCanyon };
