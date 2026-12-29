import {hangingBanner} from './festival.js';

// Work in the physical bay frame, including the half-metre offset of the
// shops at the fire stairs. No geometry is placed in front of an open door.
export function dressBay(ctx,frame,bay){
  const {draw,high,kit:k,press}=ctx;
  const {box,panel,p,nx,nz}=frame;
  const {u,front,l,r,number,old,closed,door,span,twoSided,alley,index}=bay;
  const street=(...args)=>box(draw,...args),upper=(...args)=>box(high,...args);
  const timber=old?k.wood:k.steel;
  const left=l+door;
  // Thin stone edging alongside the bitumen. Stop short of the adjoining
  // bay at right angles so the two paving courses never draw over each other.
  street(k.iron,u,.345,.089,front,.058,.102,.57);
  if(!twoSided){
    const leftEnd=l<.2?.99:l-.09,rightEnd=frame.length-r<.2?frame.length-.99:r+.09;
    const run=rightEnd-leftEnd,center=(leftEnd+rightEnd)*.5;
    const tiles=Math.ceil(run/.82),width=run/tiles;
    for(let j=0;j<tiles;j++){
      const t=center+(j-(tiles-1)*.5)*width;
      const tone=.66+.18*Math.cos(3.1*j+number);
      const a=t-width/2+.008,b=t+width/2-.008;
      draw.polygon(k.concrete,[p(a,.016,.01),p(a,.016,.606),p(b,.016,.606),p(b,.016,.01)],[0,1,0],tone);
    }
    street(k.iron,center,.001,.621,run,.02,.032);
    street(k.stone,center,0,.705,run,.021,.126,1.4);
  }
  if(!closed){
    street(timber,u+door*.5,.728,.113,front-door-.03,.054,.17,.6);
    if(door){
      const center=l+door*.5;
      street(k.iron,center,.344,.122,door-.14,.028,.195);
      street(k.chrome,center,.805,.123,door-.211,.03,.028);
      // A narrow handbill and a projecting case frame, set low to keep
      // the curtain and sightlines through the display glass unobstructed.
      const w=Math.min(.477,front*.104),h=w*1.76;
      const t=old?r-.42:left+w*.6+.088;
      const card=bay.display===4?'show1':bay.display===5?'show0':bay.display===7?'soda1':
        'menu'+(old?index:bay.display===6?3:number%3);
      const [X,,Z]=p(t,0,.17);
      const blocked=ctx.layout.props.some(({position:[x,,z],size:[W,,D],kind})=>
        (kind==='vending'||kind==='crate')&&Math.abs(x-X)<W/2+.44&&Math.abs(z-Z)<D/2+.44);
      if(!blocked){
        street(k.iron,t,.789,.137,w+.068,h+.087,.057);
        panel(draw,press.material,t,.826,.169,w,h,press.uv(card),.81);
        street(timber,t,.79+h+.067,.16,w+.115,.033,.108);
      }
      if(old){
        const n=Math.ceil((front-door)/.21);
        for(let i=0;i<n;i++){
          const s=left+(i+.5)*(front-door)/n;
          panel(draw,k.wood,s,.4,.049,.072,.274,undefined,.36);
        }
      }
    }
  }
  // Each row has a separate eaves drain with clips. The duct below the
  // projecting sign collects cables and the condenser's return line.
  if(twoSided)return;
  upper(k.iron,u,4.094,.18,front+.185,.061,.137,.76);
  upper(k.chrome,u,4.157,.191,front+.182,.018,.125,.68);
  for(const v of [.47,2.47,4.05,6.23,8.53])upper(k.iron,r-.07,v,.103,.137,.057,.152);
  if(bay.condenser){
    const h=bay.start+.184;
    upper(k.iron,r-.69,h,.286,1.034,.057,.525);
    for(const t of [r-.99,r-.38])high.beam(k.steel,p(t,h-.293,.08),p(t,h,.39),.047);
  }
  // Upper windows are paired in the light chart. Match the balcony sill
  // to the first occupied storey and alternate projecting bays with flats.
  const pitch=(bay.height-bay.start)/bay.levels;
  if(bay.balcony){
    const floor=bay.start+(bay.levels>1&&number%2===1?pitch:0);
    const a=u-front*.36,b=u+front*.38;
    const h=floor+pitch*.185;
    upper(k.stone,(a+b)*.5,h-.099,.364,b-a+.17,.111,.756,1.32);
    upper(k.iron,(a+b)*.5,h-.081,.755,b-a+.19,.092,.051);
    for(const t of [a,b]){
      high.beam(k.steel,p(t,h+.865,.012),p(t,h+.865,.73),.053);
      upper(k.iron,t,h-.025,.047,.06,.91,.068);
      high.beam(k.iron,p(t,h-.62,.09),p(t,h-.085,.68),.08);
    }
    for(const v of [.12,.84])upper(k.iron,(a+b)*.5,h+v,.729,b-a+.086,.053,.074);
    upper(k.chrome,(a+b)*.5,h+.897,.729,b-a+.086,.026,.074);
    // Render the narrow iron pickets as folded strips.
    for(let i=0;i<=14;i++){
      const t=a+(b-a)*i/14;
      panel(high,k.steel,t,h,.746,i%7?.031:.067,.849,undefined,.53);
      high.polygon(k.steel,[p(t,h,.74),p(t,h,.69),p(t,h+.85,.69),p(t,h+.85,.74)],[nz,0,-nx],.47);
    }
  }
  if(alley&&number%3===0){
    const edge=r-.36,z=span+.16;
    high.beam(k.iron,p(edge,4.23,.11),p(edge,4.23,z+.75),.056);
    high.beam(k.steel,p(edge,4.68,.078),p(edge,4.23,z+.33),.045);
    hangingBanner(ctx,(a,h,d)=>p(edge+d,4.21+h,z+.335+a),.625,1.52,number%2);
  }
}

// The three short thresholds share a ribbed surround. The portals follow
// the actual wall ends, clear of the collision opening and stair handrails.
export function streetEntrances({draw,high,kit:k,press,lamps,cuboid:c}){
  const {beam,polygon}=draw;
  function billboard(key,a,b,base,height,n){
    const add=([x,,z],h)=>[x,h,z];
    polygon(press.material,[add(a,base),add(b,base),add(b,base+height),add(a,base+height)],n,1,press.uv(key));
    for(const y of [base-.025,base+height+.025])beam(k.chrome,add(a,y),add(b,y),.039,.055);
    for(const p of [a,b])beam(k.iron,add(p,base-.05),add(p,base+height+.05),.044);
  }
  for(const s of [-1,1]){
    const x=20+s*1.98;
    for(const z of [38.29,40.04,41.74]){
      const base=.5-(z-38)*.125;
      c(k.iron,x,base+.38,z,.061,4.32,.138);
      c(s<0?k.cyan:k.pink,x-.032*s,base+1.22,z,.016,3.36,.058);
    }
    billboard('show0',[x-.038*s,0,39.14-.51*s],[x-.038*s,0,39.14+.51*s],1.72,1.85,[-s,0,0]);
    for(const j of [0,1,2])beam(j===1?k.cyan:k.iron,[x,2.97+j*.13,38.21],[x,2.49+j*.13,41.98],.036,.055);
    const wallZ=20-1.76*s;
    billboard('show1',[67-.427*s,0,wallZ],[67+.427*s,0,wallZ],1.62,1.58,[0,0,s]);
    for(const j of [0,1,2]){
      const X=32.239+.005*j,t=19.25+s*(1.91+.112*j);
      c(j===1?k.cyan:k.iron,X,.89,t,.056,5.879,.072);
      c(j===0?k.pink:k.iron,67.755,.91,20+s*(2.18+.132*j),.072,4.88,.078);
    }
  }
  for(const [z,y] of [[38.37,5.06],[41.88,4.87]]){
    high.beam(k.iron,[17.79,y,z],[22.21,y,z],.45,.164);
    for(let j=0;j<=24;j++){
      const x=18.04+j*.163;
      high.beam(j%4?k.amber:k.pink,[x,y-.112,z+.177],[x,y-.112,z+.241],.092,.085);
    }
    lamps.push([20,y-.32,z,0xffab5a,1.26,5.9]);
  }
  for(const z of [19.25,30.75]){
    const y=z===19.25?3.5:6.93;
    c(k.iron,32.35,y,z,.312,.13,3.88);
    c(k.pink,32.508,y+.023,z,.031,.059,3.76);
  }
  // Clad the blind face of the stair stringer in folded steel, including
  // diagonal tension bars and service hatches below the upper landing.
  const grade=z=>.5+.5*(z-22);
  for(const z of [22.4,23.8,25.2,26.6,28,29,30.96,32.9]){
    const h=Math.min(grade(z),4);
    c(k.iron,36.087,.35,z,.068,h-.35,.089);
  }
  for(const y of [-.17,-.27])beam(y<-.2?k.iron:k.yellow,[36.091,grade(22.32)+y,22.32],[36.091,4+y,29],.049,.058);
  for(let j=0;j<4;j++){
    const z=23.8+j*1.3;
    beam(k.steel,[36.094,.42,z],[36.094,grade(z+1.21)-.35,z+1.21],.047,.1);
  }
  for(const z of [29.98,31.93]){
    c(k.iron,36.087,.39,z,.056,3.38,1.76);
    for(let j=0;j<16;j++)c(k.steel,36.124,.49+j*.098,z,.032,.066,1.63,.66);
    billboard(z<31?'show0':'show1',[36.141,0,z+.384],[36.141,0,z-.384],2.1,1.46,[1,0,0]);
  }
  for(const z of [22.26,24.32,26.44,28.81]){
    const y=grade(z);
    c(k.iron,32.23,y+.41,z,.08,6.86-y,.102);
    c(k.cyan,32.275,y+.73,z,.028,1.65,.037);
    if(z===22.26||z===24.32)billboard(z<23?'show0':'show1',[32.265,0,z+1.64],[32.265,0,z+.68],y+1.84,1.76,[1,0,0]);
  }
}
