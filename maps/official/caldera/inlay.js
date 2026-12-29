import {bake,grain,random} from '../gorge/finishes.js';

// Compass rose at the harbor. Lay the tesserae in concentric courses,
// sizing each row so the stones stay roughly square around the perimeter.
function tessera(u,v,dust){
  const x=u-.5,y=v-.5;
  const radial=Math.hypot(x,y)*102,course=Math.floor(radial),r=(course+.5)/51;
  const count=Math.max(1,Math.round((course+.5)*6.283));
  const t=(.5+Math.atan2(y,x)/(2*Math.PI))*count+.5*(course%2);
  const i=Math.floor(t)%count,stone=random(i,course);
  const turns=(i+.5-.5*(course%2))/count;
  const a=turns*Math.PI*2,petal=Math.cos(a*8);
  const chalk=[198,189,163],sea=[64,121,134],indigo=[56,72,87],honey=[184,133,75];
  let c=chalk;
  if(course>49||course===41||course===38)c=indigo;
  else if(course===39)c=honey;
  else if(course>41)c=Math.sin(a*24+.6*(course-45))>0?sea:chalk;
  else if(course<5)c=honey;
  else if(course<7)c=indigo;
  else if(r<.31+.445*((petal+1)*.5)**3)c=Math.sin(a*8)>0?indigo:sea;
  else if(r<.29+.24*((1-petal)*.5)**4)c=Math.sin(a*8)>0?honey:indigo;
  else if(course>=33&&Math.cos(32*a)>.68)c=honey;
  const edge=Math.min(t%1,1-t%1,radial%1,1-radial%1);
  const cut=Math.min(1,Math.max(0,(edge+.043*(dust-.5))/.155));
  const p=grain(u,v,64,64),tone=(stone-.5)*37+19*(p-.5)+27*(dust-.5);
  return [...c.map(q=>98+cut*(q+tone-98)),cut*(.0028+.0008*stone)+.00062*dust,.8-.29*cut+.09*p,.71+.29*cut];
}

export function harborRose(T,{face}){
  const stone=bake(T,'caldera-rose',768,768,5.4,5.4,tessera);
  const rim=Array.from({length:80},(_,i)=>{
    const a=i*Math.PI/40;
    return [48+2.69*Math.cos(a),.006,89+2.69*Math.sin(a)];
  });
  face(stone,rim,[0,1,0],1,rim.map(([x,,z])=>[x-45.3,z-86.3]));
}
