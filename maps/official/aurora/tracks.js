// Small repeating imprint for the steel shoes, independent of the broad
// packed-snow mask. A folded strip follows the tangents of each bend.
export function trackPrinter(T,layout,face,random){
  const sheet=document.createElement('canvas');
  sheet.width=256;sheet.height=512;
  const c=sheet.getContext('2d');
  function mark(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  for(let i=0;i<8;i++){
    const y=i*64,x=128+Math.floor(random()*5)-2;
    for(const s of [-1,1]){
      c.save();c.translate(x,y+32);c.scale(s,1);
      mark('#20335195',64,-32,6,64);
      mark('#1e3044ab',3,-23,65,32);
      mark('#0c2137ac',3,-22,64,6);
      mark('#d8eeff91',2,11,65,4);
      mark('#223b4da1',30,8,20,22);
      mark('#8697ab70',20,-12,34,13);
      for(let j=0;j<240;j++){
        const u=random(),a=69+Math.pow(u,2)*45;
        mark(j%3?'#e0effc7a':'#172f417a',a,random()*62-31,1+random()*6,1+random()*6);
      }
      c.restore();
    }
  }
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<8700;i++)mark('#ffffff96',random()*256,random()*512,random()*5,random()*4);
  const map=new T.CanvasTexture(sheet);
  map.name='aurora-track-lugs';map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const tread=new T.MeshStandardMaterial({name:'aurora-track-imprint',map,opacity:.85,
    transparent:true,depthWrite:false,roughness:.59});
  const snow=layout.slabs.filter(s=>s.kind==='floor'&&s.material==='snow');
  // Clip in XZ with texture coordinates attached. In particular a single
  // shoe crossing the ramp toe is split between two different grades.
  function clip(poly,axis,bound,sign){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length];
      const a=(p[axis]-bound)*sign,b=(q[axis]-bound)*sign;
      if(a>=0)out.push(p);
      if(a*b<0)out.push(p.map((v,j)=>v+(q[j]-v)*a/(a-b)));
    }
    return out;
  }
  return path=>{
    let length=0,prev;
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i],a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],r=.44/Math.hypot(dx,dz);
      length+=Math.hypot(x-a[0],z-a[1]);
      const next=[-1,1].map((s,j)=>[x+s*r*dz,z-s*r*dx,j,length/1.76]);
      if(prev)for(const {top:[[l,y,t],p,[u,,v],q]} of snow){
        let poly=[...prev,next[1],next[0]];
        for(const [axis,bound,s] of [[0,l,1],[0,u,-1],[1,t,1],[1,v,-1]])poly=clip(poly,axis,bound,s);
        if(poly.length<3)continue;
        const points=poly.map(([x,z])=>[x,y+.017+(x-l)*(q[1]-y)/(u-l)+(z-t)*(p[1]-y)/(v-t),z]);
        face(tread,points,[0,1,0],1,poly.map(w=>w.slice(2)));
      }
      prev=next;
    }
  };
}

// Deposit along the windward base of the guardrail, including inclined
// sections. The deepest part stays inside the rail's player clip.
export function snowEdges(layout,{face},snow){
  const aprons=layout.slabs.filter(s=>s.kind==='floor'&&s.material==='snow');
  for(const {a,b} of layout.rails){
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
    const count=Math.ceil(length*2.7);
    const x=(a[0]+b[0])/2+dz/length*.3,z=(a[2]+b[2])/2-dx/length*.3;
    const side=aprons.some(({top:[[u,,v],,[U,,V]]})=>x>=u&&x<=U&&z>=v&&z<=V)?1:-1;
    let prev;
    for(let j=0;j<=count;j++){
      const f=j/count,at=f*length;
      const pulse=.5+.24*Math.sin(at*2+a[2])+.26*Math.cos(at*4.73+a[0]);
      const lift=Math.min(1,at,length-at)*pulse;
      const p=(u,h)=>[a[0]+f*dx+side*dz*u/length,a[1]+(b[1]-a[1])*f+h,a[2]+f*dz-side*dx*u/length];
      const ridge=[p(.153,.095+lift*.184),p(.24+lift*.14,.051+.077*lift),p(.36+lift*.41,-.007)];
      if(prev)for(let i=0;i<2;i++){
        face(snow,[prev[i],prev[i+1],ridge[i+1],ridge[i]],[0,1,0],.92+i*.13);
      }
      prev=ridge;
    }
  }
}
