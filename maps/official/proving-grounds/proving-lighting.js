import { createNocturneBatches } from '../../shared/nocturne-art.js';

// Pack the broad planar surfaces in one linear light chart. RGB holds diffuse
// fixture spill and alpha holds contact visibility. No extra lights per pixel,
// no screen-space halo, and the same UVs work in the dry and wet shaders.
function provingLightChart(kit,layout){
  const {T,draw,lids,lampSites}=kit;
  const size=2048,scale=7,charts=[],finishes=new Map();
  const bytes=new Uint8ClampedArray(size*size*4);
  const texture=new T.DataTexture(new Uint8Array(bytes.buffer),size,size);
  texture.name='proving-workshop-irradiance';
  texture.minFilter=texture.magFilter=T.LinearFilter;
  const night=1-window.CZProvingClimate.daylight;
  function finish(source){
    if(finishes.has(source))return finishes.get(source);
    const m=source.clone();
    m.name='proving-lit-'+source.name;
    // Weather decorates both the original batch and this clone later.
    // Capture the dry recipe now so wetness runs once on each material.
    const recipe=source.customProgramCacheKey(),prepare=source.onBeforeCompile.bind(m);
    m.customProgramCacheKey=()=>recipe+'-pg-lightchart-1';
    m.onBeforeCompile=(s,renderer)=>{
      prepare(s,renderer);
      s.uniforms.pgLight={value:texture};
      s.vertexShader='attribute vec2 pgChart; varying vec2 vPgChart;\n'+
        s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPgChart=pgChart;');
      s.fragmentShader='uniform sampler2D pgLight; varying vec2 vPgChart;\n'+
        s.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec4 spill=texture2D(pgLight,vPgChart);
          diffuseColor.rgb*=spill.a;
          totalEmissiveRadiance+=diffuseColor.rgb*spill.rgb;
        `);
    };
    finishes.set(source,m);return m;
  }
  // A pair of batches per material (fixed and removable). Keep the original
  // metre UVs on channel zero, separate from the unwrapped light rectangles.
  const batches=[draw,lids].map(()=>createNocturneBatches(T));
  function face(batch,source,points,normal,shade=1){
    const [a,b,,d]=points,u=b.map((v,i)=>v-a[i]),v=d.map((x,i)=>x-a[i]);
    const width=Math.hypot(...u),height=Math.hypot(...v);
    if(width<.5||height<.5||source.transparent||source===kit.k.water){
      batch.polygon(source,points,normal,shade);return;
    }
    const index=batch===lids?1:0,material=finish(source);
    const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
    charts.push({index,material,a,u:u.map(x=>x/width),v:v.map(x=>x/height),normal,w,h,du:width/w,dv:height/h});
    batches[index].polygon(material,points,normal,shade);
  }
  const obstacles=layout.boxes.map(({min,max})=>({min,max}));
  for(const {ring,top} of layout.walls)obstacles.push({
    min:[0,1,2].map(i=>Math.min(...ring.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...top.map(p=>p[i])))
  });
  function illuminate({a,u,v,w,h,du,dv,normal:[nx,ny,nz],x,y}){
    const [ox,oy,oz]=a,wall=ny===0;
    const base=wall?.82:.89;
    const at=(i,j)=>4*(x+i+size*(y+j));
    for(let j=0;j<=h;j++){
      // The wall's own datum follows the floor or ramp, including the pit.
      const fade=wall?1-.52*Math.exp(-j*dv*2.5)-.24*Math.exp((j-h)*dv*2):1;
      for(let p=at(0,j)+3,end=at(w,j)+3;p<=end;p+=4)bytes[p]=255*base*fade;
    }
    const project=(vec,x,y,z)=>vec[0]*(x-ox)+vec[1]*(y-oy)+vec[2]*(z-oz);
    if(!wall)for(const {min:L,max:H} of obstacles){
      if(H[1]<oy+.02||L[1]>oy+.12)continue;
      const left=(L[2]-oz)/du,right=(H[2]-oz)/du,top=(L[0]-ox)/dv,bottom=(H[0]-ox)/dv;
      for(let j=Math.max(0,Math.floor(top-9));j<=Math.min(h,bottom+9);j++)
        for(let i=Math.max(0,Math.floor(left-9));i<=Math.min(w,right+9);i++){
          const dx=Math.max(top-j,j-bottom,0)*dv,dz=Math.max(left-i,i-right,0)*du;
          const visibility=1-.68*Math.exp(-Math.sqrt(dx*dx+dz*dz)*3.2);
          const p=at(i,j)+3;
          bytes[p]=Math.min(bytes[p],255*base*visibility);
        }
    }
    for(const light of lampSites){
      const {x:X,y:Y,z:Z}=light;
      const depth=nx*(X-ox)+ny*(Y-oy)+nz*(Z-oz);
      if(depth<=.02||depth>(light.well?10:7.6))continue;
      if(light.well&&(wall||oy!==-9))continue;
      // Keep the stacked decks independent. The uppermost fittings over
      // the open five lanes are allowed a longer throw.
      const highBay=ox===38&&oz===6&&oy===0||oy===0&&ox===50&&Y>6&&Z>54&&Z<66;
      if(!wall&&!light.well&&depth>(highBay?7.6:4.15))continue;
      const cx=project(u,X,Y,Z)/du,cy=project(v,X,Y,Z)/dv;
      const spread=(light.radius||(.85+.32*depth)),rx=spread*2.5/du,ry=spread*2.5/dv;
      const l=Math.max(0,Math.floor(cx-rx)),r=Math.min(w,cx+rx);
      if(l>r)continue;
      const intensity=light.power??((.46+night*.44)/(1+.061*depth*depth));
      const colour=light.tint||[1,.74,.46];
      for(let j=Math.max(0,Math.floor(cy-ry));j<=Math.min(h,cy+ry);j++){
        const dy=(j-cy)*dv/spread;
        for(let i=l;i<=r;i++){
          const dx=(i-cx)*du/spread;
          const energy=255*intensity*Math.exp(-dx*dx-dy*dy),p=at(i,j);
          bytes[p]+=energy*colour[0];bytes[p+1]+=energy*colour[1];bytes[p+2]+=energy*colour[2];
        }
      }
    }
  }
  function build(root,cover){
    let x=1,y=1,row=0;
    for(const t of charts.slice().sort((a,b)=>b.h-a.h)){
      if(x+t.w+2>=size){x=1;y+=row+3;row=0;}
      if(y+t.h+2>=size)throw Error('Proving Grounds light atlas overflow');
      t.x=x;t.y=y;
      illuminate(t);
      row=Math.max(row,t.h);x+=t.w+3;
    }
    texture.needsUpdate=true;
    const totals={triangles:0,draws:0};
    for(const [i,batch] of batches.entries()){
      const group=new T.Group(),stats=batch.build(group);
      (i?cover:root).add(group);
      totals.triangles+=stats.triangles;totals.draws+=stats.draws;
      for(const mesh of group.children){
        const uv=[];
        for(const t of charts)if(t.index===i&&t.material===mesh.material){
          const l=(t.x+.5)/size,r=l+t.w/size,b=(t.y+.5)/size,h=b+t.h/size;
          uv.push(l,b,r,b,r,h,l,h);
        }
        if(uv.length!==mesh.geometry.attributes.position.count*2)throw Error('Unmapped workshop face');
        mesh.geometry.setAttribute('pgChart',new T.Float32BufferAttribute(uv,2));
      }
    }
    kit.inventory['light-chart-faces']=charts.length;
    return totals;
  }
  return {face,build};
}

export { provingLightChart };
