import {createCloisterOrnaments} from '../cloister/cloister-ornaments.js';

const {PI,cos,sin}=Math, signs=[-1,1];

// All chapel ornaments sit on the closed, colliding church block. The two
// tiers of bells above the east corner are open on both sides.
export function chapel(G,house,k,mesh,{wall,vault,lamp,paint}) {
  const {x,y,z,X,Z,h}=house,cx=(x+X)/2,cz=(z+Z)/2,roof=y+h;
  const T=G.THREE,{face,box,lathe,beam}=mesh;
  const ornaments=createCloisterOrnaments(G,{...k,wood:paint,bronze:k.enamel},
    {...mesh,polygon:face,box:(m,a,b,shade)=>box(m,...a,...b,{shade})},()=>{});
  const blue=k.marble.clone();
  blue.name='caldera-lapis';
  blue.color.setRGB(.028,.223,1.19);blue.roughness=.57;
  blue.userData.cpFinish='cement';

  function cross(x,y,z,scale){
    lathe(k.marble,x,y,z,[[0,.22],[.065,.211],[.146,.125],[.219,.098]],12);
    lathe(k.brass,x,y+.129,z,[[0,.146],[.055,.137]],12);
    const f=wall(x,y+.13,z);
    f.block(k.marble,0,0,0,.12*scale,1.14*scale,.106);
    f.block(k.marble,0,.69*scale,0,.76*scale,.119*scale,.11);
    f.block(k.brass,0,.661*scale,0,.178*scale,.178*scale,.135);
    for(const s of signs)f.block(k.marble,s*.344*scale,.633*scale,0,.088*scale,.23*scale,.127);
    f.block(k.marble,0,1.057*scale,0,.229*scale,.086*scale,.127);
    f.block(k.enamel,0,.708*scale,0,.084*scale,.084*scale,.15);
  }

  // Eight-point ceramic rosettes set in a returned stone bezel. The two
  // colours of each petal meet along a raised fold that catches raking sun.
  function rosette(f,u,v,r){
    const p=(a,s,d)=>f.p(u+r*s*cos(a),v+r*s*sin(a),d);
    for(let i=0;i<24;i++){
      const a=i*PI/12,b=a+PI/12;
      for(const [m,s,t,d,D] of [[k.marble,1,.89,0,.093],[k.brass,.89,.818,.093,.104]]){
        face(m,[p(a,s,d),p(b,s,d),p(b,t,D),p(a,t,D)],f.normal);
      }
      face(k.enamel,[p(a,.818,.104),p(b,.818,.104),p(0,0,.084)],f.normal);
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,tip=p(a,i%2?.59:.765,.119),base=p(a,0,.164);
      for(const s of signs)face(s===1?k.brass:k.marble,[base,p(a+s*.39,.316,.109),tip],f.normal);
    }
  }

  function lancet(f,u,v,w,h,lit=false){
    const {p,panel,normal}=f,r=w/2,spring=v+h-r;
    const point=(j,r,d)=>p(u+r*cos(j*PI/12),spring+r*sin(j*PI/12),d);
    const glass=lit?k.windowLit:k.glass;
    panel(k.shadow,u,v,.009,w+.12,h-r);
    panel(glass,u,v+.047,.017,w-.052,h-r-.047,.64);
    for(const s of signs){
      f.block(k.marble,u+s*(r+.036),v,.059,.099,h-r,.148,.89);
      f.block(k.enamel,u+s*(r-.014),v,.052,.045,h-r,.057);
    }
    for(let i=0;i<12;i++){
      face(glass,[p(u,spring,.017),point(i,r,.017),point(i+1,r,.017)],normal,.69);
      for(const [m,a,b,d,D] of [[k.enamel,r-.035,r+.01,.027,.081],[k.marble,r+.01,r+.01,.08,.132],
        [k.marble,r+.01,r+.09,.132,.132],[k.marble,r+.09,r+.09,.132,0]]){
        face(m,[point(i,a,d),point(i+1,a,d),point(i+1,b,D),point(i,b,D)],normal);
      }
    }
    f.block(k.marble,u,v-.068,.075,w+.31,.09,.234);
    f.block(k.enamel,u,v-.106,.045,w+.202,.039,.153);
    f.block(k.iron,u,v,.035,.031,h-.018,.031);
    for(const Y of [spring,(spring+v)/2])f.block(k.iron,u,Y,.04,w,.03,.03);
    // Leaded diamonds and a gilt fan. Keep the lit glass visible at dusk.
    const pitch=(spring-v)/2;
    for(const s of signs){
      beam(k.brass,p(u,spring,.044),point(6+s*3,r,.039),.012);
      for(let i=0;i<2;i++){
        const a=v+pitch*i,b=a+pitch*.5;
        const q=(dx,y)=>p(u+dx*s,y,.055);
        face(k.enamel,[q(.013,a),q(r-.03,b),q(r-.066,b),q(.013,a+.05)],normal);
        face(k.enamel,[q(.013,a+pitch),q(r-.03,b),q(r-.066,b),q(.013,a+pitch-.05)],normal);
      }
      f.block(k.marble,u+s*(r+.037),spring-.078,.075,.164,.084,.195);
    }
    f.panel(k.brass,u,spring-pitch-.052,.059,.105,.105);
  }

  function dome(x,y,z,r,rise){
    // Form the shallow plaster ribs in the shell itself. Taper them into
    // the crown and differentiate the radius for a smooth highlight even
    // where the two edges of the spherical UV chart meet.
    const ribs=r>2?12:8,geom=new T.SphereGeometry(1,ribs*8,r>2?18:11,0,2*PI,0,PI/2);
    const {uv,position,normal}=geom.attributes;
    const colours=new T.BufferAttribute(new Float32Array(uv.count*3),3);
    for(let i=0;i<uv.count;i++){
      const a=uv.getX(i)*2*PI,t=(1-uv.getY(i))*PI/2,s=sin(t),c=cos(t);
      const q=(1+cos(a*ribs))*.5,ridge=q**5,rad=1+.02*s*s*ridge;
      const slope=-.05*s*ribs*q**4*sin(a*ribs)/rad,meridian=.04*s*c*ridge/rad;
      const h=s-c*meridian,v=c+s*meridian,len=Math.hypot(h,slope,v);
      position.setXYZ(i,-rad*s*cos(a),rad*c,rad*s*sin(a));
      normal.setXYZ(i,(-h*cos(a)-slope*sin(a))/len,v/len,(h*sin(a)-slope*cos(a))/len);
      const wash=.82+.24*c+.07*cos(2*a)*s+s*(.58*ridge-.31*q*q);
      colours.setXYZ(i,wash,wash,Math.sqrt(wash));
      uv.setXY(i,a*r,(PI/2-t)*rise);
    }
    geom.setAttribute('color',colours);
    const shell=new T.Mesh(geom,blue);
    shell.position.set(x,y,z);shell.scale.set(r,rise,r);
    mesh.model(shell);geom.dispose();
    lathe(k.enamel,x,y-.087,z,[[0,r+.014],[.06,r+.086],[.097,r+.074]],48);
    lathe(k.marble,x,y-.23,z,[[0,r-.14],[.055,r+.047],[.13,r+.047],[.145,r+.021]],48);
    if(r>2)lathe(k.enamel,x,y+rise-.048,z,[[0,.407],[.065,.346],[.099,.223]],24);
  }

  function lanternDrum(x,y,z,r,height){
    const octagon=PI/8;
    lathe(k.plaster,x,y,z,[[-1.25,r],[height,r]],8,octagon);
    for(const v of [0,height-.22])
      lathe(k.marble,x,y+v,z,[[0,r+.02],[.105,r+.092],[.22,r+.092]],8,octagon);
    for(let i=0;i<8;i++){
      const a=i*PI/4,nx=sin(a),nz=cos(a),d=r*cos(octagon);
      const f=wall(x+d*nx,y,z+d*nz,nx,nz);
      lancet(f,0,.45,.608,height-.86,i%3===0);
      const [u,,v]=f.p(r*sin(octagon),0,0);
      const shaft=height-.4;
      lathe(k.marble,u,y+.2,v,[[0,.162],[.106,.162],[.212,.105],
        [shaft-.225,.086],[shaft-.131,.156],[shaft,.156]],8);
      lathe(k.enamel,u,y+height-.488,v,[[0,.111],[.069,.111]],8);
    }
    lathe(k.enamel,x,y+height-.233,z,[[0,r+.078],[.072,r+.087]],8,octagon);
    dome(x,y+height+.18,z,r+.064,r*.926);
    cross(x,y+height+.18+r*.926+.031,z,1.07);
  }

  function bell(x,y,z,r){
    lathe(k.iron,x,y-.17*r,z,[[0,.084*r],[.1*r,.163*r],[.32*r,.05*r],[1.69*r,.055*r]],10);
    lathe(k.brass,x,y,z,[[0,1],[.12,.99],[.22,.86],[.56,.68],[1.16,.53],[1.31,.34],[1.34,.19],[1.57,.153]]
      .map(([h,w])=>[h*r,w*r]),20);
    for(const [h,w] of [[.21,.89],[1.1,.57]])lathe(k.iron,x,y+h*r,z,[[0,r*w],[.046*r,r*w]],20);
  }

  function belfry(x,y,z){
    const f=wall(x,y,z),{block,p}=f;
    for(const [v,count,r,h] of [[0,2,.425,1.17],[1.92,1,.365,.81]]){
      const span=count*(2*r+.245)+.245;
      block(k.marble,0,v,0,span+.22,.103,.69);
      block(k.plaster,0,v+.099,0,span,.124,.56);
      block(k.enamel,0,v+.105,0,span+.064,.051,.601);
      for(let i=0;i<=count;i++){
        const u=(i-count/2)*(2*r+.245);
        block(k.plaster,u,v+.196,0,.245,h-.194,.472);
        block(k.marble,u,v+h-.076,0,.305,.09,.549);
        block(k.enamel,u,v+h-.132,0,.269,.062,.498);
        block(k.marble,u,v+.207,0,.289,.108,.535);
        for(const s of signs){
          block(k.marble,u,v+.301,s*.239,.141,h-.419,.045);
          block(k.brass,u,v+.219,s*.269,.085,.073,.013);
        }
      }
      for(let j=0;j<count;j++){
        const u=(j-(count-1)/2)*(2*r+.245);
        const arch=(i,d,R=r)=>p(u+R*cos(i*PI/14),v+h+R*sin(i*PI/14),d);
        for(let i=0;i<14;i++){
          const n=[cos((i+.5)*PI/14),sin((i+.5)*PI/14),0],R=r+.23;
          for(const s of signs){
            const d=s*.236,edge=(i,t)=>count===1?arch(i,d,t):p(u+r*cos(i*PI/14),v+1.92,d);
            face(k.plaster,[arch(i,d),arch(i+1,d),edge(i+1,R),edge(i,R)],[0,0,s]);
            face(k.marble,[arch(i,d*1.07),arch(i+1,d*1.07),arch(i+1,d*1.07,r+.084),arch(i,d*1.07,r+.084)],[0,0,s]);
          }
          face(k.marble,[arch(i,-.252),arch(i+1,-.252),arch(i+1,.252),arch(i,.252)],n.map(t=>-t),.76);
          if(count===1)face(k.marble,[arch(i,-.236,R),arch(i+1,-.236,R),arch(i+1,.236,R),arch(i,.236,R)],n);
        }
        block(k.wood,u,v+h-.024,0,2*r+.085,.105,.176);
        for(const s of signs){
          block(k.iron,u+s*r*.413,v+h-.042,0,.066,.136,.197);
          block(k.brass,u+s*r*.413,v+h+.007,0,.039,.04,.212);
          block(k.marble,u,v+h+r-.013,s*.25,.183,.159,.071);
          block(k.enamel,u,v+h+r+.025,s*.289,.094,.086,.013);
        }
        bell(...p(u,v+h-1.50*.59*r,0),.59*r);
      }
      if(count===2)for(let i=-1;i<=1;i++)block(k.plaster,i*(r*2+.245),v+h,0,.245,1.92-h,.472);
    }
    cross(x,y+3.27,z,.763);
  }

  function cornice(f,width){
    // A corbelled marble eave, picked out in the same glaze as the drum.
    f.block(k.marble,0,h-.349,.035,width,.197,.133,.86);
    f.block(k.enamel,0,h-.359,.066,width+.114,.06,.115);
    f.block(k.marble,0,h-.177,.082,width+.246,.064,.159);
    const count=Math.floor(width/.336);
    for(let i=0;i<count;i++){
      const u=((i+.5)/count-.5)*width;
      f.block(k.marble,u,h-.294,.114,.168,.126,.105);
    }
  }

  function pilaster(f,u){
    f.block(k.marble,u,.35,.071,.255,h-.686,.192,.89);
    f.block(k.marble,u,.35,.095,.418,.224,.224,.76);
    f.block(k.marble,u,.572,.093,.348,.135,.193);
    f.block(k.enamel,u,.706,.087,.281,.047,.18);
    f.block(k.enamel,u,h-.664,.092,.292,.088,.174);
    f.block(k.marble,u,h-.582,.085,.39,.143,.249);
    f.block(k.marble,u,h-.451,.098,.535,.101,.284);
  }

  function westArcade(f,left,right){
    const mid=(left+right)/2,r=(right-left)/2;
    const q=(i,w,d)=>f.p(mid+(r+w)*cos(i*PI/24),3.176+(1.15+w)*sin(i*PI/24),d);
    for(let i=0;i<24;i++){
      for(const [m,a,b,c,d,s] of [[k.marble,-.11,-.1,.004,.117,.76],[k.marble,-.1,.111,.117,.117,1],
        [k.marble,.111,.123,.117,.002,.91],[k.enamel,-.077,-.033,.121,.121,1]]){
        face(m,[q(i,a,c),q(i+1,a,c),q(i+1,b,d),q(i,b,d)],f.normal,s);
      }
    }
    f.block(k.marble,mid,4.197,.121,.225,.321,.118);
    f.panel(k.brass,mid,4.284,.183,.129,.131);
  }

  function entranceLeaf(s){
    const yaw=.038*s,w=.903,height=2.52,depth=.094;
    const origin=[cx+s*.455,y+.028,Z+.04];
    ornaments.doors(...origin,w,height,depth,yaw);
    // Fit the rivets to the rotated outer face of each wrought-iron strap.
    const f=wall(...origin,sin(yaw),cos(yaw)),d=depth/2+.05;
    for(const t of [.155,.61,.87]){
      for(const off of signs)f.panel(k.brass,s*.114,t*height+off*.075-.007,d+.004,.53,.014);
      for(const x of [-.105,.115,.335]){
        const tip=f.p(s*x,t*height,d+.035);
        const edge=i=>f.p(s*x+.033*cos(i*PI/4),t*height+.033*sin(i*PI/4),d);
        for(let i=0;i<8;i++)face(k.brass,[edge(i),edge(i+1),tip],f.normal);
      }
    }
  }

  box(k.marble,x-.114,roof-.126,z-.114,X+.114,roof+.04,Z+.114);
  vault(cx,roof,cz,2.13,(Z-z)/2+.06,1.77);
  // Separate the two crosses against the sea when approaching from A Long.
  belfry(X-1.11,roof+.028,Z-.477);
  lanternDrum(cx,roof+1.25,cz-1.04,2.984,2.77);
  const ax=x+1.13,az=cz+1.87;
  lathe(k.plaster,ax,roof+.019,az,[[0,1.064],[1.22,1.064]],24);
  lathe(k.marble,ax,roof+.032,az,[[0,1.179],[.121,1.167],[.214,1.07]],24);
  lathe(k.enamel,ax,roof+1.098,az,[[0,1.077],[.089,1.107]],24);
  // One recessed light per pair of flats on the smaller baptistry drum.
  for(let i=0;i<12;i++){
    const a=(i*2+.5)*PI/12,d=1.064*cos(PI/24),nx=sin(a),nz=cos(a);
    const f=wall(ax+d*nx,roof,az+d*nz,nx,nz);
    f.panel(k.enamel,0,.342,.012,.239,.652);
    f.panel(i%3===2?k.windowLit:k.glass,0,.381,.018,.164,.56,.45);
    f.block(k.marble,0,.285,.024,.358,.083,.111);
    f.block(k.marble,0,.957,.017,.315,.093,.114);
    f.block(k.brass,0,.59,.032,.187,.037,.024);
  }
  dome(ax,roof+1.399,az,1.098,.944);

  const front=wall(cx,y,Z);
  cornice(front,X-x);
  front.panel(k.shadow,0,.025,.029,1.833,2.556);
  ornaments.portal({id:'chapel',axis:'z',position:[cx,y,Z-.052],width:1.83,height:3.31,rise:.74,depth:.25,ring:.33});
  for(const s of signs){
    entranceLeaf(s);
    front.block(k.marble,s*1.08,.35,.023,.329,2.22,.153);
    front.block(k.marble,s*1.08,0,.06,.394,.35,.182,.6);
    lancet(front,s*2.648,1.147,.592,1.745);
    pilaster(front,s*3.807);
    rosette(front,s*2.648,3.965,.505);
    lamp(front,s*1.724,2.45);
  }
  front.block(k.marble,0,.007,.13,1.98,.078,.341);
  front.block(k.enamel,0,.029,.301,1.848,.028,.011);
  for(let j=-4;j<=4;j++)front.block(k.brass,j*.198,.085,.207,.093,.006,.041);
  const fan=(i,r)=>front.p(.915*r*cos(i*PI/16),2.57+.74*r*sin(i*PI/16),.082);
  for(let i=0;i<16;i++){
    face(i%2?k.enamel:k.glass,[fan(0,0),fan(i,1),fan(i+1,1)],front.normal);
    if(i%2===0)beam(k.brass,fan(0,0),fan(i,1),.018);
  }
  front.block(k.marble,0,2.521,.09,1.904,.065,.163);
  lancet(wall(cx,y,Z+.06),0,h+.145,.546,1.074,true);
  cross(cx,y+3.737,Z+.106,.84);
  // The eastern sacristy shares its wall with the house above A Short.
  const west=wall(x,y,cz,-1,0);
  cornice(west,Z-z);
  for(const u of [-2.83,0,2.83])lancet(west,u,1.57,.725,2.19,u===0);
  const bays=[-4.23,-1.415,1.415,4.23];
  for(const [i,u] of bays.entries()){
    pilaster(west,u);
    west.block(k.marble,u,3.088,.092,.382,.113,.228);
    if(i>0)westArcade(west,bays[i-1],u);
  }
  const rear=wall(cx,y,z,0,-1);
  cornice(rear,X-x);
  for(const u of [-2.09,0,2.09])lancet(rear,u,1.42,.692,2.29);
}
