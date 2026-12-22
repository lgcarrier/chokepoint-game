
// Shared visible/colliding shoulders around the earthen clearings. Keep a
// compact ridge at the surveyed edge, then break it into wet roots, small
// shelves and an eroded toe under the surface of the slough.
function buildBayouBanks(pads,paths) {
  const faces=[],planting=[],water=-1.85;
  const wav=(x,z)=>.46*Math.sin(.73*x+.32*z)+.27*Math.cos(1.21*z-.37*x)+.19*Math.sin(2.73*x+.21*z);
  function tri(id,a,b,c) {
    const [x,y,z]=b.map((n,k)=>n-a[k]),[u,v,w]=c.map((n,k)=>n-a[k]);
    const normal=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...normal);
    if(len<.0001)return;
    if(normal[1]<0){normal.forEach((v,k)=>normal[k]=-v);[b,c]=[c,b];}
    faces.push({id,kind:'bank',material:'mud',points:[a,b,c],normal:normal.map(v=>v/len),noNav:true});
  }
  for(const pad of pads.filter(p=>p.material==='mud')){
    const ps=pad.points,loop=[];
    for(let i=0;i<ps.length;i++){
      const a=ps[i],b=ps[(i+1)%ps.length],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
      const n=Math.ceil(length/1.07),prev=ps[(i+ps.length-1)%ps.length],px=a[0]-prev[0],pz=a[2]-prev[2],pl=Math.hypot(px,pz);
      for(let k=0;k<n;k++){
        const t=k/n,x=a[0]+dx*t,z=a[2]+dz*t,y=a[1];
        let nx=-dz/length,nz=dx/length;
        if(!k){nx-=pz/pl;nz+=px/pl;const mag=Math.hypot(nx,nz);nx/=mag;nz/=mag;}
        const noise=wav(x,z),shelf=.56+.24*noise,spread=2+.69*noise;
        const p=(dist,h)=>[x+nx*dist,h,z+nz*dist];
        const crest=p(.10+.082*noise,y-.038),root=p(shelf,y-.29-.15*Math.abs(noise)),silt=p(spread,water+.14+.25*noise);
        loop.push([[x,y-.007,z],crest,root,silt,p(spread+1+.61*noise,water-.63)]);
        planting.push({top:crest,shelf:root,toe:silt,normal:[nx,nz],id:pad.id});
      }
    }
    for(let i=0;i<loop.length;i++)for(let k=1;k<loop[i].length;k++){
      const a=loop[i],b=loop[(i+1)%loop.length],id=pad.id+'-shoulder';
      tri(id,a[k-1],b[k-1],b[k]);tri(id,a[k-1],b[k],a[k]);
    }
  }
  // On the west, the boardwalk wraps round a low, narrow cypress hummock.
  // Its bank occasionally slips beneath the deck and reappears beside it.
  const p=paths.find(v=>v.id==='cypress-bend'),rows=[];
  if(p)for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i],dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),steps=Math.ceil(len/1.08);
    for(let j=0;j<steps;j++){
      const t=j/steps,x=a[0]+t*dx,z=a[2]+t*dz,grade=a[1]+t*(b[1]-a[1]);
      if(z<45||z>80)continue;
      const nx=-dz/len,nz=dx/len,smooth=v=>Math.max(0,Math.min(1,v));
      const tip=smooth((z-45)/4)*smooth((80-z)/5),width=(3.4+1.5*Math.sin(z*.22)+.7*wav(x,z))*tip;
      const center=p.width*.5+.7+width*.35,h=water+tip*(1.28+.15*wav(x,z))-.15;
      const pt=(off,y)=>[x+nx*(center+off),y,z+nz*(center+off)];
      const row=[pt(-width-.8,water-.7),pt(-width*.68,h-.32),pt(-width*.14,h+.14),pt(width*.53,h-.11),pt(width*1.2,water+.06),pt(width*1.53+.3,water-.67)];
      rows.push(row);planting.push({top:row[2],shelf:row[3],toe:row[4],normal:[nx,nz],id:'cypress-hummock'});
    }
  }
  for(let i=1;i<rows.length;i++)for(let k=1;k<rows[i].length;k++){
    const a=rows[i-1],b=rows[i];tri('cypress-hummock',a[k-1],b[k-1],b[k]);tri('cypress-hummock',a[k-1],b[k],a[k]);
  }
  return {faces,planting};
}

export { buildBayouBanks };
