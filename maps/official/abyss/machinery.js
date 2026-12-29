import { pipework } from './pipework.js';
import { serviceDetails } from './plant.js';

// One language of enamelled return pipes, bolted collars and hazard paint
// runs from the two open filter wells down into the lower pump gallery.
export function machinery(api){
  const {layout,kit:k,world,part,roofPart,fixture,sign}=api;
  pipework(api);
  const print=serviceDetails(api);
  const {beam,lathe}=world,pi=Math.PI;
  const red=k.red.clone(),ochre=k.yellow.clone(),pipe=k.silver.clone();
  red.color.setHex(0xbc452c);ochre.color.setHex(0xffa528);pipe.color.setHex(0x648497);
  const wheel=(x,y,z,r)=>{
    lathe(k.steel,x,y,z,[[-.16,.057],[0,.057],[.014,.084],[.034,.082]],10);
    for(let i=0;i<12;i++){
      const point=i=>[x+r*Math.cos(i*pi/6),y,z+r*Math.sin(i*pi/6)];
      beam(red,point(i),point(i+1),.026,.026,6);
      if(i%3===0)beam(red,[x,y,z],point(i),.019,.019,6);
    }
  };
  // Split flange, gasket and fasteners on the outside of each bend.
  function collar(x,y,z){
    beam(k.dark,[x,y,z-.086],[x,y,z+.086],.333,.333,20);
    for(const dz of [-.046,.046]){
      beam(k.silver,[x,y,z+dz-.024],[x,y,z+dz+.024],.355,.355,20);
    }
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      part('trim',x+.328*Math.cos(a),y+.328*Math.sin(a),z,.037,.037,.178,0,0,a);
    }
  }
  function bank({x,y,z,w,d},number){
    const run=d-1.5,Z=z-run/2;
    part('dark',x,y+.21,z,w,.42,d);
    part('steel',x,y+.43,z,w+.02,.066,d);
    part('steel',x,y+.98,z,.24,1.08,d-.92);
    for(const s of [-1,1]){
      part('yellow',x+s*w*.5,y+.32,z,.022,.064,d);
      for(const v of [Z+.132,Z+run-.132])collar(x+s*.337,y+1.27,v);
      for(const v of [Z-.41,Z+run+.41])
        lathe(k.trim,x+s*.337,y+.451,v,[[0,.334],[.067,.334],[.099,.308]],16);
      for(const t of [-1,1]){
        const v=z+t*run*.247;
        part('trim',x+s*.598,y+.75,v,.112,.56,1.056);
        part('silver',x+s*.661,y+.746,v,.029,.46,.963);
        for(let j=0;j<6;j++)part('dark',x+s*.679,y+.584+.063*j,v,.019,.033,.814);
      }
      for(let i=0;i<3;i++){
        const v=z+run*(i-1)*.412;
        part('dark',x+s*.53,y+.835,v,.22,.74,.14);
        beam(i===1?ochre:k.silver,[x+s*.337,y+1.27,v-.063],[x+s*.337,y+1.27,v+.063],.328,.328,16);
        for(const u of [-1,1])part('silver',x+s*.647,y+.67+u*.11,v,.026,.055,.056);
      }
      const v=z+s*run*.3;
      lathe(k.steel,x+s*.337,0,v,[[y+1.53,.147],[y+1.57,.153],[y+1.62,.087],[y+1.65,.087]],12);
      wheel(x+s*.337,y+1.755,v,.241);
      part('dark',x,y+.78,z+s*(d/2-.18),.62,.76,.28);
      part('silver',x,y+.77,z+s*(d/2-.036),.57,.689,.018);
      part('trim',x,y+.91,z+s*(d/2-.019),.431,.224,.024);
      sign('P  /  '+String(12+number),x,y+.91,z+s*d/2,.38,.119,s<0?pi:0,'#142532','#8decea');
      for(let i=0;i<3;i++)part(['cyan','gold','red'][i],x-.144+i*.144,y+.65,z+s*(d/2-.006),.066,.066,.041);
    }
  }
  layout.props.filter(p=>p.kind==='filter').forEach(bank);

  // The red-lit catwalk sits above a bank of pressure vessels. Capped
  // ducts, glass mesh and posts match the guard volumes at their lips.
  for(const [x,y,z,X,Y,Z] of layout.guards){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/1.7);
    const along=(t,h)=>[x+(X-x)*t,y+h,z+(Z-z)*t];
    for(let j=0;j<=n;j++){
      beam(k.dark,along(j/n,-.19),along(j/n,1.22),.052);
      beam(ochre,along(j/n,.19),along(j/n,1.22),.039);
    }
    for(const h of [.52,1.21])beam(ochre,along(0,h),along(1,h),.051,.051,8);
    beam(k.dark,along(0,.105),along(1,.105),.073,.1);
    for(let j=0;j<n;j++)beam(k.steel,along(j/n,.19),along((j+1)/n,1.15),.018);
    part('glass',(x+X)/2,y+.706,(z+Z)/2,X-x+.013,.96,Z-z+.013);
  }
  for(const x of [45.5,53.3]){
    for(const z of [12,16,20]){
      lathe(pipe,x,-1.75,z,[[0,1.18],[.24,1.18],[.32,1.04],[3.1,1.04],[3.21,1.09],[3.32,1.09],
        [3.36,1.01],[3.6,.87],[3.77,.51],[3.84,.38]],24);
      lathe(k.steel,x,2,z,[[0,.36],[.21,.36],[.26,.25],[.64,.25],[.68,.31],[.76,.31]],16);
      wheel(x,2.9,z,.44);
      for(const y of [-.85,.46,1.33])lathe(ochre,x,y,z,[[0,1.061],[.078,1.061]],24);
    }
    for(const s of [-1,1])beam(k.silver,[x+1.35*s,.67,9],[x+1.35*s,.67,22],.19,.19,12);
    for(const z of [11,19])fixture(x,2.8,z,0x5ab6ce,.86);
  }
  for(const x of [38.55,59.45]){
    for(const [height,radius,mat] of [[6.91,.341,k.steel],[7.79,.31,pipe],[8.43,.132,ochre]]){
      beam(mat,[x,height,4],[x,height,22],radius,radius,16);
      for(let z=4.6;z<=22;z+=2.35)beam(k.silver,[x,height,z],[x,height,z+.084],radius+.054,radius+.054,16);
    }
    for(let z=5;z<21;z+=3.75)part('trim',x,7.7,z,.97,2.56,.115);
  }
  for(const [i,y] of [5.8,6.7,7.6].entries()){
    beam(i===1?k.steel:pipe,[38,y,4.6],[60,y,4.6],.312,.312,36);
    for(const x of [42.5,47.3,52.2,56.45]){
      beam(k.trim,[x-.196,y,4.6],[x+.196,y,4.6],.339,.339,28);
      beam(i===1?ochre:k.teal,[x-.104,y,4.6],[x+.104,y,4.6],.348,.348,28);
      for(const s of [-1,1])part('silver',x+s*.148,y,4.947,.053,.067,.051);
    }
  }
  for(const x of [40,45,49.5,54,58]){
    for(const y of [5.8,6.7,7.6])beam(k.silver,[x,y,4.6],[x+.093,y,4.6],.37,.37,16);
    part('steel',x,6.7,4.2,.153,3.25,.35);
  }
  for(const z of [7,13,19]){
    roofPart('steel',49,9.96,z,22,.67,.43);
    for(const x of [39,49.8,59]){
      const v=z===7?4.22:z;
      const u=z===7?x:x===39?38.2:x===59?59.8:x;
      if(z!==7&&x===49.8)continue;
      part('dark',u,5.28,v,.39,.72,.42);
      part('gold',u,5.29,v,.442,.34,.458);
      for(const lift of [-.125,0,.125])part('steel',u,5.29+lift,v,.47,.023,.48);
      fixture(u,5.28,v,0xff4324,2.7);
    }
  }
  for(const x of [40.5,49.8,57.5]){
    for(const z of [10.2,16.8]){
      roofPart('steel',x,8.94,z,.055,4,.055);
      roofPart('trim',x,6.94,z,2.39,.22,.52);
      roofPart('light',x,6.81,z,2.16,.037,.28);
      fixture(x,6.8,z,0x86abda,.47);
    }
    for(const s of [-1,1]){
      const u=x+s*(x===49.8?1.67:2.34);
      part('yellow',u,3.006,15.5,.085,.01,12.94);
    }
  }
  for(const [x,X] of [[43,48],[51.6,55]]){
    const u=(x+X)/2;
    part('trim',u,6.1,21.885,X-x-.35,2.5,.15);
    sign(x<49?'F   /   01':'F   /   02',u,6.13,21.803,X-x-.61,1.32,pi,'#2a3941','#f7a65d');
  }

  // Instrument clusters and bundled leads run down from the pressure
  // headers. Needles, stamped calibration marks and isolation wheels share
  // the steel and enamel batches used by the pump housings.
  for(const [i,x] of [39,42.6,47.4,51.8,55.4,58.4].entries()){
    const z=4.13;
    part('dark',x,4.675,z,1.19,1.83,.23);
    part('steel',x,4.67,z+.12,1.12,1.77,.088);
    for(const s of [-1,1]){
      part('silver',x+s*.566,4.655,z+.143,.044,1.783,.067);
      for(const v of [3.873,5.448])part('trim',x+s*.512,v,z+.174,.037,.037,.024);
    }
    part('trim',x,5.26,z+.176,.92,.31,.041);
    sign('RÉSEAU    0'+(i+1),x,5.265,z+.199,.84,.224);
    for(const s of [-1,1]){
      const u=x+s*.27;
      beam(k.dark,[u,4.8,z+.17],[u,4.8,z+.23],.217,.217,24);
      beam(k.silver,[u,4.8,z+.23],[u,4.8,z+.261],.207,.207,24);
      print(s<0?'dialA':'dialB',u,4.8,z+.266,.372,.372);
      for(const side of [-1,1]){
        const x0=u+side*.08;
        beam(side<0?pipe:k.steel,[x0,3,z+.01],[x0,4.23,z+.01],.047,.047,8);
      }
      part('trim',u,4.409,z+.183,.343,.152,.047);
      for(let j=-1;j<=1;j++)part(j===1?'red':i%2===0?'gold':'cyan',u+j*.094,4.41,z+.221,.056,.069,.044);
    }
    for(let j=0;j<6;j++)part('dark',x,3.95+j*.043,z+.165,.854,.016,.025);
  }
  for(const [x,X] of [[43,48],[51.6,55]]){
    for(const s of [x+.42,X-.42]){
      for(const v of [14,19]){
        beam(k.steel,[s,-1.75,v],[s,4.96,v],.117,.117,12);
        beam(ochre,[s,4.91,v],[s,4.91,22],.092,.092,12);
        for(const y of [1.36,2.9,4.84])lathe(k.silver,s,y,v,[[0,.154],[.114,.154]],12);
      }
    }
  }
  for(const z of [7.6,12.3,17.6,20.9]){
    roofPart('steel',49,8.72,z,22,.144,.23);
    for(const x of [40,49,58]){
      roofPart('dark',x,9.82,z,.113,2.36,.12);
      for(const s of [-1,1])roofPart('steel',x+s*.774,9.76,z,.11,2.5,.112,0,0,-s*.65);
    }
  }
  // Side services are carried by brackets fixed into the concrete returns.
  for(const [x,z,Z,y,side] of [[78,58,69,-1.5,1],[93,58,69,-1.5,-1],[46,46,61,-2.8,1],[60.4,56,71,-2.8,-1]]){
    for(const lift of [.76,1.05,1.27,2.08]){
      const r=lift===.76?.112:.049;
      beam(lift===1.27?ochre:pipe,[x+.143*side,y+lift,z],[x+.143*side,y+lift,Z],r,r,10);
    }
    for(let v=z+.7;v<Z;v+=2.4){
      part('dark',x+.052*side,y+1.45,v,.11,1.73,.12);
      for(const dy of [.76,1.05,1.27,2.08])
        beam(k.silver,[x+.143*side,y+dy,v-.052],[x+.143*side,y+dy,v+.052],dy===.76?.14:.072,dy===.76?.14:.072,10);
    }
  }
  // Parallel returns stay above standing head height. Their rack lines
  // continue across the two separated passages into the boiler room.
  function overhead(x,z,Z,y){
    for(const [dx,r,mat] of [[-.53,.173,pipe],[0,.215,k.steel],[.47,.108,ochre]]){
      beam(mat,[x+dx,y,z],[x+dx,y,Z],r,r,12);
      for(let v=z+.63;v<Z;v+=3.44)
        beam(k.dark,[x+dx,y,v-.052],[x+dx,y,v+.052],r+.038,r+.038,12);
    }
    for(let v=z+.63;v<Z;v+=3.44){
      part('silver',x,y-.284,v,1.62,.058,.12);
      const ceil=y<0?.1:v<58||v>69?3:2.65;
      for(const side of [-1,1])part('trim',x+side*.76,(ceil+y-.28)/2,v,.036,ceil-y+.28,.052);
    }
  }
  for(const x of [79.1,91.84])overhead(x,46,86,2.27);
  for(const x of [47.05,52.9,59.39])overhead(x,46,71,-.19);
  for(const z of [52.47,54.94]){
    beam(pipe,[60.48,1.31,z],[72,1.31,z],.134,.134,12);
    for(const x of [61.17,63.51,65.85,68.19,70.53]){
      part('steel',x,1.479,z,.112,.384,.137);
      beam(k.silver,[x-.076,1.31,z],[x+.076,1.31,z],.173,.173,12);
    }
  }
  function lamp(x,y,z,cool){
    part('trim',x,y,z,2.2,.134,.45);
    for(const a of [-.113,.113])part(cool?'light':'gold',x,y-.079,z+a,2.011,.025,.088);
    for(const a of [-.93,.93])part('silver',x+a,y-.025,z,.068,.17,.48);
    fixture(x,y,z,cool?0x8ed8ff:0xffac5a,cool?.98:1.55,false,true);
  }
  for(const x of [81.36,85.04,89.5])for(const z of [49,55,72,78,84])lamp(x,2.88,z,z===55||x===85.04);
  for(const x of [81.4,89.5])for(const z of [60,66])lamp(x,2.52,z,z===60);
  for(const x of [49.53,56.2])for(const z of [48,54.6,60.9,68])lamp(x,-.018,z,z===60.9);
  for(const [x,z,y] of [[64,53.7,1.51],[69.5,53.7,1.51],[69.5,82.9,3.84],[75,82.9,3.84]])lamp(x,y,z,false);
  for(const [x,z,y,word] of [[85.43,68.96,.5,'02    /    FILTRATION'],[85.5,58.04,.47,'03    /    VANNES'],
    [49,46,-1,'04    /    POMPES'],[86.3,46,.34,'02    /    RÉCIF']]){
    const dir=z===58.04?-1:1;
    part('trim',x,y,z+dir*.07,3.14,.64,.089);
    sign(word,x,y,z+dir*.12,2.98,.53,dir>0?0:pi,'#34281e','#ffc177');
  }
  for(const {x,z,X,Z,ya,yb,across,kind} of layout.ramps){
    if(kind==='garden'||kind==='public')continue;
    const p=(s,t,h)=>[across?x+t*(X-x):s<0?x+.115:X-.115,ya+(yb-ya)*t+h,
      across?s<0?z+.115:Z-.115:z+t*(Z-z)];
    for(const s of [-1,1]){
      beam(k.silver,p(s,.035,1.03),p(s,.965,1.03),.037,.037,8);
      for(const t of [.09,.5,.91]){
        const [u,y,v]=p(s,t,1);
        part('trim',u,y-.146,v,.061,.27,.061);
        part('dark',u,y+1.12,v,across?.53:.11,.24,across?.11:.53);
        part(kind==='service'?'gold':'cyan',u,y+1.12,v,across?.42:.124,.082,across?.124:.42);
        fixture(u,y+1.12,v,kind==='service'?0xffbe76:0x90d3ff,.83,!across,kind==='service');
      }
    }
  }
  for(const [x,z] of [[46,64],[52,64],[46,71],[52,71],[42,32],[49,32],[56,32],[62,17.9],[65.8,24.5]]){
    const h=x>60?6.7:5.7;
    roofPart('dark',x,h,z,3,.41,.6);
    roofPart('cyan',x,h-.211,z,2.45,.034,.21);
    fixture(x,h,z,0x63eaff,.98);
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=49+6.98*s,z=88+3.98*t;
    part('teal',x-s*1.2,.005,z,2.45,.01,.064);
    part('teal',x,.005,z-t*.68,.064,.01,1.36);
    for(let i=0;i<4;i++)part('cyan',x-s*(.13+i*.18),.013,z,.082,.006,.065);
  }
  for(const x of [44,45,46]){
    part('trim',x,2.04,69,.38,.46,2.34);
    part('teal',x,2.25,69,.32,.17,2.16);
  }
  sign('PASSERELLE   /   01       •       REQUINS',49,5.1,62.06,5.31,.59,0,'#06374b');
  part('trim',49,4.86,75.89,3.5,.55,.2);
  sign('BILLETTERIE    ↑',49,4.86,75.782,3.26,.36,pi);
}
