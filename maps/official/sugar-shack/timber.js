import {buildRoofs} from './timber-roofs.js';
import {glazing,placards,chalkboard} from './timber-graphics.js';

const sides=[-1,1],uv=[[0,0],[1,0],[1,1],[0,1]];

// Wall-local axes are right, up, outward. The origin is on the face of the
// collision brush rather than its centre so aprons stop at the door reveal.
function facade(draw,x,z,nx,nz){
  const p=(u,y,d)=>[x+u*nz+d*nx,y,z-u*nx+d*nz];
  function block(m,u,y,d,w,h,t,shade=1){
    const [a,,b]=p(u,y,d),dx=(nx?t:w)/2,dz=(nx?w:t)/2;
    draw.box(m,a-dx,y,b-dz,a+dx,y+h,b+dz,{shade});
  }
  function panel(m,u,y,d,w,h,chart=uv){
    draw.face(m,[p(u-w/2,y,d),p(u+w/2,y,d),p(u+w/2,y+h,d),p(u-w/2,y+h,d)],[nx,0,nz],1,chart);
  }
  function brace(m,u,y,U,Y,d,r,t=r){draw.beam(m,p(u,y,d),p(U,Y,d),t,r);}
  function stud(m,u,y,d,r,t){
    draw.beam(m,p(u,y,d),p(u,y,d+t),r,r,r>.05?8:6);
  }
  return {block,panel,brace,p,stud};
}

// Reuse the grain and relief of the sawn lumber. The stain colours are
// multipliers on the base timber in linear space, including its dark knots.
function finishes(wood){
  function stain(name,r,g,b){
    const m=wood.clone();
    m.name='sugar-'+name;m.userData.cpFinish='wood';m.userData.sugarJoinery=true;
    m.color.setRGB(r,g,b);
    return m;
  }
  return {
    cream:stain('buttermilk',2.66,2.88,3.18),
    red:stain('barn-red',1.06,.19,.19),
    green:stain('balsam',.12,.61,.92)
  };
}

function sash(k,glass,f,u,y,w,h,outside,shutters,curtains){
  const {block}=f;
  block(k.darkWood,u,y-.11,.038,w+.23,h+.22,.084,.42);
  glass(f,u,y,.083,w,h,curtains,outside);
  for(const s of sides){
    block(k.cream,u+s*(w/2+.036),y-.09,.102,.103,h+.19,.112);
    block(k.darkWood,u+s*(w/2-.031),y,.104,.028,h,.052,.77);
    if(!shutters)continue;
    const center=u+s*(w/2+.453);
    // Three vertical planks, iron pintles and a pair of strap hinges.
    block(k.darkWood,center,y,.055,.655,h,.06,.51);
    for(let i=-1;i<=1;i++)
      block(shutters,center+i*.216,y,.104,.208,h,.054,.96+.09*Math.sin(7*u+2*s+i));
    for(const v of [.156,.84]){
      block(shutters,center,y+v*h-.06,.14,.665,.12,.041,1.22);
      block(k.iron,center-s*.11,y+v*h-.022,.17,.49,.044,.029);
    }
  }
  block(k.cream,u,y-.101,.093,w+.31,.096,.204);
  block(k.darkWood,u,y-.16,.086,w+.18,.06,.143);
  block(k.cream,u,y+h-.008,.096,w+.21,.12,.133);
  block(k.darkWood,u,y+h+.107,.114,w+.37,.051,.219);
  block(k.cream,u,y,.108,.052,h,.066,.89);
  for(const t of [1/3,2/3])block(k.cream,u,y+h*t-.021,.111,w,.042,.056,.87);
}

function wallBays(k,glass,f,width,h,outside,doors,building,entry=false){
  const {block,brace,p}=f;
  // Clamped board-and-batten siding outside, horizontal chair rail inside.
  if(outside){
    for(let i=.39;i<width-.23;i+=.66)
      block(k.wood,i-width/2,.37,.021,.065,h-.55,.051,.81);
  }else{
    block(k.darkWood,0,.92,.033,width,.12,.084,.87);
    block(k.wood,0,1.04,.046,width,.036,.108);
  }
  block(k.darkWood,0,h-.47,.055,width,.25,.145,.84);
  const count=entry?3:Math.max(1,Math.round(width/4.3));
  for(let i=0;i<=count;i++){
    const u=(i/count-.5)*(width-.34);
    const behindDoor=offset=>{
      const [x,,z]=p(offset,0,0);
      return doors.some(d=>d.axis==='x'? Math.abs(z-d.z)<.3&&Math.abs(x-d.x)<d.w+.98
        : Math.abs(x-d.x)<.3&&Math.abs(z-d.z)<d.w+.98);
    };
    const base=outside&&behindDoor(u)?3.87:.35;
    block(k.wood,u,base,.066,.218,h-.13-base,.158,.79);
    if(h>4){
      for(const s of sides){
        if((s===1&&i<count)||(s===-1&&i>0))
          brace(k.darkWood,u,h-1.48,u+s*Math.min(width*.26,.99),h-.35,.083,.081,.065);
      }
    }
    if(i===count||width<3.75)continue;
    const middle=u+(width-.34)/count/2;
    if((entry&&Math.abs(middle)<1)||(outside&&behindDoor(middle)))continue;
    const stain=building==='hall'?k.green:k.red;
    sash(k,glass,f,middle,h>4?1.36:1.12,1.43,h>4?1.86:1.54,outside,outside&&stain,building!=='barn');
  }
}

// Door leaves are fixed fully open, with their pull handles and steel
// runners on the exterior. Only the wooden jamb turns into the reveal.
function portal(k,f,w,h,outside,sliding,stain){
  const {block,brace,stud}=f,half=w*.5;
  block(k.darkWood,0,h+.004,.075,w+.57,.22,.16);
  for(const s of sides){
    block(k.darkWood,s*(half+.124),.01,.06,.24,h,.123);
    block(k.cream,s*(half+.045),0,.132,.08,h,.056);
    if(!outside||!sliding){
      block(stain,s*(half+.167),0,.132,.15,h,.071);
      for(const y of [.19,h-.31]){
        block(k.iron,s*(half+.165),y,.17,.163,.123,.035);
        stud(k.brass,s*(half+.154),y+.06,.185,.024,.018);
      }
      continue;
    }
    const x=s*(half*1.5+.067),span=half-.11;
    block(k.darkWood,x,.045,.107,span,h-.064,.068,.42);
    const boards=Math.round(span/.21);
    for(let j=0;j<boards;j++){
      const u=x+span*((j+.5)/boards-.5);
      block(stain,u,.068,.154,span/boards-.009,h-.116,.041,.96+.09*Math.sin(7*u));
    }
    for(const sign of sides){
      const post=x+sign*(half-.25)/2;
      block(stain,post,.05,.194,.148,h-.068,.055,1.2);
      const roller=x+sign*(half-.69)/2;
      block(k.iron,roller,h-.21,.224,.09,.57,.045);
      stud(k.iron,roller,h+.354,.115,.095,.127);
      stud(k.brass,roller,h+.354,.242,.033,.022);
      for(const t of [-.153,.026])stud(k.brass,roller,h+t,.24,.022,.013);
      for(const y of [.178,h-.155]){
        block(k.iron,post-sign*.158,y-.034,.241,.45,.068,.023);
        for(const dx of [0,.32])stud(k.brass,post-sign*dx,y,.25,.02,.014);
      }
    }
    for(const y of [.1,h-.23])block(stain,x,y,.2,half-.14,.165,.064,1.22);
    brace(k.cream,x+s*(half/2-.2),.255,x-s*(half/2-.2),h-.24,.194,.081,.023);
    const hand=s*(half+.27);
    block(k.iron,hand,.94,.205,.105,.48,.061);
    for(const y of [.986,1.368])block(k.iron,hand,y,.25,.068,.06,.106);
    brace(k.brass,hand,1.034,hand,1.381,.286,.025);
    block(k.iron,x,h+.227,.121,half+.23,.107,.156);
  }
  if(outside&&sliding)block(k.iron,0,h+.226,.131,w,.107,.16);
}

function reception(k,glass,f){
  f.block(k.darkWood,0,.03,.021,1.72,2.58,.049);
  f.block(k.red,0,.045,.052,1.4,2.41,.041);
  sash(k,glass,f,0,1.12,.86,1.1,true,null,true);
  for(const s of sides)f.block(k.darkWood,s*.56,.115,.11,.1,2.3,.04);
  for(const y of [.14,.86,2.33])f.block(k.darkWood,0,y,.121,1.19,.11,.063);
  f.block(k.brass,.539,1.03,.146,.068,.18,.046);
  f.block(k.brass,.47,1.11,.176,.17,.043,.036);
}

// The crossed ash hoops and woven rawhide hang on the wall post between
// the two central windows. Keep the bindings within the frame depth.
function snowshoes(k,f){
  const ribs=[[-.76,.018],[-.43,.036],[-.22,.138],[.06,.209],[.36,.197],[.53,.135],[.61,.062],[.62,0]];
  for(const side of sides){
    const d=.205+.035*side;
    const at=(u,h)=>[u*.821+side*h*.57,2.16+h*.821-side*u*.57];
    const rod=(m,a,b,r,depth=d)=>f.brace(m,...at(...a),...at(...b),depth,r,.009);
    for(const direction of sides){
      for(let i=1;i<ribs.length;i++){
        const [y,w]=ribs[i-1],[Y,W]=ribs[i];
        rod(k.wood,[direction*w,y],[direction*W,Y],.024);
        const n=Math.ceil((Y-y)*21);
        for(let j=0;j<n;j++){
          const x=w+(W-w)*j/n,h=y+(Y-y)*j/n;
          rod(k.brass,[direction*x,h],[0,h+(direction*.07)],.005);
        }
      }
    }
    for(const [h,w] of [[-.22,.138],[.36,.197]])rod(k.wood,[-w,h],[w,h],.019);
    rod(k.darkWood,[-.18,.05],[.18,.05],.042,d+.012);
  }
}

// Eight folded points of a tin barn star. The centre and ridges stand
// proud of the wall, leaving the perimeter seated on the painted plaque.
function barnStar(k,draw,f,y,stain){
  const {block,p}=f;
  block(k.darkWood,0,y-.933,.092,1.87,1.866,.191);
  block(k.cream,0,y-.863,.192,1.735,1.726,.031);
  block(stain,0,y-.814,.209,1.63,1.628,.024);
  const point=(angle,r,d)=>p(Math.sin(angle)*r,y+Math.cos(angle)*r,d);
  const center=p(0,y,.311),tip=p(0,0,1),base=p(0,0,0);
  const normal=tip.map((x,i)=>x-base[i]);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    for(const s of sides){
      draw.face(k.brass,[center,point(a,.765,.217),point(a+s*Math.PI/8,.335,.218)],
        normal,s<0?.56:1.16);
    }
  }
}

// Position the light source just below the shade. Use the same projection
// from the face of the wall for the sockets and the local light budget.
const brackets=[[18,42,0,1],[24,42,0,1],[39,25.2,1,0],[39,32.8,1,0],
  [63,32.7,-1,0],[63,39.3,-1,0]];
const reach=.38,bulb=4.37;
export const trackLampSites=brackets.map(([x,z,nx,nz])=>({
  x:x+reach*nx,y:bulb-.15,z:z+reach*nz,color:0xffba6a,power:1.14
}));

function trackLamps(k,mesh){
  for(const [x,z,nx,nz] of brackets){
    const f=facade(mesh,x,z,nx,nz),pt=(d,y)=>f.p(0,y,d);
    f.stud(k.iron,0,4.57,.015,.16,.115);
    mesh.beam(k.iron,pt(.11,4.57),pt(reach,4.67),.033,.033,6);
    mesh.beam(k.iron,pt(reach,4.67),pt(reach,bulb+.08),.033,.033,6);
    const [u,y,v]=pt(reach,bulb);
    mesh.lathe(k.iron,u,y,v,[[.045,.247],[.077,.251],[.185,.065]],12);
    mesh.lathe(k.lantern,u,y,v,[[-.08,.04],[-.014,.088],[.065,.073]],8);
  }
}

// Glass globes and ceramic sockets are suspended directly from the
// catenary. The two shorter runs stop at the brackets of the signboards.
function festoons(k,mesh,roofs){
  function line(x,z,X,Z,h){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/.67);
    const point=t=>[x+(X-x)*t,h-1.21*t*(1-t),z+(Z-z)*t];
    for(let i=1;i<=n;i++){
      const next=point(i/n);
      mesh.beam(k.iron,point((i-1)/n),next,.014);
      if(i===n)continue;
      const [a,y,b]=next;
      mesh.lathe(k.iron,a,y,b,[[-.083,.036],[.012,.03]],5);
      mesh.lathe(k.lantern,a,y,b,[[-.211,.021],[-.184,.067],[-.113,.064],[-.075,.028]],7);
    }
  }
  const {porch,taffy}=roofs;
  line(porch.x0,porch.z0+.18,porch.x0,porch.z1-.18,porch.h-.324);
  for(const {x0,x1,z1,h} of [porch,taffy])for(const s of sides){
    const a=s>0?x1-.14:x0+.14,b=(x0+x1)/2+s*2.47;
    for(const x of [a,b])mesh.beam(k.iron,[x,h-.327,z1+.4],[x,h-.105,z1+.482],.022);
    line(a,z1+.4,b,z1+.4,h-.31);
  }
}

function lanterns(k,layout,mesh){
  const {beam,lathe}=mesh;
  for(const [x,y,z] of layout.lamps){
    const roof=layout.roofs.find(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);
    if(!roof)continue;
    const {z0,z1,h,rise}=roof,top=h+rise*(1-Math.abs(2*z-z0-z1)/(z1-z0));
    beam(k.iron,[x,y+.21,z],[x,top,z],.022);
    lathe(k.iron,x,y,z,[[.07,.359],[.107,.368],[.13,.289],[.246,.082],[.312,.078]],12);
    lathe(k.lantern,x,y,z,[[-.22,.061],[-.178,.123],[-.069,.155],[.082,.13]],10);
    lathe(k.brass,x,y,z,[[-.241,.07],[-.214,.096]],10);
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5,dx=Math.cos(a),dz=Math.sin(a);
      beam(k.iron,[x+dx*.075,y-.23,z+dz*.075],[x+dx*.204,y+.088,z+dz*.204],.013);
    }
  }
}

export function buildTimber(G,root,layout,k,draw,lids){
  k={...k,...finishes(k.wood)};
  const sign=placards(G.THREE,k),glass=glazing(G.THREE);
  const rainFaces=buildRoofs(G.THREE,layout,k,lids);
  const roofs=Object.fromEntries(layout.roofs.map(r=>[r.id,r]));
  for(const {building,min,max} of layout.walls){
    if(!['barn','hall'].includes(building)||min[1]>.1||max[1]<4)continue;
    const x=(min[0]+max[0])/2,z=(min[2]+max[2])/2;
    const w=max[0]-min[0],d=max[2]-min[2],r=roofs[building];
    const nx=w<d?Math.sign(2*x-r.x0-r.x1):0,nz=w>=d?Math.sign(2*z-r.z0-r.z1):0;
    for(const s of sides){
      const f=facade(draw,x+s*nx*w/2,z+s*nz*d/2,s*nx,s*nz);
      wallBays(k,glass,f,Math.max(w,d),r.h,s===1,layout.doors,building);
    }
  }
  for(const {building,x,z,w,h,axis} of layout.doors){
    const r=roofs[building];
    if(!r||!['barn','hall'].includes(building))continue;
    const nx=axis==='z'?Math.sign(2*x-r.x0-r.x1):0,nz=axis==='x'?Math.sign(2*z-r.z0-r.z1):0;
    const head=layout.headers.find(b=>b.building===building&&b.min[0]<=x&&b.max[0]>=x&&b.min[2]<=z&&b.max[2]>=z);
    const covered=building==='hall'&&(nz===1||z<roofs.porch.z1);
    const sliding=!covered;
    for(const s of sides){
      const a=s*nx,b=s*nz;
      const px=a?(a>0?head.max:head.min)[0]:x;
      const pz=b?(b>0?head.max:head.min)[2]:z;
      const f=facade(draw,px,pz,a,b);
      portal(k,f,w,h,s===1,sliding,building==='barn'?k.red:k.green);
      if(s===(covered?-1:1)&&!(building==='hall'&&nz===1))sign(f,building,h+.4,w+.32);
    }
  }
  const lodge=roofs.lodge;
  for(const s of sides){
    const {x0,x1,z0,z1,h}=lodge;
    const front=facade(draw,(x0+x1)/2,s===1?z1:z0,0,s);
    const end=facade(draw,s===1?x1:x0,(z0+z1)/2,s,0);
    wallBays(k,glass,front,x1-x0,h,true,[],'lodge',s===1);
    wallBays(k,glass,end,z1-z0,h,true,[],'lodge');
    if(s===1)reception(k,glass,front);
  }
  snowshoes(k,facade(draw,(roofs.hall.x0+roofs.hall.x1)/2,roofs.hall.z0+.32,0,1));
  const board=chalkboard(G.THREE);
  for(const {building,min,max} of layout.walls){
    if(building!=='partition'||max[2]-min[2]<4)continue;
    const f=facade(draw,max[0],(min[2]+max[2])/2,1,0);
    f.block(k.wood,0,.48,.066,1.29,1.29,.061);
    f.panel(board,0,.56,.1,1.13,1.13);
    f.block(k.darkWood,0,.482,.104,1.31,.055,.11);
  }
  for(const [id,art,w] of [['porch','lodge',4.9],['woodshed','woodshed',4.3],['taffy','taffy',5.1]]){
    const {x0,x1,z1,h}=roofs[id];
    const f=facade(lids,(x0+x1)/2,z1,0,1);
    // Drop the lettering below the underside of the sloping eave.
    const drop=id==='taffy'?1.39:id==='porch'?1.245:1.26;
    sign(f,art,h-drop,w,.51);
    for(const s of sides)
      f.block(k.iron,s*w*.38,h-.91,.236,.094,.8,.295);
  }
  for(const r of layout.roofs.filter(r=>!['barn','hall','lodge'].includes(r.id))){
    const {x0,x1,z0,z1,h}=r;
    for(const a of sides)for(const b of sides){
      const x=a>0?x1-.16:x0+.16,z=b>0?z1-.16:z0+.16;
      const foot=[x,Math.max(2.39,h-1.25),z];
      lids.beam(k.wood,foot,[x-a*1.04,h-.14,z],.104);
      lids.beam(k.wood,foot,[x,h-.19,z-b*.98],.104);
    }
  }
  barnStar(k,draw,facade(draw,39,29.25,1,0),2.48,k.red);
  barnStar(k,draw,facade(draw,63,29.25,-1,0),2.48,k.green);
  barnStar(k,draw,facade(draw,15.01,42,0,1),2.23,k.red);
  trackLamps(k,draw);
  festoons(k,lids,roofs);
  lanterns(k,layout,lids);
  return {rainFaces};
}
