
// Courtyard trees sit on surveyed floors. The outer groves grow on the level
// sand apron beyond the cliffs, in small groups along its north and east rims.
function sandstonePalms() {
  const palms=[];
  function plant(id,x,y,z,height,width,yaw,setting) {
    const radius=width*.0645;
    const trunk=setting==='grove'?null:{
      min:[x-radius,y,z-radius],max:[x+radius,y+height*.6169,z+radius]
    };
    palms.push({id:'palm-'+id,position:[x,y,z],height,width,yaw,setting,trunk});
  }
  plant('belvedere',9.71,3.5,28.29,6.65,3.95,1.32,'paving');
  plant('north-court',39.92,0,18.52,7.80,4.95,2.40,'paving');
  plant('north-gate',52.30,0,9.76,7.26,4.32,.53,'paving');
  plant('receiving',90.81,0,14.08,9.27,5.55,1.94,'sand');
  plant('freight-yard',93.01,0,28.86,6.06,3.84,5.72,'sand');
  plant('supply-yard',19.65,0,92.02,7.42,4.80,.28,'sand');
  plant('west-long',10.26,0,75.84,5.78,4.02,3.58,'sand');
  plant('south-court',42.20,0,92.35,6.85,5.05,4.45,'sand');

  const groves=[
    // Beyond A and the north watch. Leave the dome's crown clear.
    [[22.8,-2.1,8.4,5.4],[27.3,-5.7,6.6,4.9],[29.8,-.8,9.3,5.6]],
    [[49.6,-6.5,8.8,5.9],[55.3,-4.9,6.3,5.0]],
    // The palms visible over B continue around the eastern tunnel bank.
    [[80.5,-2.0,8.95,6.1],[84.7,-4.95,6.55,4.75],[86.7,-.9,7.75,5.5]],
    [[101.4,29.2,8.65,5.5],[105.4,32.8,6.20,4.85]],
    [[102.2,65.5,7.95,5.7],[105.3,70.3,5.85,4.8]],
    // Across the southwest wadi, a broken line follows the lower bank.
    [[-18.6,52.6,8.55,5.95],[-23.5,55.6,6.20,5.05]],
    [[11.5,118.4,8.05,5.55],[15.1,121.3,6.15,4.85]],
    [[67.8,124.6,8.50,6.0],[71.4,120.0,6.05,4.55],[76.3,117.8,8.20,5.45]]
  ];
  for(const [group,trees] of groves.entries())for(const [tree,[x,z,height,width]] of trees.entries())
    plant('grove-'+group+'-'+tree,x,-.085,z,height,width,group*2.15+tree*2.44,'grove');
  return palms;
}

// The palms retain Dry Dock's bark and two procedural leaf materials. Older
// fronds hang below the crown; progressively shorter inner fronds rise toward
// the bud. The feathers change width, length and twist along each central rib.
function sandstonePalmCrown(T) {
  function surface() {
    const positions=[],uvs=[],colors=[],indices=[];
    return {
      vertex(p,u,v,color) {
        const index=positions.length/3;
        positions.push(p.x,p.y,p.z);uvs.push(u,v);colors.push(...color);return index;
      },
      triangle(a,b,c){indices.push(a,b,c);},
      finish() {
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
        geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
      }
    };
  }
  const ribs=surface(),blades=surface();
  const whorls=[
    {count:8,phase:.14,reach:.68,lift:.53,fall:.62,pairs:12,tint:[1.28,.96,.72]},
    {count:7,phase:.47,reach:.56,lift:.79,fall:.59,pairs:13,tint:[1.04,1.04,.90]},
    {count:4,phase:1.03,reach:.28,lift:.69,fall:.21,pairs:10,tint:[1.20,1.18,.84]}
  ];
  function feather(start,tip,width,shade) {
    const direction=tip.clone().sub(start);
    const across=new T.Vector3(-direction.z,0,direction.x).normalize().multiplyScalar(width);
    const middle=start.clone().lerp(tip,.44);
    middle.y+=width*.38;
    const ridge=middle.clone();ridge.y+=width*.40;
    const a=blades.vertex(start,.5,0,shade);
    const b=blades.vertex(middle.clone().add(across),0,.44,shade);
    const c=blades.vertex(ridge,.5,.44,shade);
    const d=blades.vertex(tip,.5,1,shade);
    const e=blades.vertex(middle.clone().sub(across),1,.44,shade);
    blades.triangle(a,b,c);blades.triangle(b,d,c);
    blades.triangle(a,c,e);blades.triangle(c,d,e);
  }
  for(const [level,w] of whorls.entries())for(let i=0;i<w.count;i++) {
    const phase=i*2*Math.PI/w.count+w.phase+.12*Math.sin(7*i+level);
    const reach=w.reach*(1+.15*Math.sin(11.13*i+level));
    const lift=w.lift*(1+.13*Math.cos(7.25*i+2*level));
    const fall=w.fall*(1+.16*Math.sin(4.72*i-level));
    const twist=.23*Math.cos(6.93*i+level);
    function spine(t) {
      const a=phase+twist*t*t,r=reach*t*(.72+.28*t);
      return new T.Vector3(r*Math.cos(a),.611+lift*t-fall*t*t,r*Math.sin(a));
    }
    let last;
    const spans=6,sides=3;
    for(let j=0;j<=spans;j++) {
      const t=j/spans,p=spine(t),tangent=spine(t+.003).sub(spine(t-.003)).normalize();
      const across=new T.Vector3(-tangent.z,0,tangent.x).normalize();
      const up=across.clone().cross(tangent).normalize();
      const radius=(.0105-.0086*t)*(1-.11*level),ring=[];
      for(let k=0;k<sides;k++) {
        const a=k*2*Math.PI/sides;
        const v=p.clone().addScaledVector(across,radius*Math.cos(a)).addScaledVector(up,radius*Math.sin(a));
        ring.push(ribs.vertex(v,t,k/sides,w.tint));
      }
      if(last)for(let k=0;k<sides;k++) {
        const n=(k+1)%sides;
        ribs.triangle(last[k],ring[k],last[n]);ribs.triangle(ring[k],ring[n],last[n]);
      }
      last=ring;
    }
    for(let j=0;j<w.pairs;j++)for(const side of [-1,1]) {
      const t=.12+.81*(j+.25*side+.35)/w.pairs,p=spine(t);
      const plume=Math.sin(t*Math.PI)**.74;
      const a=phase+twist*t*t,radial=new T.Vector3(Math.cos(a),0,Math.sin(a));
      const sideways=new T.Vector3(-radial.z,0,radial.x);
      const length=(.028+.145*plume)*(1-.19*level)*(1+.14*Math.sin(2.6*j+side+i));
      const tip=p.clone().addScaledVector(sideways,side*length)
                         .addScaledVector(radial,.029+length*(.42+.49*t));
      tip.y+=length*(.25*level-.38-.35*t+.18*Math.sin(j*.73+i));
      feather(p,tip,(.006+.014*plume)*(1-.14*level),w.tint);
    }
    feather(spine(.91),spine(1.07),.012-.0016*level,w.tint);
  }
  return {'interior-leaf':ribs.finish(),'interior-lime':blades.finish()};
}

function addSandstonePalms(G,root,palms,kit,draw) {
  const T=G.THREE;
  const entry=window.landscapeProps.find(p=>p.id==='date-palm');
  const tree=window.buildLandscapeProp(G,entry);
  tree.updateMatrixWorld(true);
  const parts=[];
  tree.traverse(part=>{if(part.isMesh)parts.push(part);});
  const stem=parts.find(part=>part.material.name==='interior-walnut');
  const foot=new T.Vector3().applyMatrix4(stem.matrixWorld);
  const pivot=new T.Object3D(),matrix=new T.Matrix4(),origin=new T.Matrix4().makeTranslation(-foot.x,-foot.y,-foot.z);
  const tints=[0xfaf4d9,0xedf0de,0xe3ead8,0xfffaea];
  const crown=sandstonePalmCrown(T);
  const joint=new T.Matrix4().makeTranslation(0,.611,0),unseat=new T.Matrix4().makeTranslation(0,-.611,0);
  const growth=new T.Object3D();
  let triangles=0;
  for(const part of parts) {
    const geometry=crown[part.material.name]||part.geometry;
    const material=part===stem?part.material:part.material.clone();
    if(part!==stem){material.vertexColors=true;material.side=T.DoubleSide;}
    const batch=new T.InstancedMesh(geometry,material,palms.length);
    batch.name='sandstone-date-palm-'+part.material.name;
    batch.castShadow=true;batch.receiveShadow=true;
    for(const [index,p] of palms.entries()) {
      pivot.position.fromArray(p.position);
      // Courtyard trunks are vertical along their collision proxies. In the
      // outer groves paired stems lean apart and shade different neighbours.
      const lean=p.setting==='grove'?(index%2?.073:-.096):0;
      pivot.rotation.set(0,p.yaw,lean,'YXZ');
      pivot.scale.set(p.width/entry.w,p.height/entry.h,p.width/entry.w);
      pivot.updateMatrix();
      matrix.copy(pivot.matrix).multiply(origin).multiply(part.matrixWorld);
      if(part!==stem) {
        growth.scale.set(1+.12*Math.sin(2.3*index),1+.12*Math.cos(4.1*index),1-.08*Math.sin(2.3*index));
        growth.rotation.z=.13*Math.sin(1.81*index+.4);
        growth.updateMatrix();
        matrix.multiply(joint).multiply(growth.matrix).multiply(unseat);
        batch.setColorAt(index,new T.Color(tints[index%tints.length]));
      }
      batch.setMatrixAt(index,matrix);
    }
    batch.computeBoundingSphere();root.add(batch);
    triangles+=(geometry.index?.count||geometry.attributes.position.count)/3*palms.length;
  }
  // Only the cobbled courtyards need a tree opening. Low ashlar lips
  // surround recessed, irrigated soil where the palms emerge from the paving.
  for(const {position:[x,y,z],setting,width,yaw} of palms)if(setting==='paving') {
    const radius=width*.143;
    draw.lathe(kit.insetStone,x,y+.003,z,[[0,radius+.095],[.063,radius+.095],[.081,radius]],10,yaw);
    draw.lathe(kit.lowerSand,x,y+.082,z,[[0,radius-.028],[.002,radius-.028]],10,yaw);
  }
  return {trees:palms.length,draws:parts.length,triangles};
}

export { addSandstonePalms, sandstonePalmCrown, sandstonePalms };
