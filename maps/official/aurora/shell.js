import {exteriorBay} from './cladding.js';
import {faces} from '../../shared/terrace-collision.js';

const up=[0,1,0];
const lift=([x,y,z],h)=>[x,y+h,z];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const off=(p,n,h)=>p.map((v,i)=>v+n[i]*h);
const span=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);

export function shell(l,k,{face,beam,box},label){
  const height=.35;
  let runs=0;
  function trim(a,b,n){
    const p=off(a,n,.018),q=off(b,n,.018);
    const v=[p,q,lift(q,height),lift(p,height)];
    face(k.trim,v,n);
    face(k.trim,[v[3],v[2],lift(b,height),lift(a,height)],up,1.6);
    runs++;
  }
  function siding(a,b,n,top,lab,inside){
    const len=span(a,b),accent=lab?k.ice:k.orange;
    const at=(u,y,d=.02)=>off(lift(mix(a,b,u/len),y),n,d);
    const strip=(mat,y,h,d)=>face(mat,[at(0,y,d),at(len,y,d),at(len,y+h,d),at(0,y+h,d)],n);
    if(inside){
      strip(accent,1.21,.11,.012);
      strip(k.hull,1.16,.032,.012);
      strip(k.hull,top-.58,.13,.012);
    }else{
      strip(accent,3.92,.53,.014);strip(k.white,4.53,.072,.015);
      strip(k.dark,top-.32,.32,.02);
      beam(k.snow,at(0,top,.04),at(len,top,.04),.19,.11);
    }
    if(len<1.25)return;
    const count=Math.ceil(len/(inside?4.4:3.6));
    for(let j=0;j<=count;j++){
      const u=.14+(len-.28)*j/count;
      beam(inside?k.hull:k.dark,at(u,.35),at(u,top-.055),inside?.045:.102,inside?.04:.105);
      if(!inside){
        beam(k.steel,at(u,.35,.125),at(u,top-.24,.125),.045);
        beam(accent,at(u,.42,.126),at(u,1.02,.126),.065);
      }
      if(j===count||len/count<2.2)continue;
      const v=(j+.5)*len/count;
      if(!inside&&k.fieldSign){
        // Around the courtyard the first full bay north of each truss
        // takes the sector letter. On the south face it faces Snowcat Road.
        const side=n[0]!==0,nearCourt=side&&a[0]>35&&a[0]<65;
        const marker=nearCourt&&Math.min(a[2],b[2])>25&&j===(lab?count-1:0)||
          n[2]>0&&a[0]>15&&j===0;
        const width=len/count;
        exteriorBay(beam,k,k.fieldSign,(u,y,d)=>at(j*width+u,y,d),n,width,top,lab,j,marker);
      }
      if(inside||j%2===0){
        const y=inside?top-1.34:top-1.52,w=inside?1.46:1.16;
        beam(k.dark,at(v-w*.53,y,.068),at(v+w*.53,y,.068),.125,.147);
        beam(lab?k.glow:k.warm,at(v-w*.5,y,.197),at(v+w*.5,y,.197),.043,.074);
        if(!inside){
          (l.sconceSpill??=[]).push({center:at(v,y-.074,.035),normal:n,width:Math.min(len/count*.48,1.48),lab});
          const pos=at(v,y-.2,.49);
          l.lamps.push([...pos,lab?0xbcf3ff:0xffdcaa,.94]);
        }
      }
      if(inside&&j%3===1){
        const p=(u,h)=>at(v+u,h,.03);
        label(lab?'A  /  01':'B  /  02',[p(-.96,2.33),p(.96,2.33),p(.96,2.57),p(-.96,2.57)],n);
      }
    }
  }
  for(const s of l.slabs){
    if(s.dome)continue;
    const key=s.material,lab=key==='laboratory',site=lab||key==='generator';
    const [[x,y,z],,[X,Y,Z]]=s.top;
    faces(s,(v,normal,side)=>{
      const n=normal.map(d=>d/Math.hypot(...normal));
      const [a,b]=v;
      let mat=k[key];
      if(s.kind==='floor'&&(side!=='top'||s.stairs))mat=k.hull;
      if(s.kind==='floor'&&s.stairs&&side==='top')return;
      if(s.kind==='roof'){
        mat=side==='top'?k.snow:side==='bottom'?s.material==='iceWall'?k.iceWall:x===36?k.white:k.service:k.hull;
      }
      if(key==='glass')mat=k.glassPane;
      if(side==='side'&&s.kind==='wall'&&key!=='glass'){
        if(site&&span(a,b)>.5){
          const inside=n[0]*((lab?23:78)-a[0])+n[2]*(29-a[2])>0;
          if(!inside)mat=k.hull;
          // Keep the letters upright on both sides of an insulated shell.
          siding(a,b,n,y-1.5,lab,inside);
        }
        if(key==='stringer'&&n[2-s.axis]===s.inside){
          trim(lift(v[3],-s.railHeight),lift(v[2],-s.railHeight),n);
          const left=lift(v[3],.16),right=lift(v[2],.16);
          beam(k.yellow,left,right,.047);
          const count=Math.ceil(span(a,b)/2);
          for(let i=0;i<=count;i++){
            const foot=mix(left,right,i/count);
            beam(k.steel,lift(foot,-.17),foot,.033);
          }
        }else trim(a,b,n);
      }
      face(mat,v,n,side==='bottom'?.76:1);
    });
    if(key==='pier'){
      for(const h of [.51,3.78])box(k.dark,x-.09,h,z-.08,X+.09,h+.26,Z+.08);
      box(k.yellow,x-.02,1.32,z-.02,X+.02,1.48,Z+.02);
    }
    if(key==='partition'){
      box(k.hull,x-.025,y-.17,z-.025,X+.025,y+.016,Z+.025);
      for(const t of [.009,.991]){
        const a=x+(X-x)*t,b=z+(Z-z)*t;
        box(k.steel,a-.115,1.85,b-.115,a+.115,y,b+.115);
      }
    }
    if(s.stairs){
      // The continuous collision plane runs through the middle of each
      // tread. Leading edges remain within half a riser of the foot plane.
      const count=Math.ceil(Math.abs(Y-y)/.16),dx=(X-x)/count,dz=(Z-z)/count,axis=s.axis===0;
      for(let j=0;j<count;j++){
        const u=axis?x+j*dx:x,v=axis?z:z+j*dz,hi=axis?u+dx:X,far=axis?Z:v+dz;
        const top=y+(Y-y)*(j+.5)/count+.008;
        box(k.hull,u,top-.175,v,hi,top,far,{top:k[key]});
        const marker=j===count-1||j%5===0?k.yellow:k.steel;
        if(axis){
          const toe=Y>y?u:hi-.058;
          box(marker,toe,top,v,toe+.058,top+.009,far);
        }else{
          const toe=Y>y?v:far-.058;
          box(marker,u,top,toe,hi,top+.009,toe+.058);
        }
      }
    }
  }
  for(const {a,b} of l.rails){
    const count=Math.ceil(span(a,b)/2.42);
    for(let i=0;i<=count;i++){
      const p=mix(a,b,i/count);
      beam(k.dark,lift(p,.48),lift(p,1.25),.051);
      beam(k.steel,lift(p,.48),lift(p,.57),.091);
      if(i%3===1)beam(k.orange,lift(p,.94),lift(p,1.12),.056);
    }
    for(const h of [.85,1.22])beam(h>1?k.steel:k.dark,lift(a,h),lift(b,h),.043,.043,8);
    beam(k.snow,lift(a,.47),lift(b,.47),.182,.044);
  }
  for(const {axis,x,z,y,w,label:id,depth,h} of l.doors){
    const lab=id.startsWith('A')||id==='CRYO 01',small=depth<.3;
    const trim=lab?k.ice:k.orange;
    for(const s of [-1,1]){
      const n=axis===0?[s,0,0]:[0,0,s];
      const p=(u,v,d=0)=>axis===0?[x+s*(depth/2+d),y+v,z-s*u]:[x+s*u,y+v,z+s*(depth/2+d)];
      for(const f of [-1,1]){
        const u=f*(w/2+.113);
        beam(k.dark,p(u,0),p(u,h+.26),.129);
        beam(k.steel,p(u,.35,.126),p(u,h,.126),.1,.052);
        beam(trim,p(u,.37,.193),p(u,h-.13,.193),.032);
        for(const v of [.45,1.9,h-.26])beam(k.hull,p(u,v,.13),p(u,v+.11,.13),.101);
        if(f===1){
          beam(k.dark,p(u,1.09,.22),p(u,1.47,.22),.107,.064);
          beam(k.glow,p(u,1.29,.304),p(u,1.38,.304),.066,.023);
        }
      }
      const bar=(mat,width,v,d,r,t)=>beam(mat,p(-width/2,v,d),p(width/2,v,d),r,t);
      bar(k.dark,w+.56,h+.22,.01,.17,.245);
      bar(k.steel,w+.54,h+.48,.09,.23,.044);
      bar(lab?k.glow:k.warm,w*.69,h-.015,.125,.074,.04);
      const r=Math.min(1.46,.41*w);
      label(id,[p(-r,h+.065,.193),p(r,h+.065,.193),p(r,h+.065+r*.25,.193),p(-r,h+.065+r*.25,.193)],n);
      if((id==='A / CRYO'||id==='B / GEO'||id==='A / LAB'||id==='B / HALL')&&!small&&s===(axis===2||lab?1:-1)){
        // Hood over the exposed side only. Leave the full lintel clear.
        bar(k.dark,w+.88,h+.62,.245,.42,.084);
        bar(k.snow,w+.95,h+.728,.242,.46,.052);
        bar(trim,w+.81,h+.603,.684,.034,.041);
        for(const f of [-1,1]){
          const u=f*(w/2+.29);
          beam(k.steel,p(u,h+.02,.01),p(u,h+.53,.59),.04);
          beam(k.dark,p(u,.41,.061),p(u,h+.52,.061),.096);
          for(const y of [.54,1.42,2.34])beam(trim,p(u,y,.163),p(u,y+.25,.163),.058,.028);
        }
      }
      if(!small&&id!=='SKYBRIDGE')l.lamps.push([...p(0,h-.25,.57),lab?0xe5f9ff:0xffebc6,.79]);
    }
    const a=axis===0?.19:w/2,b=axis===0?w/2:.19;
    box(k.dark,x-a,y+.002,z-b,x+a,y+.025,z+b);
    const threshold=[[x-a,y+.029,z+b],[x+a,y+.029,z+b],[x+a,y+.029,z-b],[x-a,y+.029,z-b]];
    if(axis===0)threshold.push(threshold.shift());
    label('hazard',threshold,up);
  }
  // Plant outlines stop at the two stair aprons.
  for(const {min:a,max:b} of Object.values(l.sites)){
    for(const [x,X] of [[a.x,a.x+.086],[b.x-.086,b.x]]){
      box(k.yellow,x,1.508,a.z,X,1.519,b.z);
    }
    for(const z of [a.z,b.z-.086])box(k.yellow,a.x,1.508,z,b.x,1.52,z+.086);
  }
  return {height,walls:l.walls.length,runs,material:k.trim.name};
}
