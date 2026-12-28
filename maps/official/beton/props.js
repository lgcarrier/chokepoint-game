import { harborProps } from '../../../engine/world.js';
import { marqueeVan } from '../../shared/marquee-exterior.js';
import { basiliqueCase } from '../../shared/basilique-atelier.js';
import { garden } from './garden.js';
import { roofGlass } from './skylights.js';

// Screen-print specific to the waterfront crews. The cedar stock, period
// joinery and corner hardware come from the hilltop cases.
function freightSeal(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=320;
  const c=canvas.getContext('2d');
  c.fillStyle='#ecd9af';c.fillRect(0,0,512,320);
  c.strokeStyle=c.fillStyle='#242b31';c.lineWidth=8;
  c.strokeRect(11,11,490,298);
  c.font='bold 69px Arial';c.fillText('QUAI  67',34,90);
  c.font='bold 29px Arial';c.fillText('MATÉRIEL   /   MONTRÉAL',36,144,435);
  c.fillRect(31,166,450,4);
  for(let i=0;i<51;i++){
    const x=34+6*i;
    c.fillRect(x,190,i%2===0?2:i%5===0?5:4,61);
  }
  c.font='bold 27px monospace';c.fillText('002  7184   1667',42,286);
  for(const x of [389,446]){
    c.fillRect(x-9,221,18,49);
    c.beginPath();c.moveTo(x-24,226);c.lineTo(x,185);c.lineTo(x+24,226);c.fill();
  }
  c.fillRect(367,274,103,9);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'beton-quai-seal',map,roughness:.81});
}

// The sheet-metal containers retain the port catalogue's corrugation, ID
// stencils, corrosion and bolt geometry. Fit the complete closed-door model.
function container(T,port,mesh,p,color){
  const model=port.build('container20',{seed:67,color,wear:.5,doors:0});
  const bounds=new T.Box3().setFromObject(model);
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  model.scale.set(p.w/size.x,p.h/size.y,p.d/size.z);
  model.position.set(p.x-center.x*model.scale.x,p.y-bounds.min.y*model.scale.y,p.z-center.z*model.scale.z);
  mesh.model(model);
}

// Local service vehicles. Cab silhouettes, glass reflections, fleet insignia
// and both number plates share one small print sheet.
function fleet(T){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
  const c=sheet.getContext('2d');
  function rect(x,y,w,h,tint){c.fillStyle=tint;c.fillRect(x,y,w,h);}
  rect(0,0,1024,512,'#263435');
  rect(310,105,401,109,'#263a3d');
  for(const x of [226,755]){
    c.fillStyle='#101b1e';
    c.beginPath();c.roundRect(x-75,139,150,97,22);c.fill();
    c.beginPath();c.roundRect(x-131,234,262,120,39);c.fill();
  }
  rect(435,32,142,34,'#0c161b');rect(503,0,11,33,'#141c1f');
  const reflection=c.createLinearGradient(0,0,0,318);
  reflection.addColorStop(0,'#455967');reflection.addColorStop(.53,'rgba(169,201,210,.46)');
  reflection.addColorStop(1,'rgba(29,54,63,.28)');rect(0,0,1024,320,reflection);
  for(let j=0;j<12;j++){
    const y=170+Math.sin(j*5.5)*28;
    rect(j*89,y,90,320-y,'rgba(19,28,33,.31)');
    for(let i=0;i<3;i++)rect(j*89+9+24*i,y+11,16,32,'rgba(211,220,207,.12)');
  }
  for(const x of [80,121,727]){
    c.fillStyle='rgba(237,252,253,.13)';c.beginPath();c.moveTo(x,0);
    c.lineTo(x+71,0);c.lineTo(x+312,312);c.lineTo(x+231,312);c.fill();
  }
  c.textAlign='center';
  for(let i=0;i<2;i++){
    const x=i*372;
    rect(x,320,372,192,'#f9f7e6');c.fillStyle='#164466';
    c.font='bold 33px Arial';c.fillText('Québec',x+186,358);
    c.font='bold 84px monospace';c.fillText(i?'BT  672':'BT  671',x+186,442,340);
    c.font='bold 24px Arial';c.fillText('Je me souviens',x+186,488);
  }
  rect(744,320,280,192,'#10505a');
  c.fillStyle='#fff2d7';c.font='bold 120px Arial';c.fillText('67',884,439);
  c.font='bold 32px Arial';c.fillText('S E R V I C E',884,487);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,name:'beton-fleet',roughness:.31});
}

function carrier(k,mesh,p){
  const {x,y,z,w,h,d}=p;
  const kit={van:k.black,frame:k.iron,rubber:k.dark,chassis:k.iron,iron:k.iron,
    windshield:k.glass,wheelBright:k.silver,sash:k.black,ink:k.dark,
    red:k.red,lamp:k.pale,enamel:k.teal,brass:k.bronze,contact:null,
    streetChart(body,slot,pts,n){mesh.face(k.fleet,pts,n,1,[[.729,.004],[.998,.004],[.998,.37],[.729,.37]]);}};
  // Keep the Marquee silhouette. Fit the underbody shade inside the tyres.
  marqueeVan({...mesh,face:(m,points,n,shade)=>{
    if(m===k.glass&&n[0]>0)mesh.face(k.fleet,points,n,1,
      [[.998,.38],[.002,.38],[.002,.996],[.998,.996]]);
    else if(m)mesh.face(m,points,n,shade);
    else mesh.face(k.asphalt,points.map(([u,v,t])=>[x+.88*(u-x),v,z+.8*(t-z)]),n,.32);
  }},kit,p);
  const nose=x+w*.49;
  mesh.box(k.black,nose-.03,y+.674,z-.54,nose+.018,y+.838,z+.54);
  mesh.box(k.silver,nose+.018,y+.683,z-.154,nose+.029,y+.825,z+.154);
  const u=x<50?.003:.366,U=u+.357;
  mesh.face(k.fleet,[[nose+.031,y+.683,z+.15],[nose+.031,y+.683,z-.15],
    [nose+.031,y+.825,z-.15],[nose+.031,y+.825,z+.15]],[1,0,0],1,[[u,.003],[U,.003],[U,.372],[u,.372]]);
  for(let i=0;i<6;i++){
    const v=y+.901+.066*i;
    mesh.box(k.silver,x+w*.441,v,z-.507,x+w*.445,v+.016,z+.507);
  }
  for(let i=-6;i<=6;i++)
    mesh.box(k.iron,x+w*.437,y+.881,z+i*.076-.009,x+w*.443,y+1.243,z+i*.076+.009);
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const q=z+s*(.563+i*.036);
      mesh.box(k.silver,x+w*.466,y+1.023,q-.005,x+w*.467,y+1.186,q+.005);
    }
    mesh.box(k.yellow,x+w*.463,y+1.02,z+s*.865-.045,x+w*.47,y+1.15,z+s*.865+.045);
    mesh.box(k.silver,x+w*.487,y+.787,z+s*.69-.178,x+w*.492,y+.817,z+s*.69+.178);
    for(let i=0;i<4;i++){
      const v=y+h*(.69+i*.055);
      mesh.beam(k.iron,[x-.498*w,v,z+s*.055*d],[x-.498*w,v,z+s*.41*d],.012);
    }
    mesh.beam(k.iron,[x-.45*w,y+.982*h,z+s*.36*d],[x+.17*w,y+.982*h,z+s*.36*d],.035);
    for(const f of [-.173,-.13]){
      const v=z+s*.48*d;
      mesh.box(k.iron,x+f*w,y+.577*h,v-.008,x+(f+.021)*w,y+.605*h,v+.008);
    }
  }
  for(let i=-3;i<=3;i++){
    const q=z+i*.085*d;
    mesh.beam(k.black,[x-.44*w,y+.971*h,q],[x+.09*w,y+.971*h,q],.033,.017);
  }
}

function skylight(k,{box,beam,lathe,face},{x,y,z,w,h,d}){
  const R=Math.min(w,d)*.48,sections=12,phase=Math.PI/sections;
  const rim=(m,height,radius,thickness)=>lathe(m,x,y,z,[[height,radius],[height+thickness,radius]],sections,phase);
  // Square upstand with a recessed flashing tray, then trapezoid panes
  // under radial glazing bars. The centre is a single flat glass cap.
  box(k.trim,x-w*.49,y,z-d*.49,x+w*.49,y+h*.144,z+d*.49);
  box(k.concrete,x-w/2,y+h*.144,z-d/2,x+w/2,y+h*.334,z+d/2);
  box(k.pale,x-w*.49,y+h*.334,z-d*.49,x+w*.49,y+h*.367,z+d*.49);
  rim(k.iron,h*.367,R,.089);
  rim(k.bronze,h*.387,R+.013,.031);
  // Tie-down shoes straddle the flashing, clear of the sashes.
  for(const a of [-1,1])for(const b of [-1,1]){
    const X=x+a*1.11,Z=z+b*1.11,level=y+h*.367;
    box(k.iron,X-.16,level,Z-.16,X+.16,level+.022,Z+.16);
    box(k.silver,X-.144,level+.022,Z-.144,X+.144,level+.034,Z+.144);
    for(const t of [-1,1])
      lathe(k.bronze,X+t*.087,level+.034,Z-t*.087,[[0,.032],[.019,.032],[.027,.024]],6);
    // A narrow bank of drain slots is inset on each corner.
    for(let i=-2;i<=2;i++){
      const u=X+.034*i;
      box(k.iron,u-.008,level+.034,Z-.039,u+.008,level+.037,Z+.039);
    }
  }
  const profile=[[.41,.986],[.53,.953],[.834,.663],[.976,.335]];
  const point=(i,[t,r],offset=0)=>{
    const a=phase+i*2*Math.PI/sections;
    return [x+R*r*Math.cos(a),y+h*t+offset,z+R*r*Math.sin(a)];
  };
  for(let i=0;i<sections;i++){
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j];
      face(k.prism,[point(i,a),point(i+1,a),point(i+1,b),point(i,b)],
        [0,1,0],.81+.12*j+.14*Math.sin(2.7*i+j),[[0,0],[1,0],[1,1],[0,1]]);
      beam(k.iron,point(i,a),point(i,b),.026,.028);
      beam(k.bronze,point(i,a,.032),point(i,b,.032),.014,.009);
    }
    for(const j of [1,2,3])beam(k.iron,point(i,profile[j]),point(i+1,profile[j]),.022);
  }
  rim(k.bronze,h*.961,R*.35,h*.024);
  rim(k.dark,h*.985,R*.303,.008);
  for(let j=-4;j<=4;j++){
    const u=.08*j,span=Math.sqrt(.154-u*u);
    beam(k.verdigris,[x+u,y+h-.008,z-span],[x+u,y+h-.008,z+span],.031,.008);
  }
}

function bench(k,{box,beam},{x,y,z,w,h,d,yaw}){
  const s=yaw===Math.PI?-1:1;
  const part=(m,u,v,t,W,H,D)=>box(m,x+u-W/2,y+v,z+s*t-D/2,x+u+W/2,y+v+H,z+s*t+D/2);
  for(const u of [-w*.366,w*.366]){
    part(k.trim,u,0,0,.23,.064,d*.71);
    part(k.concrete,u,.064,-.021,.177,.326,d*.63);
    part(k.pale,u,.39,0,.23,.074,d*.82);
    beam(k.iron,[x+u,y+.298,z-s*.177],[x+u,y+h-.074,z-s*.357],.024,.027);
    part(k.iron,u,.46,.23,.04,.177,.053);
    part(k.wood,u,.637,.054,.081,.036,.418);
  }
  for(let i=0;i<5;i++)part(k.wood,0,.46,-.17+i*.125,w,.056,.112);
  for(let i=0;i<3;i++)part(k.wood,0,h-.389+i*.133,-.237-i*.036,w,.122,.056);
}

function lamp(k,{lathe,beam},{x,y,z,h}){
  const top=h-.36;
  lathe(k.iron,x,y,z,[[0,.13],[.066,.13],[.084,.087],[.23,.087],[.248,.055],
    [top-.188,.044],[top-.16,.075],[top-.069,.083],[top,.136]],12);
  lathe(k.silver,x,y,z,[[.181,.093],[.21,.093]],12);
  lathe(k.lamp,x,y,z,[[top,.124],[top+.061,.181],[top+.17,.193],[top+.269,.151],[h-.059,.085]],16);
  lathe(k.iron,x,y,z,[[h-.082,.142],[h-.061,.152],[h-.013,.065],[h,.049]],16);
  for(let i=0;i<4;i++){
    const t=i*Math.PI/2;
    beam(k.iron,[x+.12*Math.cos(t),y+top,z+.12*Math.sin(t)],[x+.15*Math.cos(t),y+h-.061,z+.15*Math.sin(t)],.008);
  }
}

export function furnish(G,root,layout,k,mesh,climate){
  const T=G.THREE;
  const prism=roofGlass(T,climate);
  const insignia=fleet(T);
  const black=new T.MeshStandardMaterial({name:'beton-carrosserie',color:0x36484c,vertexColors:true,
    roughness:.36,metalness:.45});
  // The Basilique builder uses full widths. The concrete batch
  // takes half widths for beams and min/max coordinates for solid boxes.
  const cases={
    k:{...k,cedar:k.wood,brass:k.silver,seal:freightSeal(T)},
    cub:(m,x,y,z,w,h,d,shade)=>mesh.box(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade}),
    draw:{polygon:mesh.face,beam:(m,p,q,w,d=w)=>mesh.beam(m,p,q,w/2,d/2)},note(){}
  };
  const port=harborProps(G);
  let freight=0;
  for(const p of layout.props){
    switch(p.kind){
      case 'van':carrier({...k,black,fleet:insignia},mesh,p);break;
      case 'container':container(T,port,mesh,p,freight++%2?'red':'grey');break;
      case 'dome':skylight({...k,prism},mesh,p);break;
      case 'lamp':lamp(k,mesh,p);break;
      case 'bench':bench(k,mesh,p);break;
      case 'crate':{
        const rows=Math.max(1,Math.floor(p.h/.92));
        for(let i=0;i<rows;i++)basiliqueCase(cases,p.x,p.y+i*p.h/rows,p.z,p.w,p.h/rows,p.d);
        break;
      }
    }
  }
  return garden(T,root,layout.props,k,mesh,climate);
}
