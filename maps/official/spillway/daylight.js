// The opal transoms stand in front of a solid ballistic wall. Bake their
// transmitted light into a single 28 m chart at the selected sun angle.
// This needs no second shadow camera, even on the phone preset.
export function hallDaylight(T,layout,sun,climate) {
  const n=768, scale=n/28, canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d');
  c.scale(scale,scale);c.translate(-68,-34);
  const {daylight,weather}=climate;
  const gain=daylight*(weather==='rainstorm'?.09:1);
  c.fillStyle='black';c.fillRect(68,34,28,28);
  const dx=-sun.x/sun.y,dz=-sun.z/sun.y;
  const cast=([x,y,z])=>[x+y*dx,z+y*dz];
  const paint=(points,color)=>{
    c.fillStyle=color;c.beginPath();
    for(const p of points)c.lineTo(...cast(p));
    c.closePath();c.fill();
  };
  if(gain>0) {
    for(const axis of [0,2]){
      const direction=axis===0?dx:dz, side=direction>0?-14:14;
      const at=(u,y)=>axis===0?[82+side,y,48+u]:[82+u,y,48+side];
      const light=Math.round(255*Math.min(1,Math.abs(direction)*1.1));
      const bay=28/6;
      for(let j=0;j<6;j++){
        const base=(j-3)*bay+.24, width=(bay-.48)/6;
        for(let k=0;k<6;k++)for(let r=0;r<2;r++){
          const a=base+k*width+.042,b=a+width-.084,h=8.92+1.09*r;
          const tone=Math.round(light*(.88+.12*Math.cos(j*7+k*3+r)));
          paint([at(a,h),at(b,h),at(b,h+.99),at(a,h+.99)],'rgb('+tone+',0,0)');
        }
      }
    }
    // Sweep the silhouettes down to the deck. Include the smaller upper
    // tiers and the stairs so the sun stops behind the actual equipment.
    for(const s of layout.slabs)if(['turbine','catwalk','return-stairs'].includes(s.id)){
      paint(s.top,'black');
      for(let i=0;i<s.top.length;i++){
        const j=(i+1)%s.top.length;
        paint([s.top[i],s.top[j],s.bottom[j],s.bottom[i]],'black');
      }
    }
    for(const p of layout.props)if(p.x>=68&&['crate','console'].includes(p.kind)){
      const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[p.x+u*p.w/2,p.y,p.z+v*p.d/2]);
      const cap=ring.map(([x,y,z])=>[x,y+p.h,z]);
      paint(cap,'black');
      for(let i=0;i<4;i++)paint([ring[i],ring[(i+1)%4],cap[(i+1)%4],cap[i]],'black');
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.name='spillway-clerestory-light';
  texture.flipY=false;
  return {swTransmitted:{value:texture},swSunlight:{value:gain},swSkylight:{value:daylight}};
}

// A rough reflection of the facing transoms, projected onto the sealed
// floor. Distort the outline with wear and fade it beside equipment.
export const hallFloor= /* glsl */ `
  if(damP.y<.05 && damP.y>-.02 && top>.9 && all(lessThan(abs(at-vec2(82.,48.)),vec2(14.01)))){
    vec2 uvHall=(at-vec2(68.,34.))/28.;
    float shafts=textureLod(swTransmitted,uvHall,1.15).r;
    float soft=textureLod(swTransmitted,uvHall,3.85).r;
    float light=swSunlight*(.90*shafts+.88*soft)*(1.-ao);
    vec2 eye=at-cameraPosition.xz;
    vec2 reach=(vec2(82.,48.)+sign(eye)*14.-at)/(eye+vec2(.00001));
    float k=min(reach.x,reach.y);
    vec2 glass=at+k*eye;
    float slope=k*cameraPosition.y+2.4*(spill-.5)+.42*(pat3.x-.5);
    float band=1.-smoothstep(.55,3.3,abs(slope-9.95));
    float pane=abs(fract((reach.x<reach.y?glass.y-34.:glass.x-68.)*6./28.)-.5);
    float reflection=band*(1.-smoothstep(.37,.53,pane))*(.12+.88*swSkylight);
    roughnessFactor=clamp(.62*roughnessFactor+.26*(age-.42),.22,.64);
    diffuseColor.rgb*=vec3(.79,.91,.97);
    totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.36,1.09,.68)*light+vec3(.06,.125,.18)*swSkylight);
    totalEmissiveRadiance+=vec3(.056,.089,.124)*reflection*(1.-ao)*(.31+spill);
  }
`;
