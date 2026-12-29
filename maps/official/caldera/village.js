import {chapel} from './chapel.js';
import {fanlight,streetwork} from './streetwork.js';

const {PI,cos,sin}=Math, signs=[-1,1];
const sides={S:[0,1],E:[1,0],N:[0,-1],W:[-1,0]};

// Hand-painted house numbers. Each tile has a white keyline and a sprig of
// olive leaves. They share one atlas and one batch across the village.
function streetNumbers(T,back){
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=1024;
  const c=atlas.getContext('2d');
  for(let i=0;i<16;i++){
    c.save();c.translate((i%4)*256,Math.floor(i/4)*256);
    c.fillStyle='#12418b';c.fillRect(0,0,256,256);
    c.strokeStyle=c.fillStyle='#fffbec';c.lineWidth=6;c.strokeRect(12,12,232,232);
    c.textAlign='center';c.font='bold 139px Georgia,serif';c.fillText(i+3,128,190);
    c.translate(128,54);
    for(const s of signs){
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(27*s,-9,74*s,6);c.stroke();
      for(let j=0;j<7;j++){
        c.beginPath();c.ellipse((15+8*j)*s,j%2?-9:8,13,5,s*(j%2?-.49:.69),0,PI*2);c.fill();
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'caldera-street-numbers',map,roughness:.38,vertexColors:true});
  return (f,u,v,i)=>{
    const s=(i%4)/4,t=.75-Math.floor(i/4)/4;
    f.block(back,u,v,.022,.239,.239,.034);
    f.panel(material,u,v,.042,.24,.24,1,[[s,t],[s+.25,t],[s+.25,t+.25],[s,t+.25]]);
  };
}

export function village(G,root,layout,k,mesh){
  const {box,face,beam,lathe}=mesh;
  const T=G.THREE,number=streetNumbers(T,k.enamel);
  // Nocturne's brushed timber carries the grain and roughness of the
  // painted shutters, with a new enamel coat instead of bare oak.
  const paint=k.shutter.clone();
  paint.name='caldera-indigo-joinery';
  paint.bumpMap=k.wood.bumpMap;paint.bumpScale=.009;
  paint.normalMap=k.wood.normalMap;paint.roughnessMap=k.wood.roughnessMap;
  paint.roughness=.79;
  const seaPaint=paint.clone();
  seaPaint.name='caldera-seaglass';
  seaPaint.color.setHex(0x217687);
  k.glass.color.setHex(0x4c7983);
  k.glass.roughness=.28;
  k.glass.metalness=.36;

  // Local U points right from the street, V up from the floor. D measures
  // projection from the arris, including on the drum's eight oblique faces.
  function wall(x,y,z,nx=0,nz=1){
    const normal=[nx,0,nz];
    const p=(u,v,d)=>[x+nz*u+nx*d,y+v,z-nx*u+nz*d];
    function block(m,u,v,d,w,h,t,shade=1){
      if(nx&&nz)return beam(m,p(u,v+h/2,d-t/2),p(u,v+h/2,d+t/2),w/2,h/2);
      const [a,b,c]=p(u,v,d),dx=(nx?t:w)/2,dz=(nx?w:t)/2;
      box(m,a-dx,b,c-dz,a+dx,b+h,c+dz,{shade});
    }
    function panel(m,u,v,d,w,h,shade=1,uv){
      face(m,[p(u-w/2,v,d),p(u+w/2,v,d),p(u+w/2,v+h,d),p(u-w/2,v+h,d)],normal,shade,uv);
    }
    return {p,block,panel,normal};
  }

  // A shallow barrel roof with a returned stone lip on both gables.
  function vault(x,y,z,r,len,rise,alongX=false){
    const surface=new T.CylinderGeometry(1,1,1,32,1,true,0,PI);
    const {uv}=surface.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*PI*(r+rise)/2,uv.getY(i)*len*2);
    surface.scale(rise,len*2,r).rotateZ(PI/2);
    if(!alongX)surface.rotateY(PI/2);
    const arch=new T.Mesh(surface,k.plaster);
    arch.position.set(x,y,z);
    mesh.model(arch);
    surface.dispose();
    const f=wall(x,y,z,alongX?1:0,alongX?0:1);
    const p=(j,d,b=0)=>f.p((r+b)*cos(j*PI/32),(rise+b)*sin(j*PI/32),d);
    for(let i=0;i<32;i++){
      for(const s of signs){
        const d=s*len,D=d+s*.052,n=f.normal.map(t=>s*t);
        face(k.plaster,[f.p(0,0,d),p(i,d),p(i+1,d)],n);
        face(k.marble,[p(i,D,-.08),p(i,D,.063),p(i+1,D,.063),p(i+1,D,-.08)],n);
        face(k.marble,[p(i,D,.063),p(i,d-s*.12,.063),p(i+1,d-s*.12,.063),p(i+1,D,.063)]);
        face(k.marble,[p(i,D,-.08),p(i,d,-.08),p(i+1,d,-.08),p(i+1,D,-.08)],[0,-1,0]);
      }
    }
  }

  function lamp(f,u,v){
    const [x,y,z]=f.p(u,v,.263);
    f.block(k.iron,u,v-.074,.053,.095,.264,.132);
    f.block(k.iron,u,v+.146,.157,.035,.04,.264);
    lathe(k.iron,x,y,z,[[-.26,.027],[-.187,.11],[-.164,.123]],6);
    lathe(k.lantern,x,y,z,[[-.162,.103],[.103,.13]],6);
    lathe(k.iron,x,y,z,[[.102,.152],[.142,.158],[.22,.045],[.278,.024]],6);
    for(let j=0;j<6;j++){
      const a=j*PI/3;
      beam(k.iron,[x+.107*cos(a),y-.174,z+.107*sin(a)],[x+.134*cos(a),y+.111,z+.134*sin(a)],.011);
    }
    layout.lamps.push([x,y,z]);
  }

  function door(f,u,v,upper,paint){
    const {panel,block}=f,w=upper?1.22:1.08;
    panel(k.shadow,u,v+.01,.029,w+.177,2.357);
    block(k.marble,u,v+.004,.093,w+.29,.073,.249,.79);
    for(const s of signs){
      const a=u+s*w/4;
      panel(paint,a,v+.059,.051,w/2-.012,2.194,.66);
      block(paint,u+s*(w/2+.035),v+.04,.081,.074,2.237,.138);
      block(k.marble,u+s*(w/2+.145),v+.044,.052,.127,2.22,.138,.85);
      for(const [h,H] of [[.135,.531],[.805,1.268]]){
        block(paint,a,v+h,.073,w/2-.092,H,.05);
        const glazed=upper&&h>.8;
        panel(glazed?k.glass:paint,a,v+h+.059,.103,w/2-.177,H-.121,glazed?.65:.75);
        for(const t of signs){
          block(paint,a+t*(w/4-.08),v+h+.026,.115,.036,H-.049,.036,1.32);
          if(glazed)block(paint,a,v+h+H*(.5+.155*t),.119,w/2-.13,.029,.03);
        }
        if(!glazed)block(paint,a,v+h+.11,.106,w/2-.26,H-.22,.024,1.13);
      }
      for(const h of [.098,.732,2.124])block(paint,a,v+h,.099,w/2-.027,.062,.048);
      block(k.brass,u+s*.084,v+.899,.103,.045,.226,.042);
      block(k.brass,u+s*.12,v+1.054,.142,.131,.042,.08);
      for(const h of [.18,.86,2.061]){
        panel(k.iron,u+s*(w/2-.055),v+h,.142,.155,.038);
        block(k.brass,u+s*(w/2+.005),v+h-.044,.144,.039,.128,.048);
      }
    }
    block(k.marble,u,v+2.25,.059,w+.516,.124,.192,.84);
    block(k.marble,u,v+2.374,.077,w+.649,.062,.259);
    block(k.enamel,u,v+2.331,.168,w+.527,.029,.021);
    if(!upper){
      block(k.marble,u,v+2.433,.047,w+.39,.045,.17,.86);
      for(const s of signs){
        block(k.marble,u+s*(w/2+.142),v+2.11,.089,.203,.14,.173);
        block(k.marble,u+s*(w/2+.142),v+.065,.082,.196,.322,.152,.81);
      }
    }
  }

  function windowBay(f,u,v,seed){
    const {p,panel,normal,block}=f;
    const paint=seed%5===0||seed%5===4?seaPaint:k.shutter;
    const lit=seed%7===1,shut=seed%9===3;
    panel(k.shadow,u,v-.04,.014,1.133,1.552);
    panel(lit?k.windowLit:k.glass,u,v,.031,.983,1.394,lit?.99:.4+.22*cos(seed));
    block(k.marble,u,v-.128,.071,1.339,.128,.248,.83);
    block(k.marble,u,v+1.45,.039,1.231,.078,.122,.84);
    block(k.marble,u,v-.158,.044,1.202,.042,.152,.66);
    block(k.marble,u,v+1.527,.048,1.31,.047,.176);
    block(paint,u,v,.056,.039,1.408,.051);
    for(const h of [.447,.899,1.377])panel(paint,u,v+h,.066,1.041,.043);
    for(const s of signs){
      if(!shut&&(lit||seed%4===0)){
        const pleat=(a,t)=>p(u+s*(.491-a*(.14+.19*cos(PI*t*1.08+.757)**2)/6),
          v+.014+t*1.354,.049+.009*cos(a*PI));
        for(let i=0;i<6;i++)for(let j=0;j<6;j++){
          const a=j/6,b=(j+1)/6;
          face(k.marble,[pleat(i,a),pleat(i+1,a),pleat(i+1,b),pleat(i,b)],normal,.71+.16*cos(i*PI));
        }
      }
      block(paint,u+s*.515,v,.064,.076,1.455,.124);
      panel(k.marble,u+s*.469,v,.075,.022,1.416,.71);
      const x=u+s*(shut?.245:.819),d=shut?.098:.055;
      block(paint,x,v,d,.487,1.406,.079,.41);
      for(let i=0;i<11;i++){
        const y=v+.077+i*.114;
        face(paint,[p(x-.202,y,d+.087),p(x+.202,y,d+.087),
          p(x+.202,y+.11,d+.029),p(x-.202,y+.11,d+.029)],normal,.81+.43*sin(seed*4.32)**2);
      }
      for(const t of signs)block(paint,x+t*.211,v,d+.051,.056,1.405,.083);
      for(const h of [.022,1.301]){
        panel(paint,x,v+h,d+.079,.424,.078);
        panel(k.iron,x-s*.15,v+h+.008,d+.098,.165,.035);
        panel(k.brass,x-s*.1,v+h+.01,d+.101,.023,.027);
      }
    }
  }

  function balcony(f,u,v){
    const {p,block}=f;
    block(k.plaster,u,v-.164,.484,2.678,.174,.978);
    for(const s of signs){
      const x=u+s*1.245;
      beam(k.iron,p(x,v-.606,.034),p(x,v-.165,.77),.029);
      for(let i=1;i<=5;i++)block(k.enamel,x,v,.944-.185*i,.039,.894,.039);
      block(k.enamel,x,v+.88,.486,.054,.068,.971);
    }
    for(let i=-8;i<=8;i++)block(k.enamel,u+i*.156,v,.944,.038,.902,.04);
    for(const h of [.108,.876])block(k.enamel,u,v+h,.946,2.551,.067,.059);
    for(let i=-3;i<=3;i++){
      const x=u+i*.312;
      for(const s of signs)beam(k.enamel,p(x,v+.204,.944),p(x+s*.294,v+.788,.944),.014);
      block(k.brass,x,v+.44,.971,.067,.067,.029);
    }
  }

  function canopy(f,u,v,w){
    for(const s of signs)beam(k.wood,f.p(u+s*w*.4,v-.473,0),f.p(u+s*w*.4,v-.093,.782),.049);
    f.block(k.wood,u,v-.123,.988,w,.119,.112);
    f.block(k.wood,u,v-.112,.05,w,.137,.11);
    const n=Math.ceil(w/.398);
    for(let i=0;i<=n;i++)f.block(k.wood,u+w*(i/n-.5),v,.593,.096,.121,1.192,.84);
  }

  // Bougainvillea spills over the wooden pergolas, and also grows up the
  // jambs. Individual leaves fold at the central vein. Change density and
  // colour along each flowering stem rather than tiling a flat vine strip.
  function vine(f,u,v,d,span,fall,seed){
    const {p,normal}=f;
    const shoots=Math.ceil(span*4.3);
    for(let i=0;i<shoots;i++){
      const t=(i+.5)/shoots-.5,x=u+t*span,phase=seed+i*3.8;
      const length=fall*(.98-.47*cos(12*t+phase)**2);
      let prev=p(x,v,d-.065);
      for(let j=0;j<10;j++){
        const a=phase+j*2.41,q=j/9,b=x+.135*sin(a*.254),y=v+.13-q*q*length,D=d+.104+.058*sin(a*.87);
        const end=p(b,y,D);
        face(k.wood,[prev,end,p(b+.015,y,D)],normal,.55);
        prev=end;
        for(let l=0;l<4;l++){
          const A=a+l*1.63,r=.128+.074*sin(a-.4*l)**2;
          const tip=(k,h,depth)=>p(b+r*(k*cos(A)+h*sin(A)),y+r*(k*sin(A)-h*cos(A)),D+depth);
          const point=tip(1,0,.049);
          for(const s of signs)face(l%2?k.leaf:k.foliage,[end,tip(.26,s*.254,.072),tip(.563,s*.316,.065),point],
            normal,.82+.47*cos(a+l+s));
          if((j+l+i)%3!==1)continue;
          for(let m=0;m<3;m++){
            const B=A+m*2.094;
            const petal=(angle,rise)=>tip(1+.36*cos(angle),.36*sin(angle),rise);
            face(k.bloom,[point,petal(B-.584,.096),petal(B,.143),petal(B+.584,.108)],normal,.94+.52*sin(B));
          }
          face(k.marble,[tip(.918,.058,.096),tip(.972,-.046,.107),tip(1.077,.06,.091)],normal);
        }
      }
    }
  }

  function planter(f,u,v){
    const {p}=f;
    f.block(k.marble,u,v-.131,.158,1.32,.089,.383,.83);
    for(const s of [-1,0,1]){
      const [x,y,z]=p(u+s*.398,v-.042,.221);
      lathe(k.tileEdge,x,y,z,[[0,.106],[.203,.146],[.204,.154],[.254,.154]],10);
      lathe(k.gravel,x,y+.254,z,[[0,.128],[.005,.128]],10);
      for(let i=0;i<12;i++){
        const a=i*2.399+u;
        const q=(r,h,w)=>[x+r*cos(a)-w*sin(a),y+.253+h,z+r*sin(a)+w*cos(a)];
        const foot=q(.036,0,0),tip=q(.14,.196+.145*sin(a*3),0);
        for(const t of signs)face(k.leaf,[foot,q(.119,.094,t*.042),tip],[0,1,0],.8+.35*sin(a+t));
      }
    }
  }

  // Perched facades have no path to a threshold. They look across the
  // balustrade from above the adjacent staircase instead of opening onto it.
  function hasLanding([x,y,z]){
    return layout.slabs.some(s=>s.kind==='floor'&&!s.stairs&&s.top[0][1]===y&&
      x>s.top[0][0]&&z>s.top[0][2]&&x<s.top[2][0]&&z<s.top[2][2]);
  }

  function buried(f,u,v){
    return [-1,0,1].some(dx=>{
      const [x,y,z]=f.p(u+dx,v,.049);
      return layout.walls.some(s=>!s.stepped&&s.top[0][1]>y&&s.bottom[0][1]<=y&&
        x>s.top[0][0]&&z>s.top[0][2]&&x<s.top[2][0]&&z<s.top[2][2]);
    });
  }

  // Use the high end of any flight alongside the facade so a sill never
  // cuts through a stair rail, even on the climb up to the chapel.
  function sillHeight(f,width,h){
    const [x,y,z]=f.p(-width/2+.12,0,.57),[X,,Z]=f.p(width/2-.12,0,.57);
    let high=y;
    for(const {kind,top} of layout.slabs){
      if(kind!=='floor'||Math.max(x,X)<top[0][0]||Math.min(x,X)>top[2][0]||
          Math.max(z,Z)<top[0][2]||Math.min(z,Z)>top[2][2])continue;
      high=Math.max(high,top[0][1],top[2][1]);
    }
    return Math.min(h-1.68,high-y+.989);
  }

  function house(house,i){
    if(house.id==='chapel')return chapel(G,house,k,mesh,{wall,vault,lamp,paint});
    const {x,y,z,X,Z,h,front}=house,w=X-x,d=Z-z,cx=(x+X)/2,cz=(z+Z)/2;
    const two=h>=5.69,level=Math.max(3.325,h/2),round=i%3!==2,alongX=d<w;
    const half=Math.min(w,d)/2;
    if(round)vault(cx,y+h,cz,half-.19,Math.max(w,d)/2,Math.min(2.139,half*.649),alongX);
    if(i%4!==2){
      const a=cx+.29*w,b=cz-.26*d,cap=y+h+(round?2.24:.795);
      box(k.plaster,a-.22,y+h-.02,b-.253,a+.22,cap,b+.253);
      box(k.marble,a-.291,cap,b-.301,a+.291,cap+.084,b+.301);
      lathe(k.tileEdge,a,cap+.07,b,[[0,.134],[.239,.126],[.24,.159],[.327,.158]],10);
    }
    for(const [side,[nx,nz]] of Object.entries(sides)){
      const f=wall(cx+nx*w*.5,y,cz+nz*d*.5,nx,nz),width=nx?d:w;
      const primary=front===side,bays=Math.max(1,Math.floor(width/2.82));
      const gap=width/bays,entrance=Math.floor((bays-1)/2),doorU=(entrance+.5)*gap-width/2;
      const garden=primary&&!hasLanding(f.p(doorU,0,.071));
      const sill=Math.max(garden?h-1.971:0,sillHeight(f,width,h));
      const parapet=round?.08:.327;
      f.block(k.plaster,0,h-.124,-.089,width,.124+parapet,.21);
      f.block(k.marble,0,h+parapet,.002,width+.124,.073,.162);
      const gable=round&&(Boolean(nx)===alongX);
      if(gable&&half>1.81&&!buried(f,0,h+.72)){
        const rise=Math.min(2.139,half*.649);
        fanlight(k,mesh,f,rise*.512+h,Math.min(.546,rise*.282));
      }
      if(primary||side==='S'||side==='W'){
        f.block(k.marble,0,h-.167,.033,width+.043,.086,.117,.91);
        f.block(i%3?k.enamel:seaPaint,0,h-.082,.029,width,.049,.047);
      }
      if(width<2.27)continue;
      if(primary){
        // Projecting rainwater spouts, corner returns and a fluted collar.
        for(const s of signs){
          const u=s*(width/2-.224);
          f.block(k.marble,u,.347,.018,.204,h-.524,.082,.93);
          f.block(k.marble,u,h-.443,.054,.283,.267,.153);
          f.block(k.marble,u,.339,.054,.273,.158,.151,.84);
          beam(k.tileEdge,f.p(u,h-.287,.042),f.p(u,h-.342,.392),.088,.088,8);
          beam(k.shadow,f.p(u,h-.342,.392),f.p(u,h-.343,.401),.064,.064,8);
        }
      }
      for(let j=0;j<bays;j++){
        const u=(j+.5)*gap-width/2,seed=17*i+j+2*nx+3*nz+5;
        const entry=primary&&!garden&&j===entrance;
        if(entry){
          door(f,u,0,false,i%4===1?seaPaint:paint);
          if(gap>=2.86)number(f,u+.987,1.653,i%16);
          if(gap>=2.68)lamp(f,u-.967,2.172);
        }else if(!buried(f,u,sill+.67)){
          windowBay(f,u,sill,seed);
          if(primary&&seed%3===0)planter(f,u,sill);
        }
        if(two&&!buried(f,u,level+1.42)){
          if(entry&&i%3!==1&&h>=5.85){
            door(f,u,level,true,i%4===1?seaPaint:paint);
            balcony(f,u,level);
          }else windowBay(f,u,level+.794,seed+2);
        }
      }
      if(primary){
        if(garden){
          vine(f,0,h+.088,.05,Math.min(width*.62,3.18),.801,i);
        }else if(!two&&h>3.23&&i%2===1&&i!==15&&i!==11){
          const len=Math.min(width-.61,5.16);
          canopy(f,0,3.152,len);
          vine(f,0,3.264,1.065,len*.87,.43,i);
        }else if(two&&i%3!==1&&h>=5.85){
          vine(f,doorU+.25,level+.94,.962,1.88,.754,i);
        }else{
          vine(f,doorU,h+.095,.035,Math.min(2.41,width-.17),.997,i);
        }
      }
    }
  }
  layout.houses.forEach(house);

  streetwork(T,k,mesh,{wall,vine});
  const nook=wall(30.274,5,24);
  vine(nook,0,5.702,.044,3.08,1.371,21);

  // The low courtyard wings flanking the central stair both face Mid.
  // The balustrades run right across the wall. Set the sills above them.
  const west=wall(42.9,3,40),east=wall(53.1,3,40);
  for(const f of [west,east]){
    const s=f===west?-1:1;
    windowBay(f,1.29*s,1.59,22+s);
    windowBay(f,-1.29*s,1.59,18+s);
    planter(f,-1.29*s,1.59);
    lamp(f,0,2.393);
    f.block(k.marble,0,f===west?4.88:4.48,.01,5.823,.129,.24);
  }
  canopy(east,0,3.57,5.26);
  // Mount the directional sign on the outer edge of the pergola so
  // it remains legible while approaching from the low end of Mid.
  for(const s of signs){
    east.block(k.wood,1.056*s,3.52,1.102,.108,.832,.103);
    vine(east,2.067*s,3.668,1.034,.79,.56,2+s);
  }
  vine(west,-1.658,5.043,.073,1.82,1.413,6);
}
