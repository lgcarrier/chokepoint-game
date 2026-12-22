// Pigment multipliers in linear RGB. Collision material remains authoritative for
// penetration and audio. Resolve only the finish of generic masonry for drawing.
const responses={
  concrete:{plume:[1.05,1.02,.97],chip:[1.14,1.1,1.04],mark:[1.08,1.06,1]},
  brick:{plume:[1.16,.53,.31],chip:[1.17,.44,.23],mark:[1.1,.45,.27]},
  stone:{plume:[.86,.96,.88],chip:[.85,.94,.83],mark:[.92,.96,.88]},
  metal:{plume:[.67,.72,.77],chip:[1.54,1.63,1.69],mark:[1.05,1.08,1.12]},
  wood:{plume:[1.09,.91,.69],chip:[1.15,.97,.79],mark:[1.03,.92,.8]},
  dirt:{plume:[1.18,.94,.73],chip:[1,.85,.68],mark:[1,.76,.52]},
  glass:{plume:[.74,.88,.99],chip:[1.15,1.34,1.46],mark:[.94,1,1.06]},
  rubber:{plume:[.64,.68,.72],chip:[.66,.69,.73],mark:[.78,.82,.86]}
};
export function response(kind){return responses[kind] || responses.concrete;}

export function finishKind(name){
  if(/brick|brique|terracotta/i.test(name))return 'brick';
  if(/stone|limestone|granite|basalt|slate|rock.face/i.test(name))return 'stone';
  if(/soil|grass|earth|sand_ground|gravel|mud|dirt/i.test(name))return 'dirt';
}

// Only index relevant visible finishes. Test a short segment through the
// collision point so a brick face behind a thin plate cannot override metal.
export function createSurfaceProbe(G){
  const T=G.THREE,ray=new T.Raycaster(),hits=[],entries=[];
  G.level?.root?.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||!mesh.visible)return;
    const m=mesh.material;
    const kind=finishKind((m?.name||'')+' '+mesh.name+' '+(m?.userData?.sourceTexture||''));
    if(!kind || m?.transparent)return;
    mesh.updateWorldMatrix(true,false);
    const geo=mesh.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    const box=geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.055);
    entries.push({mesh,kind,box});
  });
  ray.far=.11;
  return (p,n,kind)=>{
    if(kind!=='concrete' || !entries.length)return kind;
    ray.ray.origin.copy(p).addScaledVector(n,.055);
    ray.ray.direction.copy(n).negate();
    for(const entry of entries){
      if(!entry.box.containsPoint(p)||!entry.mesh.visible)continue;
      hits.length=0;
      entry.mesh.raycast(ray,hits);
      if(hits.length)return entry.kind;
    }
    return kind;
  };
}

// The shared atlas is 4 x 2. Work on its height field BEFORE the engine derives
// tangent normals. Keep the original radial dents, grain, cracks and scorch.
export function finishAtlas(size,paint,orm,height){
  let seed=0x178ad;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=2*Math.PI,r=size/2;
  const layers=[paint,orm,height];
  for(let tile=0;tile<8;tile++){
    for(const c of layers){
      c.save();
      c.translate((tile%4+.5)*size,(Math.floor(tile/4)+.5)*size);
    }
    const metal=tile<2,masonry=tile===2||tile===3,wood=tile===4,soot=tile===5;
    const glass=tile===7;
    // Fine chips share a silhouette in albedo, roughness/metalness and height.
    const count=metal?62:masonry?98:wood?42:soot?220:glass?23:58;
    for(let j=0;j<count;j++){
      const angle=tau*random();
      const dist=r*(metal?.084+.15*random():wood?.11+.54*random():glass?.06+.16*random():
        soot?.12+.77*random():.105+.36*random()**1.7);
      const x=Math.cos(angle)*dist*(wood?.37:1),y=Math.sin(angle)*dist;
      const w=(.6+random()**2*(masonry?4.7:2.7))*size/256;
      const h=w*(wood?4.6:.38+.65*random()),roll=wood?.09*random():angle;
      const light=random()>.48;
      const color=metal?(light?'#d6d9d5ad':'#393130ba'):wood?(light?'#fad993aa':'#50271294'):
        glass?'#dbf4ffab':soot?'#17100c66':light?'#cfbfabcc':'#352b239e';
      const grey=light?156:98;
      for(const c of layers){
        c.fillStyle=c===paint?color:c===orm?(metal?'#0064df':glass?'#005412':'#00f003'):
          'rgb('+grey+','+grey+','+grey+')';
        c.beginPath();c.ellipse(x,y,w,h,roll,0,tau);c.fill();
      }
    }
    for(const c of layers)c.restore();
  }
}

// Clip the existing projected quad and UVs at ledges. Probe along its local
// axes, including slopes. Preserve the centre and texel scale of the wound.
export function createProjection(G){
  const T=G.THREE,origin=new T.Vector3(),inward=new T.Vector3(),axis=new T.Vector3();
  const centre=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  const sourceNormal=new T.Vector3(),rotation=new T.Quaternion();
  const cast=(p,d,range)=>G.fxRay?G.fxRay(p,d,range):G.physics.raycast(p,d,range);
  function extent(n,sign){
    function supported(fraction){
      origin.copy(centre).addScaledVector(axis,fraction*sign).addScaledVector(n,.045);
      const hit=cast(origin,inward,.09);
      return hit && Math.abs(hit.normal.dot(n))>.96;
    }
    if(supported(1))return 1;
    let lo=0,hi=1;
    for(let i=0;i<4;i++){
      const mid=(lo+hi)*.5;
      if(supported(mid))lo=mid;else hi=mid;
    }
    return lo;
  }
  return (batch,slot,p,n,kind,blast)=>{
    const start=slot*4, pos=batch.pos, uv=batch.uv, tint=response(kind).mark;
    // The original blast sprite is horizontal. Rotate its entire projection
    // onto the receiver on ramps, including the tangent basis for lighting.
    if(blast){
      sourceNormal.fromBufferAttribute(batch.nor,start);
      rotation.setFromUnitVectors(sourceNormal,n);
    }
    for(let i=start;i<start+4;i++){
      if(blast){
        origin.fromBufferAttribute(pos,i).sub(p).applyQuaternion(rotation).add(p);
        pos.setXYZ(i,origin.x,origin.y,origin.z);
        batch.nor.setXYZ(i,n.x,n.y,n.z);
      }else batch.col.setXYZ(i,...tint);
      pos.setXYZ(i,pos.getX(i)-.002*n.x,pos.getY(i)-.002*n.y,pos.getZ(i)-.002*n.z);
    }
    if((!G.fxRay && !G.physics?.raycast) || (!blast && p.distanceToSquared(G.camera.position)>28*28))return;
    inward.copy(n).negate();
    centre.copy(p);
    // Collision proxies can be coarser than the mesh. Avoid clipping to an
    // unrelated surface. Suppress unsupported glass left after a pane breaks.
    origin.copy(p).addScaledVector(n,.045);
    const hit=cast(origin,inward,.09);
    if(!hit||Math.abs(hit.normal.dot(n))<.96){
      if(kind==='glass')for(let i=start;i<start+4;i++)batch.col.setW(i,0);
      return;
    }
    origin.fromBufferAttribute(pos,start);
    u.fromBufferAttribute(pos,start+1).sub(origin).multiplyScalar(.5);
    v.fromBufferAttribute(pos,start+3).sub(origin).multiplyScalar(.5);
    axis.copy(u);
    const left=extent(n,-1),right=extent(n,1);
    axis.copy(v);
    const bottom=extent(n,-1),top=extent(n,1);
    if(left+right+bottom+top===4)return;
    const x=uv.getX(start),y=uv.getY(start),dx=uv.getX(start+2)-x,dy=uv.getY(start+2)-y;
    centre.fromBufferAttribute(pos,start).add(u).add(v);
    for(let j=0;j<4;j++){
      const a=j===0||j===3?-left:right,b=j<2?-bottom:top;
      origin.copy(centre).addScaledVector(u,a).addScaledVector(v,b);
      pos.setXYZ(start+j,origin.x,origin.y,origin.z);
      uv.setXY(start+j,x+.5*(1+a)*dx,y+.5*(1+b)*dy);
    }
  };
}
