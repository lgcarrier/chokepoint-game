// The stair trim and the directional plaques follow the three real landings.
// Local U runs to the right as seen from the room, D points into the room.
function landing({box,face,beam},x,z,nx,nz){
  const p=(u,v,d)=>[x+nz*u+nx*d,v,z-nx*u+nz*d];
  function block(material,u,y,d,w,h,t,shade=1){
    const [a,,b]=p(u,y,d),rx=(nx?t:w)/2,rz=(nx?w:t)/2;
    box(material,a-rx,y,b-rz,a+rx,y+h,b+rz,{shade});
  }
  function panel(m,u,v,d,w,h,uv){
    face(m,[p(u-w/2,v,d),p(u+w/2,v,d),p(u+w/2,v+h,d),p(u-w/2,v+h,d)],[nx,0,nz],1,uv);
  }
  return {p,block,panel,beam};
}

function wayfinding(T,k){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
  const c=canvas.getContext('2d');
  const plates=[['ÉRABLIÈRE','#772d21'],['ENTRÉE','#205554'],['COUR','#234456'],
    ['CAVEAU','#613224'],['RÉSERVE','#234456'],['EAU D’ÉRABLE','#205554']];
  c.font='bold 94px Georgia';c.textAlign='center';c.textBaseline='middle';
  for(const [row,[name,color]] of plates.entries()){
    c.save();c.translate(0,row*170);c.fillStyle=color;c.fillRect(0,0,1024,170);
    c.strokeStyle='#d8a960';c.lineWidth=6;c.strokeRect(14,14,996,142);
    c.fillStyle='#fff0c4';c.fillText(name,512,91,802);
    for(const x of [55,969]){
      c.beginPath();c.moveTo(x-16,85);c.lineTo(x,65);c.lineTo(x+16,85);c.lineTo(x,105);c.fill();
    }
    c.restore();
  }
  for(let i=0;i<6500;i++){
    c.fillStyle=i%2?'#ebd4ac20':'#34160a38';
    c.fillRect(512+513*Math.sin(i*205.1),512+512*Math.cos(i*72.13),1+i%8,1.2);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const enamel=new T.MeshStandardMaterial({name:'sugar-cellar-enamel',map,roughness:.47,metalness:.12,
    emissiveMap:map,emissive:0xffdfa1,emissiveIntensity:.22});
  return ({block,panel},index,u,y,w)=>{
    const h=w*.16,v=1-(index*170+4)/1024,b=v-162/1024;
    block(k.iron,u,y-.033,.038,w+.075,h+.065,.082);
    block(k.brass,u,y-.012,.084,w+.034,h+.024,.014);
    panel(enamel,u,y,.094,w,h,[[.004,b],[.996,b],[.996,v],[.004,v]]);
  };
}

function steps(k,draw,stair,lamps){
  const {min,max,axis,ya,yb}=stair,a=2-axis;
  const point=(s,d,h,t)=>{
    const p=[0,ya+(yb-ya)*t+h,0];
    p[axis]=min[axis]+(max[axis]-min[axis])*t;
    p[a]=(s<0?min:max)[a]-s*d;
    return p;
  };
  const {beam,box}=draw;
  for(const s of [-1,1]){
    // Turn both ends of the polished rail into the wall. The upper mount
    // sits below the parapet, inside the existing stringer cap.
    const along=t=>point(s,.092,.824,t);
    beam(k.brass,along(.076),along(.924),.038,.038,10);
    for(const t of [.076,.286,.5,.714,.924]){
      beam(k.iron,point(s,0,.824,t),along(t),.024,.024,8);
      beam(k.iron,point(s,0,.824,t),point(s,.032,.824,t),.073,.073,8);
    }
    for(let i=0;i<8;i++){
      const u=point(s,-.312,0,i/8),v=point(s,.021,0,(i+1)/8);
      u[axis]+=.009;v[axis]-=.009;
      if(s>0)[u[a],v[a]]=[v[a],u[a]];
      u[1]=.759;v[1]=.798;
      box(k.limestone,...u,...v,{shade:.59+.16*Math.cos(i*7.4)});
      if((i+(s<0?1:0))%3===0){
        const seed=u[axis]*4.27+v[a]*7.1,center=(u[axis]+v[axis])/2;
        const length=.35+.13*Math.sin(seed);
        const point=(j,r)=>{
          const theta=j*Math.PI/7,wave=1+.09*Math.sin(theta*5+seed);
          const q=[0,.796+.054*(1-r*r)*wave,0];
          q[axis]=center+r*length*Math.cos(theta)*wave;
          q[a]=(v[a]+u[a])*.5+.137*r*Math.sin(theta)*wave;
          return q;
        };
        for(let j=0;j<14;j++){
          draw.face(k.snow,[point(j,.7),point(j+1,.7),point(0,0)],[0,1,0]);
          draw.face(k.snow,[point(j,.7),point(j,1),point(j+1,1),point(j+1,.7)],[0,1,0]);
        }
      }
    }
    // Recessed, hooded step lights. Only one per flight joins
    // the nearest-light pool. The other markers use the same glowing lens.
    for(const t of [.24,.5,.76]){
      const hood=(m,u,v,h,r)=>beam(m,point(s,u,h,t),point(s,v,h,t),r,r,12);
      hood(k.iron,0,.043,.53,.119);
      hood(k.brass,.043,.058,.53,.095);
      hood(k.lantern,.058,.062,.53,.071);
      if(t===.5&&s===1){
        const [x,y,z]=point(s,.39,.65,t);
        lamps.push({x,y,z,color:0xffb463,power:.33});
      }
    }
  }
}

function portals(l,k,draw,plaque,lamps){
  for(const [x,z,nx,nz,half,way] of [
    [36.35,68.6,1,0,1.6,0],[47.7,75.65,0,-1,1.7,1],[55.7,58.35,0,1,1.7,2],
    [43,68.25,-1,0,2.25,4],[43.5,68.25,1,0,2.25,0]
  ]){
    const f=landing(draw,x,z,nx,nz);
    const {block,p,beam}=f;
    plaque(f,way,0,-.582,1.92);
    for(const s of [-1,1]){
      // The masonry frames face the flat landings and stay outboard of
      // the collision throat. Alternating bonds key into the jamb.
      for(let i=0;i<7;i++){
        const w=i%2?.36:.47;
        block(k.limestone,s*(half+w/2),-3.2+i*.31,.026,w,.298,.098,.65+.18*Math.sin(i*1.67));
      }
      block(k.darkStone,s*(half+.26),-1.06,.032,.52,.126,.146);
      block(k.limestone,s*(half+.26),-1.015,.046,.545,.052,.159);
      block(k.darkStone,s*(half+.26),-3.2,.042,.52,.28,.118);
      const u=s*(half+.215);
      block(k.iron,u,-1.89,.09,.21,.59,.067);
      block(k.brass,u,-1.826,.138,.17,.465,.055);
      block(k.lantern,u,-1.778,.17,.135,.36,.049);
      for(const v of [-1.776,-1.65,-1.54,-1.43])block(k.iron,u,v,.2,.17,.017,.024);
      for(const du of [-.071,.071])beam(k.iron,p(u+du,-1.8,.2),p(u+du,-1.388,.2),.011);
      const [X,Y,Z]=p(u,-1.62,.45);
      lamps.push({x:X,y:Y,z:Z,color:0xffb467,power:.24});
    }
  }
  for(const stair of l.stairs)steps(k,draw,stair,lamps);
}

// A glazed inspection gauge over each shutoff, with a drip pan below.
function pumps(k,draw,plaque){
  const {beam,face,box}=draw;
  const f=landing(draw,51,68.55,-1,0);
  plaque(f,5,2.12,-1.05,1.88);
  for(const [z,h,yaw] of [[66.1,-1.63,-1.05],[67.3,-1.92,.76]]){
    const y=h+.44;
    const ring=(m,x,X,r)=>beam(m,[x,y,z],[X,y,z],r,r,16);
    ring(k.iron,50.98,50.735,.15);ring(k.brass,50.735,50.71,.139);ring(k.marble,50.71,50.704,.119);
    const q=(a,r)=>[50.7,y+r*Math.cos(a),z+r*Math.sin(a)];
    for(let i=-7;i<=7;i++){
      const a=i*.302;
      face(i>4?k.tomato:k.iron,[q(a-.036,.108),q(a+.036,.108),q(a,i%2?.081:.091)],[-1,0,0]);
    }
    face(k.tomato,[q(yaw,.099),q(yaw+1.71,.019),q(yaw-1.71,.019)],[-1,0,0]);
    ring(k.iron,50.7,50.687,.018);
  }
  // An enamel manifold on the existing central partition. Feed lines end
  // at a bolted junction box, and cross paths only above head height.
  box(k.iron,50.86,-2.72,68.47,51,-1.52,69.73);
  box(k.enamel,50.819,-2.67,68.51,50.87,-1.56,69.69);
  for(let i=0;i<7;i++)box(k.iron,50.79,-2.55+i*.062,68.64,50.82,-2.528+i*.062,69.56);
  for(let i=0;i<3;i++){
    const z=68.78+i*.31;
    beam(k.iron,[50.92,-1.57,z],[50.92,-.19,z],.035,.035,8);
    beam(k.brass,[50.826,-1.824,z],[50.78,-1.824,z],.087,.087,10);
    beam(i===1?k.tomato:k.lemon,[50.78,-1.824,z],[50.762,-1.824,z],.058,.058,10);
  }
  for(const z of [66.1,67.3]){
    beam(k.brass,[49.2,-.72,z],[50.94,-.72,z],.079,.079,12);
    beam(k.iron,[50.1,-.72,z],[50.2,-.72,z],.1,.1,12);
  }
}

export function dressCellar(T,l,k,draw,lamps){
  const plaque=wayfinding(T,k);
  portals(l,k,draw,plaque,lamps);
  pumps(k,draw,plaque);
  preserveRacks(k,draw,lamps);
  // Mark the other face of each header on the way down.
  for(const args of [[36,68.6,-1,0],[47.7,76,0,1],[55.7,58,0,-1]])
    plaque(landing(draw,...args),3,0,-.577,1.82);
}

// The shallow stores on the east and back walls are visible from opposite
// ends of the cellar. A common printed band goes around each syrup tin.
function preserveRacks(k,draw,lamps){
  const {beam,lathe,face}=draw;
  for(const [x,z,nx,nz] of [[59.65,65, -1,0],[54.75,75.65,0,-1]]){
    const {block,p}=landing(draw,x,z,nx,nz);
    block(k.darkWood,0,-2.86,.014,5.21,1.92,.047,.57);
    for(const u of [-2.56,-1.28,0,1.28,2.56])
      block(k.wood,u,-2.93,.106,.089,2.06,.212);
    for(let i=0;i<=4;i++){
      const y=-2.86+i*.46;
      block(k.wood,0,y,.118,5.26,.062,.244);
      block(k.darkWood,0,y,.242,5.27,.046,.024);
      if(i===4)break;
      for(let j=0;j<4;j++){
        const u=(j-1.5)*1.28;
        if((i+j+(nx?1:0))%3===0){
          block(k.wood,u,y+.062,.115,1.14,.342,.19,.85);
          for(const t of [-.468,.468])block(k.darkWood,u+t,y+.062,.212,.059,.342,.024);
          const a=p(u-.346,y+.11,.214),b=p(u+.346,y+.11,.214);
          face(k.fleetSign,[a,b,[b[0],b[1]+.25,b[2]],[a[0],a[1]+.25,a[2]]],[nx,0,nz],1,
            [[0,.29],[1,.29],[1,1],[0,1]]);
          continue;
        }
        const n=(i+j)%4===1?4:6;
        for(let m=0;m<n;m++){
          const [X,Y,Z]=p(u+(m-2.5)*.191,y+.062,.149);
          const h=(i+j)%2?.284:.336;
          lathe(k.steel,X,Y,Z,[[0,.082],[h,.082]],8);
          lathe((i+j)%2?k.wine:k.enamel,X,Y+.023,Z,[[0,.083],[h-.048,.083]],8);
          const a=p(u+(m-2.5)*.191,Y+.089,.227);
          beam(k.brass,a,[a[0]+nx*.009,a[1],a[2]+nz*.009],.046,.046,8);
        }
      }
    }
    block(k.darkWood,0,-.972,.139,5.41,.107,.298);
    for(const u of [-1.91,1.91]){
      block(k.lantern,u,-1.017,.26,.85,.023,.049);
      const [X,Y,Z]=p(u,-1.21,.61);
      lamps.push({x:X,y:Y,z:Z,color:0xffbf71,power:.26});
    }
  }
  // Connect the lone holding tank to the manifold above the far aisle.
  beam(k.steel,[51.52,-.688,69],[56,-.688,69],.073,.073,12);
  lathe(k.steel,56,-.91,69,[[0,.078],[.28,.078]],12);
  for(const x of [51.61,53.5,55.79]){
    beam(k.brass,[x,-.688,69],[x+.081,-.688,69],.103,.103,12);
    beam(k.iron,[x+.04,-.688,69],[x+.04,-.18,69],.019);
  }
}
