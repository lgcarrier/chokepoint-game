import {crate,bottleCase,planter} from '../gorge/props.js';
import {fixturePrints} from './prints.js';

// Soft corners and a bevel around the edge of each boxed cushion.
function cushion(k,{face},a,y,c,b,t,e,cloth=k.canvas){
  const section=(h,s)=>{
    const r=.054;
    return [[a+r,h,c+s],[b-r,h,c+s],[b-s,h,c+r],[b-s,h,e-r],
      [b-r,h,e-s],[a+r,h,e-s],[a+s,h,e-r],[a+s,h,c+r]];
  };
  const rings=[section(y,.018),section(y+.023,0),section(t-.023,0),section(t,.026)];
  face(cloth,rings[0],[0,-1,0],.72);
  for(let n=1;n<rings.length;n++)for(let i=0;i<8;i++){
    const j=(i+1)%8,l=rings[n-1],u=rings[n];
    face(cloth,[l[i],l[j],u[j],u[i]],[l[j][2]-l[i][2],0,l[i][0]-l[j][0]],n===1?.68:n===2?.88:1);
  }
  face(cloth,rings[3],[0,1,0]);
}

function tentCard(id,k,{box},mark,x,y,z){
  box(k.wood,x-.16,y,z-.065,x+.16,y+.037,z+.065);
  box(k.brass,x-.135,y+.02,z-.014,x+.135,y+.431,z+.014);
  mark(id,x,y+.228,z+.018,.251,.387);
  mark(id,x,y+.228,z-.018,.251,.387,'north');
}

// Fixtures share the placement anchors and outer dimensions of the hit hulls.
function furnishings(p,k,mesh,mark){
  const {box,beam,lathe,face}=mesh,{kind,x,y,z,w,h,d}=p;
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
  const signs=[-1,1];
  if(kind==='crate')return crate(k,mesh,p);
  if(kind==='post'){
    const marble=z<17.5&&x>=41&&x<=57;
    box(marble?k.marble:k.wood,a,y,c,b,t,e);
    for(const v of [y+.012,t-.32]){
      box(marble?k.limestone:k.wood,a-.054,v,c-.054,b+.054,v+.28,e+.054,{shade:.68});
      box(k.brass,a-.058,v+.23,c-.058,b+.058,v+.27,e+.058);
    }
    if(marble)box(k.lantern,a+.08,y+1.34,e,b-.08,y+1.78,e+.04);
    return;
  }
  if(kind==='planter'){
    box(k.limestone,a,y,c,b,t-.08,e);
    box(k.darkStone,a-.06,t-.12,c-.06,b+.06,t,e+.06);
    box(k.gravel,a+.09,t-.055,c+.09,b-.09,t+.006,e-.09,{shade:.4});
    return;
  }
  if(kind==='stool'){
    lathe(k.iron,x,y,z,[[0,.26],[.05,.26],[.09,.096],[h-.12,.056],[h-.09,.25]],12);
    lathe(k.shutter,x,t-.095,z,[[0,.235],[.02,.264],[.068,.264],[.095,.234]],16);
    lathe(k.brass,x,t-.049,z,[[0,.267],[.012,.267]],16);
    lathe(k.brass,x,y+.22,z,[[0,.19],[.035,.19]],14);
    lathe(k.brass,x,y+.082,z,[[0,.106],[.05,.098]],12);
    return;
  }
  if(kind==='banquette'||kind==='massage'||kind==='chaise'){
    const bed=kind==='massage',chair=kind==='chaise',v=bed?t-.13:y+.33;
    for(const u of [a+.11,b-.11])for(const r of [c+.14,e-.14])
      box(k.wood,u-.062,y,r-.062,u+.062,v,r+.062);
    box(k.wood,a,v-.14,c,b,v,e);
    if(bed){
      box(k.wood,a+.04,y+.16,c+.06,b-.04,y+.21,e-.06,{shade:.7});
      cushion(k,mesh,a+.02,v,c,b-.02,t,e);
      box(k.enamel,a+.01,t-.006,c+.46,b-.01,t+.016,c+1.09);
      mark('batik',x,t+.021,c+.775,1.09,.55,'top');
      cushion(k,mesh,a+.13,t,c+.09,b-.13,t+.095,c+.46);
      for(const f of signs){
        const u=x+f*.565;
        box(k.enamel,u-.02,v-.03,c+.46,u+.02,t,c+1.09);
        box(k.brass,u-.023,v,c+.46,u+.023,v+.021,c+1.09);
      }
      for(const i of [-1,0,1])beam(k.canvas,[x-.31,y+.32,e-.51+i*.22],[x+.31,y+.32,e-.51+i*.22],.11,.11,12);
      beam(k.canvas,[x-.34,t+.11,e-.31],[x+.34,t+.11,e-.31],.11,.11,12);
      for(const u of [x-.23,x+.23])beam(k.shutter,[u-.015,t+.11,e-.31],[u+.015,t+.11,e-.31],.113,.113,12);
    }else if(chair){
      cushion(k,mesh,a+.054,v,c+.77,b-.054,v+.102,e-.031);
      beam(k.canvas,[x,t-.048,c+.029],[x,v+.05,c+.79],.433,.068);
      for(const u of [a+.04,b-.04])beam(k.wood,[u,t,c],[u,v,c+.8],.036);
      box(k.shutter,a+.052,v+.10,e-.55,b-.052,v+.128,e-.23);
      mark('band',x,v+.132,e-.39,.882,.27,'top');
      beam(k.canvas,[a+.12,v+.27,e-.39],[b-.12,v+.27,e-.39],.145,.145,12);
      for(const u of [a+.22,b-.22])beam(k.shutter,[u-.012,v+.27,e-.39],[u+.012,v+.27,e-.39],.149,.149,12);
    }else{
      const n=Math.round(w/.84);
      box(k.wood,a,v,c,b,t-.12,c+.14);
      for(let j=0;j<n;j++){
        const u=a+j*w/n,U=u+w/n-.013;
        cushion(k,mesh,u,v,c+.18,U,v+.19,e);
        cushion(k,mesh,u,v+.18,c+.04,U,t,c+.33);
      }
      for(const u of [a+.5,b-.5]){
        cushion(k,mesh,u-.255,v+.19,c+.33,u+.255,t+.046,c+.51,k.enamel);
        mark('batik',u,(v+.236+t)/2,c+.515,.43,t-v-.215);
      }
      // Handwoven throw continues down the front of each daybed.
      const r=x+(z>55&&z<65?-.31:.27);
      box(k.shutter,r-.36,v+.182,e-.97,r+.36,v+.213,e+.014);
      box(k.shutter,r-.36,y+.114,e+.003,r+.36,v+.21,e+.027);
      mark('batik',r,v+.217,e-.47,.692,.95,'top');
      mark('band',r,y+.219,e+.03,.692,.15);
      for(let j=0;j<10;j++){
        const u=r-.335+.074*j;
        face(k.canvas,[[u,y+.119,e+.029],[u+.026,y+.051+.02*Math.sin(j),e+.034],[u+.049,y+.119,e+.029]],[0,0,1]);
      }
    }
    return;
  }
  if(kind==='cart'){
    for(const u of [a+.1,b-.1])for(const v of [c+.09,e-.09]){
      beam(k.iron,[u-.052,y+.11,v],[u+.052,y+.11,v],.11,.11,10);
      beam(k.steel,[u-.068,y+.11,v],[u+.068,y+.11,v],.054,.054,8);
      beam(k.steel,[u,y+.15,v],[u,t,v],.043,.043,8);
    }
    for(const v of [y+.22,y+.78,t-.12])box(k.steel,a,v,c,b,v+.063,e);
    box(k.shutter,a+.1,y+.28,c+.07,b-.1,y+.72,e-.07);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const u=a+.126+j*.592+.018*Math.sin(j*z+i),v=y+.843+i*.149;
      box((i+j+Math.round(x))%7?k.canvas:k.enamel,u,v,c+.14,u+.556,v+.149,e-.12,{shade:.8+.072*i});
      for(const Z of [c+.136,e-.116])face(k.shutter,[[u+.1,v,Z],[u+.13,v,Z],[u+.13,v+.149,Z],[u+.1,v+.149,Z]],[0,0,Z<z?-1:1]);
    }
    for(const v of [c,e])beam(k.steel,[a,t-.046,v],[b,t-.046,v],.039,.039,8);
    for(const side of signs){
      const U=x+side*(w/2-.1),Z=z+side*(d/2-.07);
      mark('linen',U+.004*side,y+.512,z,.86,.227,side===1?'east':'west');
      mark('linen',x,y+.512,Z+.004*side,.94,.237,side===1?'south':'north');
      beam(k.lemon,[U,t-.046,c+.23],[U,t-.046,e-.23],.035,.035,8);
      for(const v of [c+.09,e-.09])beam(k.steel,[U,t-.046,v],[U,t-.046,z+(v>z?1:-1)*(d/2-.23)],.028);
    }
    return;
  }
  if(kind==='washer'){
    box(k.steel,a,y+.09,c,b,t-.076,e);
    box(k.iron,a-.008,y,c-.02,b+.008,y+.11,e+.008);
    box(k.shutter,a-.01,t-.082,c-.02,b+.01,t,e+.012);
    box(k.iron,x-.009,y,c-.008,x+.009,t,c);
    for(const side of signs)mark('vent',x+side*(w/2+.005),y+.4,z,1.15,.32,side===1?'east':'west');
    for(const u of [x-.619,x+.619]){
      for(const [m,r,offset] of [[k.iron,.493,0],[k.steel,.45,.044],[k.glass,.376,.085]])
        beam(m,[u,y+.97,c-offset],[u,y+.97,c-offset-.061],r,r,24);
      mark('drum',u,y+.97,c-.152,.731,.731,'north');
      mark('vent',u,y+.267,c-.007,.96,.214,'north');
      for(const i of signs)box(k.iron,u+.39,y+.97+i*.25-.061,c-.11,u+.51,y+.97+i*.25+.061,c);
      box(k.iron,u-.449,y+.84,c-.153,u-.372,y+1.1,c-.075);
      box(k.steel,u-.438,y+.89,c-.173,u-.381,y+1.05,c-.15);
      box(k.iron,u-.601,t-.42,c-.044,u+.601,t-.09,c);
      box(k.enamel,u-.49,t-.35,c-.05,u-.041,t-.18,c);
      mark('dial'+((Math.floor(x*2)+(u>x?1:0))%4),u-.265,t-.265,c-.054,.422,.15,'north');
      for(let i=0;i<4;i++)box(i?k.steel:k.goldLight,u+i*.105,t-.3,c-.063,u+i*.105+.058,t-.22,c-.05);
      beam(k.steel,[u+.471,t-.26,c-.041],[u+.471,t-.26,c-.09],.096,.096,12);
      box(k.wine,u+.465,t-.22,c-.096,u+.478,t-.183,c-.09);
    }
    return;
  }
  const stone=kind==='plinth';
  box(stone?k.limestone:k.wood,a,y,c,b,t-.1,e);
  box(k.darkStone,a-.035,y,c-.035,b+.035,y+.17,e+.035);
  box(k.marble,a-.07,t-.11,c-.07,b+.07,t,e+.07);
  for(const u of [a,b])for(const v of [c,e]){
    box(k.wood,u-.052,y+.17,v-.052,u+.052,t-.11,v+.052,{shade:.66});
    box(k.brass,u-.057,t-.265,v-.057,u+.057,t-.226,v+.057);
  }
  for(const v of [c,e]){
    if(!stone)for(let i=0;i<Math.floor(w/.143);i++){
      const u=a+.076+.143*i;
      box(k.wood,u,y+.16,v-.034,u+.057,t-.12,v+.034,{shade:.57+.22*Math.sin(i*2.1)});
    }
    box(k.brass,a,y+.2,v-.046,b,y+.235,v+.046);
    box(k.brass,a,t-.18,v-.045,b,t-.153,v+.045);
    if(kind!=='bar'){
      const m=stone?2:3,s=stone?.88:1.2;
      const side=v===c?-1:1,Z=v+side*.049;
      box(k.enamel,x-s,y+.34,Math.min(v,Z)-.011,x+s,y+.34+s/m*.5,Math.max(v,Z)+.011);
      for(let i=0;i<m;i++)mark('band',x-s+(2*i+1)*s/m,y+.34+.25*s/m,Z+side*.015,
        (s*2-.06)/m,s/m*.45,v===c?'north':'south');
    }
  }
  if(kind==='counter'||kind==='bar')bottleCase(k,mesh,a+.49,t,z);
  if(kind==='bar'){
    tentCard('menu',k,mesh,mark,a+1.25,t,z+.28);
    // Service left mid-pour. Two highballs with citrus wheels on a bar
    // mat, an iced shaker and a small bowl of cut fruit behind the rail.
    box(k.enamel,x-.52,t,z-.22,x+.56,t+.019,z+.48);
    for(const s of signs){
      const u=x+.198*s,v=z+.24+.056*s;
      lathe(k.brass,u,t+.019,v,[[0,.098],[.015,.098]],12);
      lathe(s>0?k.wine:k.tomato,u,t+.034,v,[[0,.055],[.153,.069],[.198,.073]],12);
      lathe(k.canvas,u,t+.232,v,[[0,.074],[.015,.07]],12);
      beam(k.wood,[u,t+.243,v],[u+.063*s,t+.37,v-.05],.009);
      beam(k.lemon,[u-.064*s,t+.247,v+.012],[u-.064*s,t+.247,v+.031],.054,.054,12);
    }
    lathe(k.steel,x+.38,t+.019,z-.08,[[0,.064],[.221,.088],[.295,.038],[.334,.039]],12);
    lathe(k.wood,x-.94,t,z+.11,[[0,.135],[.035,.146],[.146,.263]],12);
    for(let i=0;i<7;i++){
      const u=x-.94+.153*Math.sin(i*1.047),v=z+.11+.153*Math.cos(i*1.047);
      lathe(i%2?k.leaf:k.lemon,i?u:x-.94,t+.138,i?v:z+.11,[[0,.073],[.052,.067],[.084,.024]],8);
    }
    for(let i=0;i<5;i++){
      const u=b-.42-i*.28;
      lathe(i%2?k.enamel:k.wine,u,t,z,[[0,.065],[.195,.069],[.244,.024],[.32,.024]],9);
      lathe(k.marble,u,t+.044,z,[[0,.07],[.087,.07]],9);
      lathe(k.brass,u,t+.294,z,[[0,.028],[.033,.028]],8);
    }
    for(const u of [a+.6,b-.6])beam(k.brass,[u,y+.26,e],[u,y+.26,e+.13],.025,.025,8);
    beam(k.brass,[a,y+.26,e+.13],[b,y+.26,e+.13],.033,.033,8);
    // The mounts carry the projecting Laguna sign.
    for(const u of [x-1.21,x+1.21])box(k.iron,u-.062,y+.58,e,u+.062,y+1.09,e+.1);
  }
  if(kind==='counter'){
    tentCard('menu',k,mesh,mark,x-.56,t,z-.128);
    for(let i=0;i<3;i++){
      const u=b-.48-.38*i;
      lathe(k.shutter,u,t,z,[[0,.121],[.036,.132],[.078,.153]],12);
      lathe(k.canvas,u,t+.078,z,[[0,.053],[.138,.078]],10);
      lathe(k.brass,u,t+.19,z,[[0,.076],[.031,.083]],10);
    }
  }
  if(kind==='desk'){
    tentCard('spa',k,mesh,mark,b-.428,t,z+.11);
    box(k.shadow,x-.35,t,z-.1,x+.35,t+.042,z+.17);
    box(k.iron,x-.055,t,z,x+.055,t+.37,z+.05);
    box(k.iron,x-.422,t+.17,z-.06,x+.422,t+.65,z+.03);
    box(k.glass,x-.397,t+.191,z-.065,x+.397,t+.63,z-.06);
    box(k.shadow,x-.302,t,z-.38,x+.302,t+.034,z-.175);
    for(let i=0;i<4;i++)box(k.glass,x-.28,t+.034,z-.366+.045*i,x+.28,t+.046,z-.338+.045*i);
    mark('vent',x,t+.23,z+.034,.301,.047);
    lathe(k.brass,a+.36,t,e-.22,[[0,.141],[.044,.139],[.104,.085],[.143,.021],[.16,.039]],12);
    if(w>3){
      for(let i=0;i<3;i++){
        const u=x-1.47+i*.39;
        box(k.wood,u-.177,t,z-.223,u+.177,t+.081,z+.223);
        box(k.shadow,u-.141,t+.081,z-.206,u+.141,t+.088,z+.206);
        for(let j=0;j<=i;j++){
          const r=z+.12-j*.107;
          box(k.canvas,u-.084,t+.088,r-.053,u+.084,t+.105,r+.053);
          box(k.enamel,u-.085,t+.105,r-.028,u+.085,t+.109,r-.012);
        }
      }
      box(k.wine,x+.78,t,z-.194,x+1.48,t+.063,z+.298);
      box(k.canvas,x+.808,t+.063,z-.167,x+1.452,t+.068,z+.279);
      box(k.wine,x+1.122,t+.068,z-.168,x+1.136,t+.072,z+.28);
      beam(k.brass,[x+1.21,t+.079,z+.155],[x+1.409,t+.079,z+.01],.012);
    }
  }
  if(stone){
    planter(k,mesh,a+.38,t,z);
    // A teak amenity tray, fluted oil bottles and votives on a stone saucer.
    box(k.wood,b-1.15,t,z-.32,b-.135,t+.056,z+.32,{shade:.55});
    for(const u of [b-1.08,b-.204])box(k.brass,u-.013,t+.056,z-.32,u+.013,t+.069,z+.32);
    for(let i=0;i<3;i++){
      const u=b-.954+i*.19,h=.162+.057*i;
      lathe(k.enamel,u,t+.056,z-.066,[[0,.073],[h,.079],[h+.034,.036]],10);
      lathe(k.brass,u,t+.089+h,z-.066,[[0,.035],[.047,.035]],8);
      lathe(k.canvas,u,t+.101,z-.066,[[0,.081],[.082,.081]],10);
    }
    lathe(k.marble,b-.374,t+.056,z+.099,[[0,.128],[.039,.15]],12);
    for(const s of signs){
      const u=b-.374+.062*s,h=s>0?.194:.133;
      lathe(k.canvas,u,t+.095,z+.099,[[0,.053],[h,.053]],9);
      lathe(k.lantern,u,t+.095+h,z+.099,[[0,.014],[.036,.004]],6);
    }
  }
}

// All steam and return-air lines stay inside the vaults. The rectangular
// supply trunk stops at the pocket lintel instead of crossing the opening.
function laundry(k,{box,beam},mark){
  for(const [x,X,z] of [[45.18,69.01,62.58],[69.41,90.82,61.55]]){
    const n=Math.ceil((X-x)/2.6),span=(X-x)/n;
    box(k.steel,x,.281,z-.44,X,.671,z+.44);
    for(let i=0;i<n;i++){
      const u=x+span*(i+.5);
      box(k.iron,u-.024,.243,z-.467,u+.024,.75,z+.467);
      for(const v of [z-.493,z+.493])box(k.steel,u-.031,.222,v-.026,u+.031,.75,v+.026);
      box(k.steel,u-.061,.205,z-.53,u+.061,.236,z+.53);
      if(i%2===0){
        box(k.iron,u+.162,.237,z-.302,u+1.024,.298,z+.302);
        for(let j=0;j<10;j++)box(k.steel,u+.2+j*.08,.208,z-.266,u+.24+j*.08,.241,z+.266);
      }
    }
    for(const [m,v,r] of [[k.wine,z+.712,.079],[k.shutter,z+.967,.096]]){
      beam(m,[x,.444,v],[X,.444,v],r,r,8);
      for(let i=0;i<n;i++){
        const u=x+span*(i+.5);
        beam(k.steel,[u-.059,.444,v],[u+.059,.444,v],r+.017,r+.017,8);
        box(k.iron,u-.035,.49,v-.028,u+.035,.75,v+.028);
      }
    }
  }
  // Shutoff valves and gauge controls above each pair of washers.
  for(const x of [76,79,86.5,89.5]){
    for(const s of [-1,1]){
      const u=x+.746*s;
      beam(k.steel,[u,-.34,64.19],[u,.75,64.19],.089,.089,8);
      beam(k.iron,[u,-.29,64.19],[u,-.18,64.19],.126,.126,8);
      beam(s<0?k.wine:k.shutter,[u,-.006,64.19],[u,-.006,63.985],.072,.072,8);
      box(k.lemon,u-.118,-.025,63.948,u+.118,.016,63.994);
    }
    // Flush trench drain at the drip line, clear of the trolley wheels.
    box(k.iron,x-1.236,-2.5,62.809,x+1.236,-2.487,63.091);
    mark('vent',x,-2.481,62.95,2.41,.239,'top');
  }
  for(const z of [56.34,62.54]){
    box(k.iron,90.746,-2.136,z-.598,90.828,.156,z+.598);
    box(k.shutter,90.716,-2.053,z-.553,90.767,.078,z+.553);
    for(let i=0;i<16;i++){
      const v=-1.938+i*.122;
      box(k.steel,90.679,v,z-.503,90.734,v+.075,z+.503);
    }
  }
  box(k.iron,90.73,-1.066,58.13,90.824,.237,60.766);
  mark('laundry',90.722,-.415,59.448,2.565,1.233,'west');
  // Wayfinding at the foot of the stair. Leave the sign on the far wall
  // visible between two recessed banks of intake grilles.
  for(const [x,side] of [[50.14,1],[55.86,-1]]){
    for(const z of [65.97,70.38]){
      const u=x+side*.032;
      box(k.iron,u-.041,-.863,z-.933,u+.041,-.041,z+.933);
      box(k.steel,u-.052,-.832,z-.892,u+.052,-.072,z+.892);
      mark('vent',u+side*.057,-.452,z,1.683,.638,side===1?'east':'west');
    }
  }
  for(const x of [53,65,84]){
    const z=x===53?71.61:x===65?60.37:54.41;
    for(const u of [x-.816,x+.816]){
      box(k.iron,u-.806,-2.5,z-.142,u+.806,-2.487,z+.142);
      mark('vent',u,-2.481,z,1.561,.245,'top');
    }
  }
  for(const side of [-1,1]){
    const x=side===-1?68.929:69.491;
    for(let i=0;i<2;i++)mark('stripe',x,.273,59.12+i*1.76,1.748,.121,side<0?'west':'east');
    box(k.steel,x-.018,.435,59.66,x+.018,.672,60.34);
    box(k.iron,x-.026,.475,59.723,x+.026,.631,60.277);
    box(k.goldLight,x-.033,.496,59.817,x+.033,.61,60.183);
  }
}

export function fixtures(l,k,mesh,T){
  const {box,beam,lathe}=mesh;
  const mark=fixturePrints(T,mesh);
  for(const p of l.props)furnishings(p,k,mesh,mark);
  // The bottle rack is mounted over the counter, above player clearance.
  for(const x of [18.36,23.64])for(const z of [20.12,20.88])
    beam(k.brass,[x,5.35,z],[x,6.71,z],.035,.035,8);
  box(k.wood,18.18,5.32,20,23.82,5.42,21);
  for(const v of [20.049,20.951]){
    const edge=v<20.5?20:21;
    box(k.brass,18.221,5.35,edge-.014,23.779,5.378,edge+.014);
    beam(k.brass,[18.36,5.568,v],[23.64,5.568,v],.019);
    for(const x of [18.36,20.04,21.96,23.64])beam(k.brass,[x,5.42,v],[x,5.584,v],.025);
  }
  for(const x of [18.95,22.94]){
    box(k.brass,x-.571,5.279,20.637,x+.571,5.32,20.842);
    for(let i=-2;i<=2;i++){
      const u=x+i*.221;
      lathe(k.glass,u,5.279,20.735,[[-.284,.077],[-.168,.071],[-.104,.014],[-.015,.014],[0,.059]],8);
      lathe(k.brass,u,4.994,20.735,[[0,.079],[.012,.079]],8);
    }
  }
  for(let i=0;i<19;i++){
    const x=18.57+.27*i,h=.22+(i%4)*.055;
    lathe([k.enamel,k.wine,k.brass][i%3],x,5.42,20.63,[[0,.082],[h,.08],[h+.048,.032],[h+.13,.032]],8);
    lathe(k.canvas,x,5.51,20.63,[[0,.083],[.08,.083]],8);
    lathe(k.brass,x,5.42+h+.093,20.63,[[0,.039],[.039,.039]],8);
  }
  // The staff portal by the laundry is a fixed, open steel pocket frame.
  for(const z of [58.18,61.82]){
    box(k.iron,68.94,-2.5,z-.092,69.48,.75,z+.092);
    box(k.steel,68.898,-2.5,z-.045,69.52,.75,z+.045);
    for(let j=0;j<6;j++)box(k.lemon,68.884,-2.34+.14*j,z-.048,68.895,-2.28+.14*j,z+.048);
  }
  box(k.iron,68.94,.12,58.1,69.48,.75,61.9);
  laundry(k,mesh,mark);
  for(const [x,y,z] of [[18.32,3,18.25],[25.48,3,18.1],[46.09,2.5,10.46],[51.94,2.5,10.45],
    [65.1,2.5,17.3],[82.68,2.5,17.5],[90.6,2.5,25.22],[84.65,2.5,33.4],[74.12,2.5,25.2],
    [72.13,2.5,35.89],[38.47,0,82.54],[45.66,0,82.54]])planter(k,mesh,x,y,z);
  // Service panel recesses, ventilated louvres, insulated risers and valves.
  for(const [x,z,s] of [[47.7,56.17,1],[58,63.83,-1],[75.42,54.17,1],[89,54.17,1]]){
    const panel=(m,u,v,w,h,d)=>box(m,x+u-w/2,v,z+s*d-.04,x+u+w/2,v+h,z+s*d+.04);
    panel(k.iron,0,-2.5,2.07,2.75,.03);panel(k.steel,0,-2.45,1.88,2.6,.075);
    mark('hazard',x,-.721,z+s*.12,.368,.601,s>0?'south':'north');
    mark('vent',x,-.134,z+s*.12,1.114,.207,s>0?'south':'north');
    for(const y of [-2.222,-1.052,-.21])panel(k.iron,-.91,y,.059,.191,.084);
    for(let i=0;i<8;i++)panel(k.iron,0,-2.13+i*.064,1.18,.026,.12);
    panel(k.iron,.69,-1.27,.082,.39,.131);panel(k.lemon,.69,-1.08,.19,.05,.17);
    for(const u of [1.36,1.63]){
      const X=x+u;
      beam(k.steel,[X,-2.5,z+s*.143],[X,.75,z+s*.143],.087,.087,9);
      for(const y of [-2.2,-1.31,-.3,.38])beam(k.iron,[X,y,z+s*.143],[X,y+.08,z+s*.143],.117,.117,9);
    }
    beam(k.wine,[x+1.36,-.89,z],[x+1.36,-.89,z+s*.27],.167,.167,12);
    beam(k.steel,[x+1.36,-.89,z+s*.269],[x+1.36,-.89,z+s*.295],.071,.071,8);
    beam(k.iron,[x+1.36,-.89,z+s*.293],[x+1.36,-.89,z+s*.31],.038,.038,6);
  }
}
