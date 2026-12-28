import {bayouFinish} from '../bayou/bayou-finishes.js';

const signs=[-1,1];
const up=[0,1,0],down=[0,-1,0];

// Broad drifts survive on the north pitch. Two irregular contour rings let
// the tips settle into the flutes while the middle sits above the seams.
function snowbank(mesh,snow,point,u,v,rx,rz,seed){
  const ring=(i,scale)=>{
    const a=2*Math.PI*i/23;
    const edge=.85+.086*Math.sin(3*a+seed)+.07*Math.sin(7*a-seed)+.07*Math.cos(11*a);
    const d=scale*edge;
    return point(u+rx*d*Math.cos(a),v+rz*d*Math.sin(a),scale===1?-.008:.095+.012*Math.cos(5*a));
  };
  const center=point(u,v,.15);
  for(let i=0;i<23;i++){
    const a=ring(i,.75),b=ring(i+1,.75);
    mesh.face(snow,[a,b,center],up);
    mesh.face(snow,[ring(i,1),ring(i+1,1),b,a],up,.88);
  }
}

// Return the zinc channels towards the wall at the corners. The dining
// pavilion and porch intersect the south eaves, so omit the pipes there.
function eaves(mesh,k,tin,id,left,right,h,z,sign){
  const {beam,lathe}=mesh;
  const y=h-.118;
  beam(k.iron,[left,y,z],[right,y,z],.099,.084);
  beam(tin,[left,y+.06,z+sign*.082],[right,y+.06,z+sign*.082],.037,.047);
  const width=right-left,brackets=Math.ceil(width/2.65);
  for(let i=0;i<brackets;i++){
    const x=left+width*(i+.5)/brackets;
    beam(k.iron,[x,y-.055,z-.16*sign],[x,y-.055,z+.108*sign],.033,.055);
  }
  for(const x of [left+.95,right-.95]){
    if(sign>0&&((id==='hall'&&x>75)||(id==='lodge'&&x<63)))continue;
    const d=z-sign*.439;
    beam(tin,[x,y,z],[x,y-.44,d],.085,.085,8);
    lathe(tin,x,0,d,[[.28,.084],[y-.43,.084]],8);
    for(const at of [.62,y*.48,y-.54]){
      lathe(k.iron,x,at,d,[[0,.098],[.054,.098]],8);
      beam(k.iron,[x,at+.027,d],[x,at+.027,d-sign*.169],.034);
    }
    beam(tin,[x,.314,d],[x,.169,d+sign*.145],.085,.085,8);
  }
}

// A small accumulation still hangs from the colder ends of the roof.
function ice(mesh,k,left,right,z,h){
  for(const side of signs){
    const count=4+Math.floor(4.99*Math.abs(Math.sin(z*15.717+side)));
    for(let i=0;i<count;i++){
      const x=(side<0?left:right)-side*(.17+.139*i+.03*Math.sin(6.75*i));
      const len=.051+.322*(.5+.5*Math.sin(187.6*x+38*z))**3;
      mesh.lathe(k.snow,x,h,z,[[-len,.004],[.01,.04]],5);
    }
  }
}

// One continuous pitch per side with paired folded edge seams. Ribs, drips,
// fasteners and oxidation come from the galvanized sheets on Bayou.
function roof(mesh,k,tin,{id,x0,x1,z0,z1,h,rise},hall){
  const {face,beam,box}=mesh;
  const porch=id==='porch',left=x0-.5,right=porch?x1:x1+.5,width=right-left;
  const z=(z0+z1)/2,span=(z1-z0)/2,peak=h+rise;
  const pitch=rise/span,slope=Math.hypot(1,pitch);
  const closed=['barn','hall','lodge'].includes(id);
  const planes=[];
  for(const sign of signs){
    const point=(x,d,y)=>[x,peak-d*pitch+y,z+sign*d];
    // The porch and taffy shelter end against the west and south walls of
    // the dining hall. Only return the half-metre overhang past its corners.
    // The projection used for rain is unchanged under the higher hall roof.
    const north=id==='taffy'&&sign<0,edge=north?span:span+.5;
    const sheet=(a,b,c,d,y)=>[point(a,c,y),point(b,c,y),point(b,d,y),point(a,d,y)];
    planes.push(sheet(left,x1+.5,0,span+.5,.1));
    function cover(a,b,c,d){
      const u=c*slope,v=d*slope;
      face(tin,sheet(a,b,c,d,.1),up,1,[[a,u],[b,u],[b,v],[a,v]]);
      face(k.wood,sheet(a,b,c,d,-.022),down,.81,[[u,a-left],[u,b-left],[v,b-left],[v,a-left]]);
    }
    cover(left,right,0,edge);
    if(porch&&sign<0){
      cover(right,x1+.5,z-hall.z0,edge);
      beam(k.darkWood,point(x1+.5,z-hall.z0,-.048),point(x1+.5,edge,-.048),.084,.143);
    }
    if(north){
      cover(hall.x1,right,span,span+.5);
      beam(k.darkWood,point(hall.x1,span+.5,-.018),point(right,span+.5,-.018),.081,.117);
    }
    beam(k.darkWood,point(left,edge,-.018),point(right,edge,-.018),.081,.117);
    beam(k.wood,point(left,span,-.127),point(right,span,-.127),.15,.16);
    beam(tin,point(left,edge+.03,.05),point(right,edge+.03,.05),.072,.056);
    for(const end of [left,right]){
      beam(k.darkWood,point(end,0,-.048),point(end,edge+.05,-.048),.084,.143);
      beam(k.cream,point(end,0,.042),point(end,edge+.07,.042),.097,.059);
      const lip=end+(end===left?-.083:.083);
      beam(k.cream,point(lip,0,-.149),point(lip,edge+.02,-.149),.019,.024);
    }
    for(let x=left+.54;x<right-.1;x+=.54)
      beam(tin,point(x,0,.105),point(x,edge+.03,.105),.022,.036);
    const along=Math.ceil(span/1.45);
    for(let i=1;i<along;i++){
      const d=span*i/along;
      beam(k.darkWood,point(left,d,-.091),point(right,d,-.091),.082,.076);
    }
    if(closed)eaves(mesh,k,tin,id,left,right,h-pitch*.5,z+sign*(span+.64),sign);
    if(!north&&['barn','hall','woodshed','porch','taffy'].includes(id)){
      const d=closed?.671:.533;
      ice(mesh,k,left,right,z+sign*(span+d),h-pitch*.5-(closed?.19:.119));
    }
    if(id!=='cupola'){
      const count=Math.ceil(width/(sign>0?13:6));
      for(let i=0;i<count;i++){
        const seed=left*2.45+i*12.183+z*sign;
        const x=left+width*(i+.48+.09*Math.sin(seed))/count;
        const d=span*(.5+.23*Math.cos(seed*3.51));
        const pointOnSheet=(u,v,y)=>point(porch?Math.min(u,right):u,north?Math.min(v,span):v,y+.1);
        const rx=Math.min((.26+.11*Math.cos(seed*6.31))*width/count,3.7);
        const rz=Math.min(sign>0?1.24:1.97,.24*span)*(.81+.26*Math.sin(seed*3.68));
        snowbank(mesh,k.snow,pointOnSheet,x,d,rx,rz,seed);
        if(width>8){
          const a=Math.cos(seed*8.39)>0?1:-1;
          snowbank(mesh,k.snow,pointOnSheet,x-rx*.63*a,d+rz*.7,rx*.36,rz*.64,seed+1);
          snowbank(mesh,k.snow,pointOnSheet,x+rx*1.06*a,d-rz*.44,rx*.18,rz*.33,seed+2);
        }
      }
    }
  }
  beam(tin,[left-.04,peak+.1,z],[right+.04,peak+.1,z],.164,.108,8);
  beam(k.darkWood,[left,peak-.16,z],[right,peak-.16,z],.126,.16);

  if(closed){
    for(const sign of signs){
      const x=sign>0?x1:x0;
      face(k.wood,[[x,h-.06,z0],[x,h-.06,z1],[x,peak,z]],[sign,0,0]);
      for(let i=-Math.floor(span/.65);i<=Math.floor(span/.65);i++){
        const d=i*.65,y=peak-Math.abs(d)*pitch;
        if(y>h+.13)beam(k.wood,[x,h,z+d],[x,y-.057,z+d],.037,.052);
      }
      // A low bank of operable vent slats, under the peak.
      const w=Math.min(span*.27,1.42),y=h+rise*.23;
      box(k.darkWood,x-.054,y,z-w,x+.054,y+rise*.34,z+w,{shade:.29});
      for(let v=y+.075;v<y+rise*.34;v+=.14)
        beam(k.wood,[x+sign*.095,v,z-w],[x+sign*.095,v,z+w],.071,.038);
      const trim=x+sign*.153;
      for(const side of signs)
        beam(k.cream,[trim,y-.07,z+w*side],[trim,y+rise*.34+.07,z+w*side],.085);
      for(const v of [y-.038,y+rise*.34+.045])
        beam(k.cream,[trim,v,z-w-.21],[trim,v,z+w+.21],.092,.066);
      beam(k.darkWood,[trim,h,z0],[trim,h,z1],.08,.115);
      beam(k.cream,[trim,h+.103,z0],[trim,h+.103,z1],.086,.037);
    }
  }
  if(id==='cupola')return planes;

  // King-post trusses and knee braces are above the usable doorway volume.
  const count=Math.max(1,Math.round((x1-x0)/4));
  const tie=h-.21;
  for(let i=0;i<=count;i++){
    const x=x0+.04+i*(x1-x0-.08)/count;
    const cross=(m,y,a,b,w,t=w)=>beam(m,[x,y,z+a],[x,y,z+b],w,t);
    cross(k.wood,tie,-span-.2,span+.2,.16,.15);
    beam(k.darkWood,[x,tie-.12,z],[x,peak-.13,z],.118);
    for(const side of signs){
      const p=(d,y)=>[x,y,z+side*d];
      const overhang=id==='taffy'&&side<0&&x<hall.x1?0:.44;
      beam(k.wood,p(0,peak-.2),p(span+overhang,h-.2-overhang*pitch),.125,.14);
      if(span>3.1){
        beam(k.wood,p(.04,tie),p(.49*span,h+rise*.51-.19),.096);
        const q=.49*span;
        beam(k.darkWood,p(q,tie),p(q,h+rise*.51-.17),.082);
        beam(k.wood,p(span*.74,tie),p(q,h+rise*.51-.19),.087);
      }
      if(closed&&h>4.8){
        const d=span-.33;
        beam(k.darkWood,p(d,h-1.54),p(d-1.53,tie-.01),.132);
        beam(k.wood,p(d,h-1.62),p(d,h-.1),.148);
      }
      cross(k.iron,tie,side*(span-.5),side*(span-.37),.17,.167);
    }
  }
  return planes;
}

// Cut brass maple tail and arrow share a spindle with the ridge finial.
function weatherVane(mesh,k,x,y,z){
  const {beam,lathe,face}=mesh;
  const p=(u,v)=>[x-u*.96,y+v,z+u*.28];
  lathe(k.iron,x,y,z,[[.02,.227],[.18,.211],[.35,.047],[1.71,.039]],8);
  lathe(k.brass,x,y,z,[[.5,.051],[.64,.15],[.81,.15],[.94,.051]],10);
  lathe(k.brass,x,y,z,[[1.65,.043],[1.72,.091],[1.84,.027]],8);
  beam(k.iron,p(-1.18,1.38),p(1.09,1.38),.044);
  face(k.brass,[p(1.04,1.19),p(1.47,1.38),p(1.04,1.57)],[.28,0,.96]);
  const edge=[[0,1],[.19,.66],[.38,.78],[.27,.28],[.62,.51],[.66,.29],
    [.99,.34],[.83,.03],[.94,-.07],[.49,-.43],[.51,-.63],[0,-.54]];
  for(const s of signs)for(let i=1;i<edge.length;i++){
    const leaf=([u,v])=>p(-1.04+.48*s*u,1.38+.51*v);
    face(k.brass,[p(-1.04,1.38),leaf(edge[i-1]),leaf(edge[i])],[.28,0,.96]);
  }
}

// The louvred steam vent and the masonry flue distinguish the boiler barn
// and reception lodge from the otherwise similar dining hall roofline.
function rooftop(mesh,k,tin,r){
  const {box,beam}=mesh;
  const z=(r.z0+r.z1)/2,y=r.h+r.rise;
  if(r.id==='lodge'){
    const x=r.x1-2.25;
    box(k.darkStone,x-.38,y-1,z+.62,x+.38,y+.97,z+1.54);
    box(k.darkWood,x-.46,y+.93,z+.54,x+.46,y+1.08,z+1.62);
    box(k.iron,x-.31,y+1.08,z+.71,x+.31,y+1.26,z+1.45);
  }
  if(r.id!=='barn')return;
  const x=(r.x0+r.x1)/2;
  box(k.darkWood,x-3,y-.5,z-1.4,x+3,y+1.62,z+1.4);
  for(const side of signs){
    const a=z+1.4*side;
    box(k.darkWood,x-2.86,y+.15,a-.025,x+2.86,y+1.44,a+.025,{shade:.26});
    for(let i=0;i<4;i++){
      const u=x-3+i*2;
      beam(k.wood,[u,y-.34,a],[u,y+1.63,a],.1);
    }
    for(let i=0;i<8;i++)
      beam(k.wood,[x-2.89,y+.22+i*.16,a+.08*side],[x+2.89,y+.22+i*.16,a+.08*side],.082,.045);
    const end=x+3*side;
    for(let i=0;i<7;i++)
      beam(k.cream,[end+side*.042,y+.31+i*.155,z-1.31],[end+side*.042,y+.31+i*.155,z+1.31],.082,.038);
    mesh.face(k.wood,[[x+3*side,y+1.61,z-1.4],[x+3*side,y+1.61,z+1.4],[x+3*side,y+2.3,z]],[side,0,0]);
  }
  weatherVane(mesh,k,x,y+2.3,z);
  roof(mesh,k,tin,{id:'cupola',x0:x-3,x1:x+3,z0:z-1.4,z1:z+1.4,h:y+1.62,rise:.68});
}

export function buildRoofs(T,layout,k,lids){
  const tin=bayouFinish(T,'zinc');
  tin.name='sugar-galvanized-roof';
  tin.color.setHex(0xe2d3c5);
  tin.userData.cpFinish='steel';
  const planes=[],hall=layout.roofs.find(r=>r.id==='hall');
  for(const r of layout.roofs){
    planes.push(...roof(lids,k,tin,r,hall));
    rooftop(lids,k,tin,r);
  }
  return planes;
}
