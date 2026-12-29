import {bake,grain,random} from '../gorge/finishes.js';

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const fract=x=>x-Math.floor(x);

// Cut volcanic blocks in six staggered courses. Both ends of a bed use
// the same periodic joint, even where it crosses the edge of the chart.
export function tuff(u,v,dust){
  const grit=grain(u,v,256,128),ash=grain(u,v,64,32),flow=grain(u,v,8,8);
  const y=v*6+.058*(ash-.5)+.016*(grit-.5),row=(Math.floor(y)+6)%6;
  const cols=[8,7,9,8,7,8][row],x=u*cols+row*.42+.054*(ash-.5);
  const joint=i=>i+.44*(random((i+cols)%cols,row+41)-.5);
  let col=Math.floor(x);
  if(x<joint(col))col--;else if(x>joint(col+1))col++;
  const stone=random((col+cols)%cols,row+9);
  const a=Math.min(x-joint(col),joint(col+1)-x)*1.56,b=Math.min(fract(y),1-fract(y));
  const edge=Math.min(a,b,(a+b-.045)*.74)-.066*grit**4+.014*(dust-.5);
  const bevel=smooth((edge-.006)/.059),pit=smooth((.272-grit*.61-dust*.39)*8);
  const band=grain(u,v+.083*flow+.016*ash,8,64);
  const oxide=smooth((flow+.33*ash-.7)*4);
  const tone=76+bevel*(34+41*(stone-.5)+23*(band-.5))+23*(ash-.5)+26*(grit-.5)
    +21*(dust-.5)-19*pit+13*(flow-.5);
  return [tone+12+15*oxide,tone+3*oxide,tone-10-10*oxide,
    .0102*bevel+.0028*ash+.0016*grit+.0007*dust-.0016*pit,
    .87-.23*bevel+.15*grit+.06*pit,.64+.36*bevel-.16*pit];
}

// Scumbles and trowel ridges in mineral lime. Marble mouldings retain
// smoother polished highlights than the porous render between them.
export function wash(u,v,dust){
  const haze=grain(u,v,8,8),pulp=grain(u,v,64,64),grit=grain(u,v,256,256);
  const sweep=grain(u+.027*haze,v+.026*haze+.002*pulp,32,128);
  const chip=smooth((pulp*.45+grit*.37+dust*.18-.725)*15);
  const ridge=smooth((sweep-.62)*12),salt=smooth((haze-.55)*5);
  const tone=198+16*(haze-.5)+11*(sweep-.5)+17*(grit-.5)+16*(dust-.5)-31*chip;
  return [tone+4,tone-2-4*salt,tone-12-11*salt,
    .0013*pulp+.00062*grit+.00051*dust+.00048*ridge-.0015*chip,
    .74+.15*sweep+.06*chip,1-.31*chip];
}

// Ceramic treads. Cobalt washes out on the chipped edges, exposing
// pale stone. A separate chart on the riser carries a painted wave.
export function cobalt(u,v,dust){
  const cloud=grain(u,v,8,4),chip=grain(u,v,128,64),x=fract(4*u);
  const d=Math.min(x,1-x)+.009*(dust-.5)-.016*chip**5;
  const glaze=smooth(d/.017),wear=(1-glaze)*.83+.13*cloud;
  const t=32*(cloud-.5)+17*(chip-.5)+18*(dust-.5);
  return [30+t+113*wear,95+t+57*wear,160+t-4*wear,
    .0031*glaze+.00084*chip+.00063*dust,.48+.31*wear+.12*chip,.66+.34*glaze];
}

export function wave(u,v,dust){
  const x=fract(u*4),s=grain(u,v,64,16);
  const t=v-.5,a=2*Math.PI*x;
  const enamel=Math.abs(t-.185*Math.sin(a))<.076||Math.abs(t)>.389;
  const bead=Math.hypot(1.62*(Math.abs(x-.5)-.25),t+Math.sign(.5-x)*.151)<.095;
  const pigment=enamel?[173,202,204]:bead?[209,157,81]:[29,78,135];
  const glaze=smooth(Math.min(x,1-x,v,1-v)*44);
  const grainTone=23*(s-.5)+27*(dust-.5)-42*(1-glaze);
  return [...pigment.map(c=>c+grainTone),glaze*.00165+.00029*dust,.43+.26*(1-glaze)+.09*s,.71+.29*glaze];
}

export function flax(u,v,dust){
  const dx=grain(u,v,8,32),dy=grain(u,v,32,8);
  const x=u*48+.3*dx,y=v*48+.3*dy;
  const thread=Math.cos(Math.PI*x)*Math.cos(Math.PI*y);
  const lint=grain(u,v,16,16);
  const t=143+26*(lint-.5)+16*(dx+dy-1)+22*thread+24*(dust-.5);
  return [t+12,t-6,t-37,thread*.00036+.001*lint+.00029*dust,.86+.08*lint,.9+.1*thread];
}

export function mineralFinishes(T,k){
  k.plaster=bake(T,'caldera-lime',768,768,3.35,3.35,wash);
  k.marble.map=k.plaster.map;
  k.marble.normalMap=k.plaster.normalMap;
  k.marble.normalScale.setScalar(.47);
  k.marble.roughnessMap=k.plaster.roughnessMap;
  k.marble.roughness=.71;
  k.marble.color.setRGB(1.18,1.19,1.21);
  k.basalt=bake(T,'caldera-volcanic',1024,512,5.4,2.7,tuff);
  k.blue=bake(T,'caldera-cobalt',512,256,2.56,1.28,cobalt);
  k.wave=bake(T,'caldera-wave',512,96,1,1,wave);
  k.sack=bake(T,'caldera-flax',256,256,.29,.29,flax);
}
