// The five petals on the wayfinding plates repeat at a smaller scale in
// the gold and shell inlay. Set the whole motif in the wall plane, including
// the end returns. No extra materials or transparent layers are needed.
export function frieze(k,{face},a,b,h,spacing=.54){
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  const n=[-dz/length,0,dx/length],count=Math.max(1,Math.round(length/spacing));
  const p=(u,v,t)=>[a[0]+u*dx+t*n[0],a[1]+h*v,a[2]+u*dz+t*n[2]];
  const row=(m,y,Y,t)=>face(m,[p(0,y,t),p(1,y,t),p(1,Y,t),p(0,Y,t)],n);
  row(k.enamel,0,1,0);
  row(k.brass,0,.09,.004);
  row(k.brass,.91,1,.004);
  for(let i=0;i<count;i++){
    const petal=(m,s,r,w,l)=>{
      const q=(u,v)=>p((i+.5+u)/count,v,.006);
      const x=s+r*.5,y=(.21+l)*.5,d=r*w/(l-.21);
      face(m,[q(s,.21),q(x-w,y+d),q(s+r,l),q(x+w,y-d)],n);
    };
    petal(k.canvas,0,0,.074,.82);
    for(const s of [-1,1]){
      petal(k.brass,.084*s,s*.195,.077,.72);
      petal(k.brass,.226*s,s*.21,.062,.46);
    }
  }
}

// Each knee is let into an existing capital and tied to the roof soffit.
// Narrower returns above the daybeds keep the entire opening below clear.
export function brackets(s,k,{box,beam}){
  const [x,y,z]=s.bottom[0],[X,,Z]=s.bottom[2];
  const short=s.id==='daybed'||s.id==='gate';
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const u=sx>0?x+.65:X-.65,v=sz>0?z+.65:Z-.65;
    box(k.wood,u-.3,y-.2,v-.3,u+.3,y+.01,v+.3,{shade:.55});
    box(k.brass,u-.31,y-.17,v-.31,u+.31,y-.128,v+.31);
    for(const [a,b] of [[sx,0],[0,sz]]){
      const r=short?.62:1.05,d=short?.38:.53;
      const pt=(l,h)=>[u+a*l,y-h,v+b*l];
      beam(k.wood,pt(.1,d),pt(r,.062),.081,.074);
      beam(k.brass,pt(.132,d+.076),pt(r+.13,.062),.022,.026);
    }
  }
}

// Raised roof lantern of the central pavilion. The lowest cap of the
// lantern sits inside the thatch, above the solid, weather-blocking roof.
export function cupola([x,y,z],k,{lathe,face,beam}){
  const ring=(m,path)=>lathe(m,x,y,z,path,8,Math.PI/8);
  ring(k.wood,[[-.96,1.07],[-.67,1.22],[-.55,1.25],[-.50,1.05]]);
  ring(k.brass,[[-.66,1.255],[-.625,1.255]]);
  ring(k.windowLit,[[-.51,.98],[.16,.98]]);
  for(const h of [-.37,-.16,.05])ring(k.wood,[[h,1.076],[h+.055,1.04]]);
  ring(k.wood,[[.13,1.04],[.22,1.64],[.34,1.66]]);
  ring(k.enamel,[[.255,1.66],[.345,1.67]]);
  const profiles=[[.36,1.69],[.57,1.02],[.84,.6],[1.28,.17]];
  ring(k.thatch,[[.33,1.66],...profiles]);
  ring(k.brass,[[1.19,.19],[1.3,.24],[1.36,.13],[1.48,.18],[1.76,.025]]);
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4;
    const p=(h,r)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
    beam(k.wood,p(-.52,.99),p(.21,.99),.078);
    for(let j=1;j<profiles.length;j++)
      beam(k.brass,p(...profiles[j-1]),p(...profiles[j]),.03);
    const tip=p(.66,1.92),heel=p(.30,1.53);
    for(const d of [-.064,.064]){
      const mid=p(.32,1.69);
      mid[0]-=d*Math.sin(a);mid[2]+=d*Math.cos(a);
      face(k.brass,[heel,tip,mid]);
    }
  }
}
