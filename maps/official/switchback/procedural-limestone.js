
/* Original weathered limestone, authored entirely as a seeded material field.
 * No photographs, source textures, traced contours or albedo-derived depth.
 * Bake once at loading: albedo sRGB; semantic height and ORM are linear.
 * Periodic domain warp, bed erosion, joints and pores share physical masks. */
function bakeProceduralLimestone(size=1024,seed=6821){
  const albedo=new Uint8Array(size*size*4),height=new Uint8Array(albedo.length),orm=new Uint8Array(albedo.length);
  const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
  const hash=(x,y,s)=>{let n=Math.imul(x+257,1597)^Math.imul(y+31,3413)^Math.imul(s,7919);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
  function noise(u,v,p,s){const x=u*p,y=v*p,a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,fx=f*f*(3-2*f),fy=g*g*(3-2*g),wrap=n=>(n%p+p)%p;return mix(mix(hash(wrap(a),wrap(b),s),hash(wrap(a+1),wrap(b),s),fx),mix(hash(wrap(a),wrap(b+1),s),hash(wrap(a+1),wrap(b+1),s),fx),fy);}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=(y*size+x)*4;
    const broad=noise(u,v,4,seed),meso=noise(u,v,16,seed+11),fine=noise(u,v,96,seed+23),micro=noise(u,v,256,seed+27);
    const warp=noise(u,v,8,seed+3),beds=v*7+(broad-.5)*.6+(warp-.5)*.32+(meso-.5)*.14,band=beds-Math.floor(beds);
    const lip=smooth(.035,.12,band)*(1-smooth(.86,.99,band)),seam=(1-smooth(.012,.055,Math.min(band,1-band)))*smooth(.28,.65,meso);
    // Staggered sediment joints, broken intermittently rather than black lines.
    const row=(Math.floor(beds)%7+7)%7,xx=u*5+hash(row,7,seed)*.7+(warp-.5)*.16,q=xx-Math.floor(xx);
    const joint=(1-smooth(.006,.032,Math.min(q,1-q)))*smooth(.36,.65,meso)*smooth(.06,.18,band);
    let nearest=100,second=100,facet=.5;
    const cellX=u*6+(warp-.5)*.13,cellY=v*6+(meso-.5)*.1,ix=Math.floor(cellX),iy=Math.floor(cellY);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const cx=ix+dx,cy=iy+dy,px=(cx%6+6)%6,py=(cy%6+6)%6;
      const h=hash(px,py,seed+57),vx=cx+.12+h*.76-cellX,vy=cy+.12+hash(px,py,seed+59)*.76-cellY,d=vx*vx+vy*vy;
      if(d<nearest){second=nearest;nearest=d;facet=h;}else if(d<second)second=d;
    }
    const fracture=(1-smooth(.008,.045,second-nearest))*smooth(.4,.72,warp);
    const pores=smooth(.78,.94,micro)*smooth(.51,.78,fine),mineral=smooth(.30,.72,broad);
    const weather=(meso-.5)*19+(fine-.5)*10+(micro-.5)*3+(facet-.5)*12,shade=seam*6+joint*7+pores*10+fracture*12;
    albedo[k]=168+weather+(mineral-.5)*17-shade;
    albedo[k+1]=159+weather+(mineral-.5)*12-shade*.93;
    albedo[k+2]=140+weather+(mineral-.5)*7-shade*.83;albedo[k+3]=255;
    const h=clamp(.48+(broad-.5)*.32+(meso-.5)*.16+lip*.12-seam*.14-joint*.09-fracture*.14-pores*.035+(fine-.5)*.035);
    height[k]=height[k+1]=height[k+2]=Math.round(h*255);height[k+3]=255;
    orm[k]=Math.round((1-seam*.1-joint*.1-fracture*.13-pores*.1)*255);
    orm[k+1]=Math.round(clamp(.89+(fine-.5)*.055+seam*.055+pores*.035)*255);orm[k+2]=0;orm[k+3]=255;
  }
  return {albedo,height,orm,width:size,heightPixels:size,reliefMetres:.055,provenance:'original procedural sediment field; no image inputs'};
}

export { bakeProceduralLimestone };
