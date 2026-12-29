// A single indexed sweep for all sixteen headers. The bend and its straight
// share an actual ring of normals. UVs follow the jacket round both corners.
export function pipework({G:{THREE:T},root,layout}){
  const jacket=document.createElement('canvas');
  jacket.width=1024;jacket.height=512;
  const ctx=jacket.getContext('2d');
  const ink='#122634',paper='#e2e7df';
  function rect(x,y,w,h,c){
    ctx.fillStyle=c;ctx.fillRect(x,y,w,h);
  }
  function band(x,w,c){rect(x,0,w,512,c);}
  rect(0,0,1024,512,'#d7d6c8');
  for(const x of [3,507,525,1007]){
    band(x,3,'#a39987');band(x+3,2,'#f5ebdb');
  }
  // Enamel seam runs along the top and underside. Mark both flanks
  // with the same flow direction, including the far side of each aisle.
  for(const y of [0,256,512]){
    rect(0,y-1.5,1024,3,'#9b9e95');
    rect(0,y+2,1024,1,'#f6ede2');
    for(let x=6;x<1024;x+=44)rect(x,y-1.5,4,4,ink);
  }
  for(const [x,y,side] of [[286,128,1],[286,384,-1]]){
    ctx.save();ctx.translate(x,y);ctx.scale(side,side);
    rect(-126,-30,252,60,ink);
    rect(-122,-26,244,52,paper);
    rect(-119,-23,238,46,ink);
    ctx.fillStyle=paper;ctx.font='bold 27px Arial';ctx.fillText('EAU DE MER',-105,10,154);
    for(let j=0;j<2;j++){
      const a=79+j*19;
      ctx.beginPath();ctx.moveTo(a,-14);ctx.lineTo(a+12*side,0);ctx.lineTo(a,14);
      ctx.strokeStyle=paper;ctx.lineWidth=6;ctx.stroke();
    }
    ctx.restore();
  }
  let seed=842;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<26500;i++)rect(rng()*1024,rng()*512,1+rng()**6*11,1.55,rng()<.6?'#1e0d0419':'#ffffff41');
  const map=new T.CanvasTexture(jacket);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'abyss-porcelain-pipe',vertexColors:true,map,metalness:.22,roughness:.37});
  const positions=[],normals=[],uv=[],colours=[],indices=[];
  const r=.292,R=.41,segments=24,quarter=Math.PI/2;
  for(const {x,y,z,d} of layout.props.filter(p=>p.kind==='filter')){
    for(const side of [-1,1]){
      const pigment=new T.Color(side<0?0x79aabd:0xe6dec3);
      const run=d-1.5,repeats=2;
      let previous;
      function ring(angle,offset,lift=0){
        const a=Math.cos(angle),b=Math.sin(angle);
        const start=positions.length/3;
        const v=offset+run/2+R*angle+Math.sign(angle)*lift;
        for(let j=0;j<=segments;j++){
          const theta=j*2*Math.PI/segments,s=Math.sin(theta),c=Math.cos(theta);
          positions.push(x+side*.337+r*s,y+1.27-R-lift+(R+r*c)*a,z+offset+(R+r*c)*b);
          normals.push(s,c*a,c*b);
          uv.push(.78+v*repeats/run,j/segments);
          const shade=.67+.33*(c*.5+.5);
          colours.push(pigment.r*shade,pigment.g*shade,pigment.b*shade);
          if(previous!==undefined&&j<segments){
            const u=previous+j,w=start+j;
            indices.push(u,w,w+1,u,w+1,u+1);
          }
        }
        previous=start;
      }
      ring(-quarter,-run/2,.434);
      for(let i=-10;i<=0;i++)ring(i*quarter/10,-run/2);
      for(let i=0;i<=10;i++)ring(i*quarter/10,run/2);
      ring(quarter,run/2,.434);
    }
  }
  const geometry=new T.BufferGeometry();
  for(const [name,a,n] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',colours,3]])
    geometry.setAttribute(name,new T.Float32BufferAttribute(a,n));
  geometry.setIndex(indices);geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,mat);mesh.name='Abyss seawater returns';root.add(mesh);
}
