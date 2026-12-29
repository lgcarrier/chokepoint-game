// A floating brass compass in the terrazzo and a band of glazed scales
// under the travelling light bind the entrance and both ends of the tube.
function compass({G:{THREE:T},world}){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const ctx=c.getContext('2d'),tau=Math.PI*2;
  const gold='#e8c183',ivory='#dddaca',reef='#248390',ink='#183843';
  ctx.translate(512,512);
  function ring(r,colour,width){
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
  }
  function facet(colour,...points){
    ctx.beginPath();
    for(const p of points)ctx.lineTo(...p);
    ctx.closePath();ctx.fillStyle=colour;ctx.fill();
    ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke();
  }
  ring(478,ink,41);ring(493,gold,5);ring(462,gold,4);ring(450,ink,4);ring(359,ink,18);ring(359,gold,4);
  for(let i=0;i<120;i++){
    ctx.rotate(tau/120);
    const long=i%5===0;
    ctx.fillStyle=long?gold:ivory;
    ctx.fillRect(long?-3:-1.3,-487,long?6:2.6,long?20:9);
  }
  for(let i=0;i<16;i++){
    const r=i%4===0?346:i%2===0?292:203;
    facet(i%4===0?gold:reef,[0,-r],[0,-47],[-49,-95]);
    facet(ink,[0,-r],[49,-95],[0,-47]);
    ctx.rotate(tau/16);
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 74px Georgia';
  for(const s of 'NESO'){
    ctx.fillStyle=ink;ctx.fillText(s,0,-407);
    for(let j=0;j<3;j++){
      ctx.rotate(tau/16);
      facet(j===1?gold:reef,[0,-425],[12,-403],[0,-381],[-12,-403]);
    }
    ctx.rotate(tau/16);
  }
  ring(42,ink,84);ring(73,gold,5);ring(60,reef,5);
  // A diving ray in the hub.
  ctx.fillStyle=ivory;ctx.beginPath();
  ctx.moveTo(-51,-19);ctx.quadraticCurveTo(-9,-12,0,-32);ctx.quadraticCurveTo(9,-12,51,-19);
  ctx.quadraticCurveTo(7,-5,0,45);ctx.quadraticCurveTo(-7,-5,-51,-19);ctx.fill();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const inlay=new T.MeshStandardMaterial({name:'abyss-inlay',map,alphaTest:.4,metalness:.21,roughness:.32,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  world.face(inlay,[[46,.001,91],[52,.001,91],[52,.001,85],[46,.001,85]],[0,1,0],1,[[0,0],[1,0],[1,1],[0,1]]);
}

export function gallery(api){
  const {G:{THREE:T},part,roofPart,world,kit,fixture,sign}=api;
  compass(api);
  // Each cast frame sits outside the 3 m radius collision curve. Lamps
  // and radial shoes are on the dry face, clear of the water volume.
  const brass=new T.MeshStandardMaterial({name:'abyss-arch',color:0xd4a363,metalness:.51,roughness:.32});
  const pi=Math.PI;
  for(const [z,dir] of [[36,-1],[62,1]]){
    function rim(mat,inner,outer,depth,segments,opening){
      const pt=(a,r,v)=>[49+r*Math.cos(a),1.1+r*Math.sin(a),z+dir*v];
      for(let i=0;i<segments;i++){
        const a=pi*(i+opening)/segments,b=pi*(i+1-opening)/segments;
        const norm=[Math.cos((a+b)/2),Math.sin((a+b)/2),0];
        world.face(mat,[pt(a,inner,depth),pt(b,inner,depth),pt(b,outer,depth),pt(a,outer,depth)],[0,0,dir]);
        for(const [r,s] of [[inner,-1],[outer,1]]){
          world.face(mat,[pt(a,r,depth),pt(a,r,0),pt(b,r,0),pt(b,r,depth)],norm.map(x=>s*x));
        }
      }
    }
    rim(kit.trim,3.005,3.49,.082,64,0);
    rim(kit.teal,3.108,3.397,.142,36,.016);
    rim(brass,3.435,3.473,.117,64,0);
    rim(brass,3.083,3.106,.165,64,0);
    rim(kit.cyan,3.027,3.054,.147,64,0);
    for(let j=0;j<36;j++){
      const a=pi*(j+.5)/36;
      const x=49+3.253*Math.cos(a),y=1.1+3.253*Math.sin(a);
      part(j%3===0?'gold':'silver',x,y,z+dir*.149,.065,.065,.026,0,0,a+pi/4);
    }
    for(const s of [-1,1]){
      part('trim',49+s*3.25,.82,z+dir*.083,.5,.64,.166);
      part('teal',49+s*3.25,.81,z+dir*.166,.29,.59,.05);
      part('cyan',49+s*3.04,.82,z+dir*.15,.029,.596,.027);
    }
    for(const x of [46.7,51.3])fixture(x,2.2,z+dir*.64,0x38e5ff,.68);
  }
  // Brass borders follow the main route, with warm inserts at the ribs.
  for(const s of [-1,1]){
    const x=49+s*2.46;
    world.box(brass,x-.018,.499,36.09,x+.018,.504,61.91);
    for(let i=0;i<8;i++){
      const z=37.625+3.25*i;
      part('trim',x+s*.112,.502,z,.155,.005,3.21);
      for(const t of [-1,1])part('#e7bd71',x+s*.112,.505,z+t*1.399,.114,.002,.283);
    }
  }
  // Suspended ribs echo the changing height of the atrium ceiling.
  for(const [lo,hi,z,d] of [[43,55,69,13.97],[38,60,32.5,6.97]]){
    for(let i=0,n=Math.round((hi-lo)/.49);i<n;i++){
      const x=lo+(hi-lo)*(i+.5)/n,h=.154+.116*Math.cos((x-49)*1.03);
      if([42,46,49,52,56].some(u=>Math.abs(x-u)<1.51))continue;
      roofPart('dark',x,6-h/2,z,.13,h,d);
      roofPart('#b98455',x,5.99-h,z,.129,.028,d);
    }
    for(const s of [-1,1]){
      const x=(s<0?lo:hi)-s*.11;
      roofPart('dark',x,5.61,z,.224,.31,d);
      roofPart('cyan',x,5.451,z,.063,.014,d);
    }
  }
  // The orientation island uses the existing three capped display cases.
  part('trim',45,.684,69,2.65,.356,3.547);
  part('silver',45,1.77,69,2.665,.085,3.567);
  part('cyan',45,1.706,69,2.632,.021,3.531);
  for(const s of [-1,1]){
    const z=69+s*1.769;
    part('dark',45,1.274,z,2.287,.619,.038);
    sign('LES REQUINS',45,1.274,z+s*.024,2.142,.419,s<0?pi:0,'#073446','#caf6ee');
  }
  for(let i=0;i<3;i++){
    const x=44+i;
    part('steel',x,2.063,69,.407,.16,2.396);
    for(const s of [-1,1]){
      part('dark',x,2.209,69+s*.845,.408,.226,.579);
      part('cyan',x,2.305,69+s*.999,.206,.054,.048);
    }
  }
}
