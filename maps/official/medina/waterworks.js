// Built into the wall and paving, well inside the capsule standoff.
// The timber yard drains down to the curing hall. The opposite side of
// the covered passage is the merchant arcade, with blue ceramic dados.
export function waterworks(k,{box,face,beam},facade){
  const channel=(x,y,z,run,cross)=>{
    const p=(u,v,h)=>cross?[x+u,y+h,z+v]:[x+v,y+h,z+u];
    const strip=(m,u,U,v,V,h,s)=>face(m,[p(u,v,h),p(u,V,h),p(U,V,h),p(U,v,h)],[0,1,0],s);
    strip(k.shadow,0,run,-.156,.156,.005,.35);
    for(const side of [-1,1]){
      const lo=.156*side,hi=.27*side;
      for(let i=0;i<run;i++)strip(k.limestone,i,Math.min(run,i+.988),lo,hi,.009,.51+.07*Math.sin(i));
      strip(k.iron,0,run,.119*side,.155*side,.012,.74);
    }
    const slots=Math.round(run/.097);
    for(let i=0;i<slots;i++)strip(k.iron,i*run/slots,(i+.57)*run/slots,-.124,.124,.013,.92);
    for(let i=.3;i<run;i+=1.44)strip(k.brass,i,i+.051,-.146,.146,.015,.58);
  };
  channel(62,-3,68,16.38,true);
  channel(78.65,-3,56,25,false);
  channel(83.37,-3,56,21,false);

  // The supply line rests on wall saddles. Its ends turn back into the
  // masonry so neither the fittings nor the pipe crosses a threshold.
  for(const [z,s] of [[66,1],[70,-1]]){
    const y=s>0?-1.01:-2.21,Z=z+.098*s;
    const tube=(m,start,end,r)=>beam(m,start,end,r,r,10);
    tube(k.iron,[62.15,y,Z],[75.84,y,Z],.065);
    for(const x of [62.15,75.84]){
      tube(k.iron,[x,y,z],[x,y,Z],.079);
      tube(k.brass,[x,y,z],[x,y,z+.039*s],.127);
    }
    for(const x of [62.41,64.58,66.75,68.92,71.09,73.26,75.43]){
      box(k.iron,x-.079,y-.185,z-.028,x+.079,y+.185,z+.028);
      tube(k.brass,[x-.059,y,Z],[x+.059,y,Z],.088);
      for(const v of [-.13,.13])tube(k.brass,[x,y+v,z],[x,y+v,z+.067*s],.031);
    }
  }

  function grate(f,w){
    f.block(k.darkStone,0,.386,.022,w+.21,.579,.066);
    f.panel(k.shadow,0,.455,.058,w,.448,.28);
    for(const v of [.456,.86])f.block(k.iron,0,v,.079,w,.044,.058);
    for(let u=-w/2+.062;u<w/2;u+=.137)f.block(k.iron,u,.48,.078,.032,.391,.043);
    f.block(k.limestone,0,.965,.031,w+.26,.074,.155,.87);
  }
  for(const [x,z,dir,w] of [[86,67.2,'W',1.55],[86,78.4,'W',1.89],[76,71.99,'E',1.32],
    [86,83.1,'W',1.46],[76,60,'E',1.07],[70.5,66,'S',1.25],[64.87,66,'S',1.6]]){
    grate(facade(x,-3,z,dir),w);
  }
  for(const [x,z,dir,len] of [[49.25,56,'S',9.5],[41,62,'N',6],[38,59,'E',6],
    [44.5,65,'E',18],[54,61,'W',10],[54,72,'W',4]]){
    const f=facade(x,-2,z,dir);
    f.panel(k.tile,0,.352,.017,len,.443,.86);
    f.band(2,0,.786,.026,len,.119);
    f.block(k.enamel,0,.904,.035,len,.046,.077);
  }
  // A double ink line continues around each pier between the stalls.
  for(const z of [62.6,65.4,70.6,73.44])for(const s of [-1,1]){
    const x=s===1?45.06:53.44;
    for(const [a,b,d] of [[x+s*.5,z,s===1?'E':'W'],[x,z+.5,'S'],[x,z-.5,'N']]){
      const f=facade(a,-2,b,d);
      f.band(2,0,.51,.023,1,.285);
      f.block(k.enamel,0,.79,.016,1.02,.05,.075);
    }
  }
}
