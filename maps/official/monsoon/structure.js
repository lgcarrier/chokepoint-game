import {faces} from '../../shared/terrace-collision.js';
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const lift=([x,y,z],h)=>[x,y+h,z];
const risers=(a,b)=>Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.175));

// The collision grade bisects each tread. Kickplates are cut at these same
// distances so that the 35 cm reveal is preserved on both stair stringers.
function stair({top:t,east,surface},k,{box,beam}){
  const end=east?3:1,count=risers(t[0],t[end]);
  for(let i=0;i<count;i++){
    const [x,h,z]=mix(t[0],t[end],i/count),[X,H,Z]=mix(t[4-end],t[2],(i+1)/count);
    const y=(h+H)/2;
    box(k.darkStone,x,y-.23,z,X,y-.056,Z);
    box(k[surface],x,y-.056,z,X,y,Z,{shade:1-.066*(i%3)});
    const u=east?X-.035:x,v=east?z:(h>H?Z-.035:z);
    box(k.brass,u,y-.045,v,X,y-.026,east?Z:v+.035);
    if(surface==='service'){
      const edge=h>H?Z-.067:z+.027;
      box(k.iron,x+.22,y-.006,edge,X-.22,y+.005,edge+.04);
      for(const q of [x+.23,X-.61])box(k.lemon,q,y+.005,edge,q+.38,y+.009,edge+.04);
    }
  }
  if(surface==='service')for(const side of [-1,1]){
    const [x,y,z]=t[side<0?0:3],[,Y,Z]=t[side<0?1:2];
    const p=(r,h,d)=>[x-side*d,y+r*(Y-y)+h,z+r*(Z-z)];
    // Each wall ends 16 cm inside the stair width. Both handrail ends
    // return to that same surface on the continuous collision grade.
    beam(k.steel,p(.014,.94,.243),p(.986,.94,.243),.035,.035,8);
    for(const r of [.014,.25,.5,.75,.986]){
      beam(k.iron,p(r,.94,.151),p(r,.94,.18),.088,.088,8);
      beam(k.steel,p(r,.94,.17),p(r,.94,.245),.031,.031,6);
      if(r<.25||r>.75)continue;
      beam(k.iron,p(r,.53,.15),p(r,.53,.183),.102,.102,8);
      beam(k.strip,p(r,.53,.182),p(r,.53,.187),.058,.058,8);
    }
  }
}

function planks({top:t,id},k,{face}){
  // Whole transverse boards between the curved stringers. Stagger the
  // butt joints on the long pier apron and the hardwood floors of the spa.
  const i=id==='jetty'||id==='spa'?1:3;
  const n=Math.ceil(Math.abs(t[i][i===1?2:0]-t[0][i===1?2:0])/(id==='spa'?.18:.232));
  const length=Math.hypot(t[4-i][0]-t[0][0],t[4-i][2]-t[0][2]);
  face(k.shadow,t.map(p=>lift(p,-.012)));
  for(let j=0;j<n;j++){
    const pt=(r,f)=>mix(mix(t[0],t[i],(j+f)/n),mix(t[4-i],t[2],(j+f)/n),r/length);
    const seed=j+Math.round(t[0][0]*17);
    let l=0;
    while(l<length){
      const span=l===0?1.28+((seed*7)%11)*.27:4.12;
      const r=length-l<span+.68||length<=6?length:l+span;
      const u=.271*seed+l,v=Math.cos(seed*421+l)*3;
      const f=id==='spa'?.983:.966,b=r-.006;
      face(k.deck,[pt(l,0),pt(b,0),pt(b,f),pt(l,f)],[0,1,0],.91+.13*Math.sin(seed*43.6+l),
        [[u,v],[u,v+r-l],[u+.22,v+r-l],[u+.22,v]]);
      l=r;
    }
  }
}

function railing({a,b,h,style},k,{beam,face}){
  const length=Math.hypot(b[2]-a[2],b[0]-a[0]),n=Math.ceil(length/1.85);
  const quay=style==='quay';
  const timber=['timber','quay'].includes(style),material=timber?k.wood:k.iron;
  beam(timber?k.wood:k.limestone,lift(a,h),lift(b,h),style==='stone'?.205:.109,.042);
  for(const y of [(h+1.22)/2,1.22]){
    beam(material,lift(a,y),lift(b,y),quay?.018:timber?.071:.034,quay?.018:timber?.048:.033);
    if(!quay&&y===1.22)beam(timber?k.brass:k.wood,lift(a,1.27),lift(b,1.27),timber?.076:.056,timber?.008:.019);
  }
  for(let j=0;j<=n;j++){
    const p=mix(a,b,j/n),q=mix(a,b,(j+1)/n);
    if(style==='glass'&&j<n)face(k.pane,[lift(p,h),lift(p,1.22),lift(q,1.22),lift(q,h)],[a[2]-b[2],0,b[0]-a[0]]);
    if(style==='timber'&&j<n){
      const count=Math.ceil(length/n/.29);
      for(let m=1;m<count;m++){
        const r=mix(p,q,m/count);
        beam(material,lift(r,h),lift(r,(h+1.22)/2),.028);
      }
    }
    if(j===n&&length<1)continue;
    const r=timber?.075:.042;
    beam(material,lift(p,h),lift(p,1.30),r);
    beam(timber?k.enamel:k.iron,lift(p,h),lift(p,h+.095),r+.025);
    beam(k.brass,lift(p,h+.087),lift(p,h+.11),r+.03);
    beam(k.brass,lift(p,1.29),lift(p,1.33),r+.014);
    if(style==='quay')beam(k.wood,lift(p,-1.3),lift(p,1.19),.11,.11,9);
  }
}

export function structure(layout,k,mesh){
  const {face,beam}=mesh,baseboards=[];
  for(const slab of layout.slabs){
    const {kind,id,material,top,stepped}=slab;
    faces(slab,(p,n,side)=>{
      if(kind==='floor'&&side==='top'){
        if(slab.stairs)stair(slab,k,mesh);
        else if(['pier','bridge','wood'].includes(material))planks(slab,k,mesh);
        else face(k[material],top);
        return;
      }
      const m=kind==='floor'&&material!=='bridge'?k.darkStone:k[material];
      face(m,p,n,side==='bottom'?.76:1);
      if(kind!=='wall'||side!=='side')return;
      const normal=n.map(v=>v/Math.hypot(...n));
      const offset=v=>v.map((q,i)=>q+normal[i]*.008);
      const a=offset(p[0]),b=offset(p[1]),count=stepped?risers(a,b):1;
      for(let i=0;i<count;i++){
        const l=mix(a,b,i/count),r=mix(a,b,(i+1)/count);
        if(stepped)l[1]=r[1]=(l[1]+r[1])*.5;
        const strip=[l,r,lift(r,.35),lift(l,.35)];
        face(k.darkStone,strip,n,.63);
        baseboards.push(strip);
        if(id!=='rail')face(k.darkStone,[lift(l,.32),lift(r,.32),strip[2],strip[3]].map(offset),n,1.18);
      }
    });
    if(id==='arch')for(const [a,b] of [[0,3],[1,2]])beam(k.wood,lift(top[a],-.29),lift(top[b],-.29),.134,.124);
  }
  for(const rail of layout.rails)railing(rail,k,mesh);
  return baseboards;
}
