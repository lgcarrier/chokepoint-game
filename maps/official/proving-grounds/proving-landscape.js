import { createSwitchbackNeedles, growSwitchbackFir, switchbackTalusMaterial } from '../../shared/switchback-landscape.js';
import { createNocturneBatches } from '../../shared/nocturne-art.js';

// The outer service road and the distant watershed are render-only. Keep the
// excavations open all the way down to the playable negative elevations.
function provingEarth(T,root,k,rng,escape){
  const {sin,cos,abs,max,min}=Math;
  const smooth=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const verge=(x,z)=>max(abs(x-70)-70,abs(z-60)-60);
  const roadGrade=-.35;
  function pointHeight(x,z){
    const d=verge(x,z);
    const bumps=.22*sin(x*.34+z*.47)+.45*cos(z*.31-x*.14)+.3*sin(x*.15+z*.06);
    const bluff=10+5*sin(z*.071+x*.083)+2*cos(z*.12-x*.09)+1.8*sin(x*.21)*sin(z*.25);
    const foothill=10*smooth(d,30,86)+bluff*smooth(d,15,58)+bumps*min(.7+.026*max(0,d),2.6)*smooth(d,12,26);
    // The angular phase continues along the grain down each mountainside.
    const angle=Math.atan2(z-60,x-70);
    const wave=.69+.18*sin(angle*6)+.19*cos(angle*11+1.8);
    const phase=angle+.00094*d+.008*sin(d*.108);
    const ridge=abs(cos(phase*19))+.54*abs(sin(phase*37+1.6))+.24*abs(cos(phase*81));
    const peak=(wave*57+19*(1-ridge))*smooth(d+3*sin(z*.108+x*.136),58,117)*(1-smooth(d,119,168));
    // The edge of each 23 cm floor slab stays embedded in the berm.
    // Return to the road grade before reaching the apron and the helipad.
    const setback=Math.max(0,Math.min(
      max(4-x,x-136,38-z,z-78),
      max(36-x,x-104,4-z,z-40)
    ));
    const embankment=1-smooth(setback,0,2);
    // Continue both service roads into the forest below the southern rim.
    const road=z>102?smooth(Math.min(abs(x+6),abs(x-146)),4,11):1;
    return roadGrade+.18*embankment+bumps*(.044-.026*embankment)+road*(foothill+peak);
  }
  // Coarse vertices over distant ridges, 2 m cells across the compound.
  // Cut lines coincide with the canyon, stairs and bunker retaining walls.
  function axis(limit){
    const values=[];
    for(let x=-196;x<=limit+196;x+=x< -40||x>=limit+40?4:2)values.push(x);
    return values;
  }
  const xs=[...new Set([...axis(140),escape.x0,escape.x1])].sort((a,b)=>a-b);
  const zs=axis(120),nx=xs.length;
  const positions=[],uv=[],colors=[],indices=[],south=[];
  const rock=new T.Color(),snow=new T.Color(0xe5e9e9);
  const forest=new T.Color(.12,.21,.16),stone=new T.Color(.62,.72,.82);
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries()){
    const y=pointHeight(x,z);
    positions.push(x,y,z);
    uv.push(x,z);
    const brightness=.87+.14*sin(x*.41+z*.28)+.14*cos(z*.52-x*.31)+.19*rng();
    const patina=.5+.22*sin(x*.14-z*.41)+.26*cos(z*.28+x*.27);
    rock.setRGB(.41+.26*patina,.58+.18*patina,.31+.14*patina);
    rock.lerp(forest,smooth(y,1,17));
    rock.lerp(stone,smooth(y,20,43));
    rock.lerp(snow,smooth(y+3*sin(z*.68+x*.39)+12*patina,54,71));
    rock.multiplyScalar(brightness);
    colors.push(rock.r,rock.g,rock.b);
    if(!i||!j)continue;
    if(x>14&&x<=58&&z>76&&z<=112||x>76&&x<=118&&z>78&&z<=114||
        x>escape.x0&&x<=escape.x1&&z>escape.z0&&z<=escape.z1)continue;
    const d=j*nx+i;
    const cut=x>14&&x<=58&&z>112&&z<=160||x>76&&x<=118&&z>114&&z<=160||
      x>58&&x<=76&&z>78&&z<=160;
    (cut?south:indices).push(d-nx-1,d-1,d-nx,d-nx,d-1,d);
  }
  const ground=new T.BufferGeometry();
  ground.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  ground.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  ground.setIndex(indices);ground.computeVertexNormals();
  const soilMat=k.gravel.clone();
  soilMat.name='proving-moraine';soilMat.vertexColors=true;
  soilMat.color.setRGB(.68,.94,1.24);
  // Grey tilted strata, snow gullies and grass share the same triangulation.
  // Weight the finest marks by projected size to avoid mountain shimmer.
  soilMat.customProgramCacheKey=()=>'proving-foothills';
  soilMat.onBeforeCompile=shader=>{
    shader.uniforms.uProvingStone={value:k.cliff.map};
    shader.vertexShader='varying vec3 foothillPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      foothillPos=position;
    `);
    shader.fragmentShader='uniform sampler2D uProvingStone; varying vec3 foothillPos;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=foothillPos;
      vec3 m=normalize(cross(dFdx(p),dFdy(p)));
      float wall=1.-abs(m.y);
      float stone=smoothstep(.21,.87,wall+.38*smoothstep(14.,45.,p.y));
      vec2 q=vec2(p.x*.79+p.z*.58,p.y+.13*p.z+.23*p.x);
      vec3 grit=texture2D(uProvingStone,q*.071).rgb;
      float fold=.58*grit.x+.32*texture2D(uProvingStone,q*.017).g;
      float crack=abs(sin(q.y*.53+1.8*sin(q.x*.26)+11.2*fold));
      float attenuation=1.-min(.95,fwidth(q.y)*.6);
      float ledge=1.-.26*attenuation*(1.-smoothstep(.03,.48,crack));
      vec3 rock=vec3(.25,.28,.30)*(.20+1.46*fold)*ledge;
      float snow=smoothstep(51.,65.,p.y+24.*fold-44.*wall);
      diffuseColor.rgb=mix(diffuseColor.rgb,rock,stone);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.87,.96)*(.78+.37*fold),snow*.87);
    `);
  };
  const field=new T.Mesh(ground,soilMat);
  field.name='proving-mountain-soil';field.receiveShadow=true;root.add(field);
  const top=new T.BufferGeometry();
  for(const [name,attribute] of Object.entries(ground.attributes))top.setAttribute(name,attribute);
  top.setIndex(south);
  // The cutaway opens the ravine between and under the southern stations.
  top.setAttribute('normal',new T.Float32BufferAttribute(ground.attributes.normal.array.slice(),3));
  top.computeVertexNormals();
  const lid=new T.Mesh(top,soilMat);
  lid.name='proving-south-soil';lid.receiveShadow=true;root.add(lid);

  // Root positions interpolate the exact triangle used for rendering.
  function elevation(x,z){
    const i=xs.findIndex(value=>value>x),j=zs.findIndex(value=>value>z);
    const d=j*nx+i,s=(x-xs[i-1])/(xs[i]-xs[i-1]),t=(z-zs[j-1])/(zs[j]-zs[j-1]);
    const h=k=>positions[3*k+1];
    return s+t<=1?h(d-nx-1)*(1-s-t)+h(d-nx)*s+h(d-1)*t:
      h(d)*(s+t-1)+h(d-nx)*(1-t)+h(d-1)*(1-s);
  }
  // Bake contact darkening into the soil vertices under the tree belts
  // and outcrops that lie outside the host's dynamic shadow volume.
  function shade(x,z,r,amount){
    const color=ground.attributes.color;
    const imin=xs.findIndex(v=>v>x-r),jmin=zs.findIndex(v=>v>z-r);
    for(let j=jmin;zs[j]<z+r;j++)for(let i=imin;xs[i]<x+r;i++){
      const k=j*nx+i,w=Math.max(0,1-((xs[i]-x)**2+(zs[j]-z)**2)/(r*r));
      const f=1-amount*w*w;
      color.setXYZ(k,color.getX(k)*f,color.getY(k)*f,color.getZ(k)*f);
    }
  }
  return {verge,elevation,lid,shade};
}

// Closer boughs have geometry from Switchback. For the outermost spruce belt,
// paint two different whole-tree silhouettes on one atlas using that same
// needle texture. The outer branches remain porous against the skyline.
function provingForest(T,root,k,earth,rng,stones,clock,storm,inventory,foliage){
  const {sin,cos,PI}=Math;
  const material=createSwitchbackNeedles(T);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  for(let j=0;j<2;j++){
    c.save();c.translate(256+j*512,1017);
    c.fillStyle='#584e43';
    c.beginPath();c.moveTo(-13,0);c.lineTo(0,-992);c.lineTo(12,0);c.fill();
    for(let i=0;i<21;i++){
      const t=i/21,length=(1-t)*174+12,h=-185-t*778;
      for(const sign of [-1,1]){
        const size=length*(.65+.56*rng());
        const base=h+17*sin(i*7.6+sign*5+j),slope=.5*rng()+.1;
        c.beginPath();c.strokeStyle='#3a402b';c.lineWidth=5;
        c.moveTo(0,base);c.lineTo(sign*size,base+size*slope);c.stroke();
        for(let twig=0;twig<13;twig++){
          const u=twig/13,w=(.16+.39*rng())*length*(1-u*.55);
          c.save();c.translate(sign*size*u,base+size*u*slope);
          c.rotate(sign*(1.24+rng()*.92)+.3*sin(i+twig));
          c.drawImage(material.map.image,-w*.42,-w,w*.84,w*1.21);
          c.restore();
        }
      }
      c.drawImage(material.map.image,-length*.34,h-length*.45,length*.68,length*1.12);
    }
    c.restore();
  }
  const atlas=new T.CanvasTexture(canvas);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const far=new T.MeshLambertMaterial({name:'proving-spruce-belt',map:atlas,
    vertexColors:true,alphaTest:.28,side:T.DoubleSide});
  const leaves=new T.MeshLambertMaterial({name:'proving-fir',map:material.map,vertexColors:true,
    side:T.DoubleSide,alphaTest:.25});
  for(const m of [far,leaves]){
    m.customProgramCacheKey=()=>m.name;
    m.onBeforeCompile=shader=>{
      shader.uniforms.treeTime=clock;
      shader.uniforms.amplitude={value:storm?.072:.032};
      shader.vertexShader='uniform float treeTime,amplitude;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 seed=(instanceMatrix*vec4(position,1.)).xyz;
        float wave=.32*sin(treeTime*4.1+seed.z*1.6)+sin(seed.x*.53+seed.z*.29-treeTime*1.63);
        transformed.xz+=vec2(1.,-.33)*amplitude*smoothstep(.3,7.,position.y)*wave;
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;
      `);
    };
  }
  const bark=k.wood.clone();bark.color.setHex(0x6a6259);bark.name='proving-fir-bark';
  const stands=[[],[],[]];
  for(let iz=0;iz<62;iz++)for(let ix=0;ix<66;ix++){
    const x=-95+ix*5+rng()*4.6,z=-95+iz*5+rng()*4.6,d=earth.verge(x,z);
    if(d<17||d>90||z>110&&z<165&&(x>-12&&x<152))continue;
    const y=earth.elevation(x,z);
    if(y>32||rng()>.91+.21*sin(.19*x+z*.11))continue;
    if(Math.max(Math.abs(earth.elevation(x+1,z)-earth.elevation(x-1,z)),
      Math.abs(earth.elevation(x,z+1)-earth.elevation(x,z-1)))>1.94)continue;
    const h=4+rng()*10+1.45*sin(z*.32+x*.18),yaw=rng()*6.28;
    if(stones.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+.42))continue;
    stands[d<29?0:d<57?1:2].push({x,y,z,h,yaw});
    earth.shade(x,z,2.8+.32*h,.58);
  }
  // Several small groups lie inside the fence line, away from rooflines,
  // transport lanes, the helipad and the rock apron.
  for(const [x,z,h] of [[7,10,13],[10,7,9],[5,18,10],[12,14,7],[9,21,6],
    [31,28,12],[32,23,7],[29,32,9],[5,82,11],[7,89,7],[5,96,14],[8,100,8],
    [130,85,11],[127,91,8],[134,93,14],[129,102,12],[134,105,8],[125,108,9],
    [106,8,11],[108,12,6],[131,7,10],[134,14,14],[132,20,8],
    [2.6,112,13],[6.8,109,9],[9.4,115,12],[3.8,117,8],[8.3,120,16],
    [4,126,11],[10.5,125,10],[4,131,15],[9,135,12],[3.1,141,12],
    [124,115,10],[129,113,14],[133,118,8],[124,119,12],[138,123,11],
    [129,125,14],[134,129,9],[125,128,7],[132,137,16],[125,139,13]]){
    stands[0].push({x,y:earth.elevation(x,z),z,h,yaw:rng()*6.28});
    earth.shade(x,z,2.8+.32*h,.58);
  }
  // The bank between the excavations and the trees behind the listening
  // strip sit on the removable apron. Append them to the existing instance
  // buffers so the cutaway can omit them together with the soil.
  const baseCounts=stands.map(group=>group.length),banks=[];
  for(const [x,z,h] of [[63,86,8],[67,83,6],[71,89,11],[63,96,12],[68,100,6],[65,107,9],
    [70,111,13],[24,118,8],[29,122,12],[33,119,5],[48,119,9],[53,124,12],[57,120,6],
    [62,137,11],[74,132,15],[84,136,11],[86,124,7],[97,129,9],[107,122,11],[111,128,7]]){
    const yaw=x*.16+z*.27;
    stands[z>125||x>76?1:0].push({x,y:earth.elevation(x,z),z,h,yaw});
    earth.shade(x,z,2.7+.31*h,.58);
  }
  const model=new T.Object3D(),color=new T.Color();
  for(let type=0;type<3;type++){
    const trees=stands[type],batch=createNocturneBatches(T),group=new T.Group();
    if(foliage){
      // Faceted, tapered spruce volumes share the original two silhouettes.
      // The existing clock, cutaway instance counts and seasonal shading stay
      // with the same batches. Project a half chart onto each side of a rib.
      const sides=type===2?5:7,radius=type===0?1.46:1.88;
      const point=(j,h,r)=>[r*cos(2*PI*j/sides),h,r*sin(2*PI*j/sides)];
      for(let j=0;j<sides;j++){
        const u=j%2*.5, a=2*PI*(j+.5)/sides;
        for(const [lo,hi,r,R] of [[0,.32,.49,1],[.32,1,1,.12]]){
          const x=u+.25;
          batch.polygon(far,[point(j,lo*7,r*radius),point(j+1,lo*7,r*radius),
            point(j+1,hi*7,R*radius),point(j,hi*7,R*radius)],
            [cos(a),.34,sin(a)],.92,[[x-.19*r,lo],[x+.19*r,lo],[x+.19*R,hi],[x-.19*R,hi]]);
        }
      }
    }
    if(type===0){
      const lathe=(m,x,y,z,points,n,phase)=>{
        const mesh=new T.Mesh(new T.LatheGeometry(points.map(([h,r])=>new T.Vector2(r,h)),n,phase),m);
        mesh.position.set(x,y,z);batch.model(mesh);mesh.geometry.dispose();
      };
      growSwitchbackFir({lathe,face:batch.polygon},bark,leaves,1,true);
      for(let i=0;i<24;i++){
        const a=i*2.399,level=1.16+i*.218,length=(1.57-.21*level)*(1+.21*cos(i*3.8));
        const p=(u,v,h)=>[length*(cos(a)*u-sin(a)*v),level+length*h,length*(sin(a)*u+cos(a)*v)];
        batch.polygon(leaves,[p(0,0,0),p(.5,-.34,-.37),p(1,0,-.61),p(.5,.34,-.34)],
          [cos(a)*.32,1,sin(a)*.32],.69+.052*level,[[.5,0],[0,.54],[.5,1],[1,.54]]);
      }
      // Insert a pair of porous inner sprays so the near profile does
      // not break up into a ladder when viewed side-on from the tower.
      if(!foliage)for(let j=0;j<2;j++){
        const u=j*.5,a=j*PI/2+.55;
        const p=(r,h)=>[r*cos(a),h,r*sin(a)];
        batch.polygon(far,[p(-1.58,.21),p(1.58,.21),p(1.58,7.06),p(-1.58,7.06)],[0,0,1],
          .92,[[u,0],[u+.5,0],[u+.5,1],[u,1]]);
      }
    }else if(!foliage){
      for(let j=0;j<(type===1?3:2);j++){
        const a=PI*j/(type===1?3:2),u=(j%2)*.5;
        const p=(r,h)=>[r*cos(a),h,r*sin(a)];
        batch.polygon(far,[p(-1.94,0),p(1.94,0),p(1.94,7),p(-1.94,7)],[0,0,1],
          1,[[u,0],[u+.5,0],[u+.5,1],[u,1]]);
      }
    }
    batch.build(group);
    for(const {geometry,material:mat} of group.children){
      if(mat!==bark){
        const {normal,position}=geometry.attributes,v=new T.Vector3();
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i);
          if(mat===leaves)v.y=.61+.075*v.y;
          else v.set(v.x*.28,1,v.z*.28);
          v.normalize();normal.setXYZ(i,v.x,v.y,v.z);
        }
      }
      const mesh=new T.InstancedMesh(geometry,mat,trees.length);
      trees.forEach(({x,y,z,h,yaw},i)=>{
        model.position.set(x,y-.14,z);
        model.rotation.set(0,yaw,0);
        const scale=h/7,breadth=scale*(1+.16*cos(3*yaw));
        model.scale.set(breadth,scale,breadth);model.updateMatrix();mesh.setMatrixAt(i,model.matrix);
        // Preserve the seed sequence of the surrounding forest and rock cut.
        if(type===0&&mat===far)mesh.setColorAt(i,color.setRGB(.68,.81,.72));
        else if(mat!==bark)mesh.setColorAt(i,i<baseCounts[type]?
          color.setRGB(.69+rng()*.37,.80+rng()*.27,.78+rng()*.50):
          color.setRGB(.73+.12*cos(yaw),.95+.09*sin(yaw),.85+.08*cos(3*yaw)));
      });
      if(trees.length>baseCounts[type])banks.push({mesh,count:baseCounts[type],total:trees.length});
      mesh.computeBoundingSphere();mesh.name=mat.name+'-'+type;
      mesh.castShadow=type===0&&mat!==far;mesh.receiveShadow=type===0;root.add(mesh);
    }
  }
  inventory['switchback-fir']=stands[0].length;
  inventory['ridge-fir']=stands[1].length+stands[2].length;
  return active=>{for(const {mesh,count,total} of banks)mesh.count=active?count:total;};
}

// Access road and maintenance yard north of the range. The chain link,
// repeating posts and markings are batched by finish across all three sides.
function provingPerimeter(T,k,draw,cub,root,clock,climate,inventory){
  const {polygon,beam}=draw,{sin,cos,PI}=Math;
  const tau=2*PI,asphalt=-.27,up=[0,1,0],night=1-climate.daylight;
  const white=new T.MeshStandardMaterial({name:'proving-road-paint',color:0xeee9cf,vertexColors:true,roughness:.83,side:T.DoubleSide});
  const orange=new T.MeshStandardMaterial({name:'proving-windsock-red',color:0xdd471c,roughness:.87,side:T.DoubleSide});
  const light=new T.MeshStandardMaterial({name:'proving-approach-light',color:0xf5f0d7,
    emissive:0xffe0ae,emissiveIntensity:.4+2.5*night});
  const iron=k.iron;
  function road(x,z,w,d){
    cub(k.asphalt,x,asphalt-.24,z,w,.24,d);
  }
  road(70,-6,160,8);
  for(let i=-6;i<146;i+=6)cub(k.yellow,i,asphalt,-6,3.3,.016,.13);
  for(const z of [-9.72,-2.28])cub(white,70,asphalt,z,160,.012,.12);
  for(const x of [-6,146]){
    road(x,81,8,166);
    for(let j=2;j<163;j+=6)cub(k.yellow,x,asphalt,j,.13,.016,3.2);
    for(const s of [-1,1])cub(white,x+s*3.72,asphalt,81,.11,.012,166);
    for(let i=0;i<7;i++){
      const z=4+16*i,dx=x<0?1:-1,at=x+dx*4.67;
      cub(iron,at,-.50,z,.13,6.9,.13);
      cub(k.concrete,at,-.47,z,.44,.76,.44);
      beam(iron,[at,6.22,z],[at-dx*1.48,6.67,z],.12);
      cub(iron,at-dx*1.84,6.57,z,1.03,.17,.44);
      cub(light,at-dx*1.84,6.53,z,.92,.07,.33);
    }
  }
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const c=tile.getContext('2d');c.lineWidth=9;c.strokeStyle='#68706b';
  c.beginPath();c.moveTo(0,0);c.lineTo(128,128);c.moveTo(128,0);c.lineTo(0,128);c.stroke();
  const fenceMap=new T.CanvasTexture(tile);fenceMap.wrapS=fenceMap.wrapT=T.RepeatWrapping;
  fenceMap.repeat.set(5,3.5);fenceMap.colorSpace=T.SRGBColorSpace;
  const wire=new T.MeshLambertMaterial({name:'proving-chain-link',side:T.DoubleSide,map:fenceMap,alphaTest:.23});
  function fence(x,z,X,Z){
    const len=Math.hypot(X-x,Z-z),n=Math.ceil(len/3.9),u=(X-x)/len,v=(Z-z)/len;
    const p=(a,h)=>[x+a*u,h,z+a*v];
    for(let i=0;i<=n;i++)cub(iron,x+u*len*i/n,-.46,z+v*len*i/n,.14,2.87,.14);
    polygon(wire,[p(0,-.31),p(len,-.31),p(len,1.98),p(0,1.98)],[v,0,-u]);
    for(const h of [-.32,1.98,2.32])beam(iron,p(0,h),p(len,h),h===2.32?.024:.077);
  }
  fence(1,126,1,1);fence(139,126,139,1);
  for(const [l,r] of [[1,21],[27,115],[122,139]])fence(l,1,r,1);
  for(const x of [21,115]){
    road(x+3,4,6,12);
    cub(iron,x,-.27,1,.32,1.61,.34);
    cub(white,x+3,1.06,1,5.83,.14,.093);
    for(let i=0;i<8;i++)cub(orange,x+.3+i*.73,1.057,1,.36,.146,.107);
  }
  function hangar(x,z,w,d,h,guard){
    const base=-.22;
    cub(k.concrete,x,-.45,z,w+.31,.23,d+.32);
    cub(k.concrete,x,base,z,w,h,d,.86);
    cub(k.darkStone,x,base,z,w+.16,.35,d+.16);
    cub(iron,x,base+h,z,w+.48,.21,d+.52);
    for(let u=-w/2+.22;u<w/2;u+=.5)cub(iron,x+u,h-.02,z,.071,.066,d+.43);
    for(const s of [-1,1]){
      cub(iron,x+s*w*.5,base+h*.6,z,.09,h*.39,d*.72);
      cub(k.glass,x+s*(w*.5+.044),base+h*.6+.12,z,.046,h*.39-.23,d*.72-.23);
      for(let i=-1;i<2;i++)cub(iron,x+s*(w*.5+.08),base+h*.6,z+i*d*.18,.061,h*.39,.086);
      cub(iron,x+s*(w*.5-.07),base,z+d*.5,.14,h,.14);
    }
    const edge=z+d/2;
    for(const s of [-1,1]){
      const W=w*.41,H=h*(guard?.38:.72),y=base+(guard?.51*h:0);
      cub(iron,x+s*w*.235,y,edge,W,H,.16);
      if(guard)cub(k.glass,x+s*w*.235,y+.11,edge+.087,W-.19,H-.21,.12);
      else{
        for(let i=0;i<13;i++)cub(white,x+s*w*.235,y+.09+i*H/13,edge+.077,W-.25,H/13-.03,.08,.53);
        cub(light,x+s*w*.235,base+H+.26,edge+.15,1.36,.16,.24);
        for(const dir of [-1,1])cub(k.yellow,x+s*w*.235+dir*.47*W,base,edge+.54,.135,.96,.135);
      }
    }
  }
  road(21.5,16,17.4,12);road(21.5,27.5,17.4,11);
  hangar(21.5,17,14.7,8,4.76,false);
  hangar(111.4,4.27,4.28,3.72,3.34,true);
  for(let j=0;j<4;j++){
    const x=15+j*2.85;
    cub(white,x,asphalt,29.3,.11,.012,4.8);
    cub(k.yellow,x+1.42,asphalt,26.8,2.90,.016,.19);
  }
  for(const [x,z] of [[17,31],[20,31],[23,31]]){
    cub(k.wood,x,asphalt,z,1.5,1.3,1.5);
    for(const dx of [-.61,.61])cub(iron,x+dx,asphalt,z,.077,1.32,1.53);
  }
  // Helipad markings and raised perimeter lights remain visible in dusk views.
  const cy=-.17;
  const edge=(t,r,h)=>[119+r*cos(t),cy+h,18+r*sin(t)];
  for(let i=0;i<80;i++){
    const a=tau*i/80,b=tau*(i+1)/80;
    polygon(k.asphalt,[edge(a,0,0),edge(a,9.5,0),edge(b,9.5,0)],up);
    polygon(k.concrete,[edge(a,9.5,-.3),edge(b,9.5,-.3),edge(b,9.5,0),edge(a,9.5,0)],[cos(a),0,sin(a)]);
    for(const [radius,m] of [[6,white],[8.97,k.yellow]]){
      polygon(m,[edge(a,radius,.013),edge(b,radius,.013),edge(b,radius-.34,.013),edge(a,radius-.34,.013)],up);
    }
    if(i%5===0){
      const [x,y,z]=edge(a,9.28,0);
      cub(iron,x,y,z,.29,.13,.29);cub(light,x,y+.13,z,.19,.08,.19);
    }
  }
  for(const d of [-2,2])cub(white,119+d,cy,18,1,.02,6.15);
  cub(white,119,cy,18,3,.02,1);
  cub(iron,130,-.5,28,.11,6.53,.11);cub(light,130,6.03,28,.15,.17,.15);
  const sock=new T.Group();
  sock.position.set(130,5.64,28);sock.name='proving-windsock';root.add(sock);
  const rings=createNocturneBatches(T);
  function lip(j,i){
    const a=i*tau/12,r=.294-j*.035;
    return [.39*j,r*cos(a)-.014*j*j,r*sin(a)];
  }
  for(let j=0;j<5;j++)for(let i=0;i<12;i++){
    const a=tau*(i+.5)/12;
    rings.polygon(j%2?white:orange,[lip(j,i),lip(j,i+1),lip(j+1,i+1),lip(j+1,i)],[0,cos(a),sin(a)]);
  }
  rings.build(sock);
  inventory['maintenance-depot']=1;inventory['gatehouse']=1;inventory.helipad=1;
  return ()=>{
    const t=clock.value;
    sock.rotation.y=.32+.13*sin(t*.9)+.073*cos(t*1.7);
    sock.rotation.z=(climate.weather==='rainstorm'?.18:-.04)+.06*sin(t*3.3);
  };
}

// Section planes match the removed walls. A continuous granite spine runs
// below both foundations, with split ledges cascading into the central gully.
function provingSection(T,root,earth,source,models,rng){
  const section=createNocturneBatches(T),slice=new T.Group();
  slice.name='proving-south-cut';slice.visible=false;root.add(slice);
  const stone=switchbackTalusMaterial(source);
  stone.color.setRGB(.49,.38,.26);stone.name='proving-section-granite';
  stone.side=T.DoubleSide;
  const {sin,cos,abs,min,max}=Math;
  function crag(x,y,z,w,h,d,angle){
    const {model,e}=models[Math.floor(rng()*models.length)];
    model.scale.set(w/e.w,h/e.h,d/e.d);
    model.rotation.set((rng()-.5)*.48,angle,(rng()-.5)*.39);
    model.position.set(x,y-.52*h,z);
    section.model(model,()=>stone);
  }
  const layers=[
    // Corners proceed clockwise around the exposed rock. Each offset is a
    // miter shared by the next face so the stepped ledges never open cracks.
    [14,160,1,-1],[14,112,1,1],[58,112,1,1],[58,78,1,1],
    [76,78,-1,1],[76,114,-1,1],[118,114,-1,1],[118,160,-1,-1]
  ];
  function edgeHeight(x,z,side){
    if(side===1)return -4.14;
    if(side===5)return -9.14;
    if(side===2||side===3||side===4)return -.16;
    return earth.elevation(x,z);
  }
  const bed=-21;
  section.box(stone,[14,bed-2,78],[118,bed,160],.48);
  const bands=[[0,0],[.53,.12],[1.72,.48],[2.07,.95],[3.84,.52],[4.32,1.64],
    [5.94,1.23],[6.48,2.61],[8.18,2.4],[8.75,2.99],[11.9,2.30],[12.36,3.22],
    [14.73,3.55],[15.24,4.04],[17.95,4.21],[19.04,4.9],[24,6.9],[32,8.85]];
  for(let side=0;side<layers.length;side++){
    const [x,z,dx,dz]=layers[side],[X,Z,dX,dZ]=layers[(side+1)%layers.length];
    const length=Math.hypot(X-x,Z-z),steps=length/2;
    const nx=(z-Z)/length,nz=(X-x)/length;
    const n=[nx,0,nz];
    let prev;
    for(let row=0;row<bands.length;row++){
      const [depth,shift]=bands[row],line=[];
      for(let j=0;j<=steps;j++){
        const u=j/steps,a=x+u*(X-x),b=z+u*(Z-z),top=edgeHeight(a,b,side);
        const seam=j===0||j===steps,rough=seam||row===0?0:1;
        const wave=.48*sin(.56*a+.53*b)+.24*cos(a*.14-b*.38);
        const fracture=rough*min(1,depth*.43)*(wave+(rng()-.5)*.74);
        const out=shift+fracture;
        const tx=j===0?dx:j===steps?dX:nx,tz=j===0?dz:j===steps?dZ:nz;
        line.push([a+tx*out,top-depth+fracture*.84,b+tz*out]);
        if(j&&prev){
          const tone=(.93-.55*min(1,depth/18))*(.83+.31*rng())*(row%2?.81:1.08);
          section.polygon(stone,[prev[j-1],line[j-1],line[j]],n,tone);
          section.polygon(stone,[prev[j-1],line[j],prev[j]],n,tone*(.86+rng()*.25));
        }
      }
      prev=line;
    }
    // Edge ends are flat against the slab even where the next face starts
    // higher. Overlapping granite piers enclose those four changes of datum.
    for(let j=0;j<steps;j++){
      const u=(j+rng())/steps,a=x+u*(X-x),b=z+u*(Z-z);
      const top=edgeHeight(a,b,side),d=1.25+rng()*7.7;
      const w=2.17+rng()*4.6,h=min(d*1.71,2.65+rng()*6.1);
      crag(a+nx*d*.22,top-d-.29,b+nz*d*.22,w,h,2.21+rng()*2.53,Math.atan2(-nz,nx)+1.57+rng()*.87);
    }
  }
  for(const [x,z,sign] of [[14,112,-1],[58,112,1],[76,114,-1],[118,114,1]]){
    const inner=x+sign*.11,outer=x+sign*1.33;
    section.box(stone,[min(inner,outer),-21,z-.1],[max(inner,outer),-.35,z+.1],.71);
    for(let j=0;j<8;j++){
      const a=1.49*j;
      crag(x+sign*(2.12+.65*cos(a)),-3.45-j*1.79,z+.8+1.2*sin(a),3+rng()*2.1,4.2+rng()*2.12,4.2,a);
    }
  }
  for(let i=0;i<51;i++){
    const x=59+rng()*15,z=80+rng()*37;
    const y=-10.6-.12*(z-80)-2.8*sin(x*.49+z*.37);
    crag(x,y,z,4.3+4.3*rng(),6.6+5*rng(),5.6+5*rng(),rng()*6.28);
  }
  for(let i=0;i<145;i++){
    const x=14+rng()*104,z=113+rng()*43;
    const y=-15.6-1.6*sin(x*.31+z*.22)-3.7*cos(z*.22);
    crag(x,y,z,5.5+7*rng(),7+5*rng(),6.2+8*rng(),rng()*6.28);
  }
  section.build(slice);
  // The cut side of each buttress must end outside the two retaining
  // walls even where an angular outcrop rotates across the foundation.
  for(const mesh of slice.children){
    const {position:p}=mesh.geometry.attributes;
    for(const [x0,x1,y,z] of [[14,58,-4.14,112],[76,118,-9.14,114]]){
      for(let i=0;i<p.count;i++){
        const x=p.getX(i);
        if(p.getY(i)<=y||x<=x0||x>=x1||p.getZ(i)>z+10)continue;
        if(p.getZ(i)<z+1.5&&Math.min(x-x0,x1-x)<5)
          p.setX(i,x<(x0+x1)/2?x0:x1);
        else p.setY(i,y);
      }
    }
    mesh.geometry.computeBoundingSphere();
  }
  return slice;
}

function provingLandscape(G,level,layout,art,climate){
  const T=G.THREE,k=art.k,inventory=art.inventory;
  const root=new T.Group();root.name='proving-forest-station';level.add(root);
  let seed=0xac05139;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const escape=layout.floors.find(f=>f.id==='escape');
  const earth=provingEarth(T,root,k,rng,escape),clock={value:0};
  const draw=createNocturneBatches(T),rocks=switchbackTalusMaterial(k.cliff);
  const cub=(mat,x,y,z,w,h,d,shade=1)=>draw.box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  // Continue the banks behind both cheeks of the external stair. The
  // rising steel panels own the inside edge of the 2.2 m passage.
  for(const s of [-1,1]){
    const x=s<0?escape.x0:escape.x1;
    cub(k.concrete,x+s*.12,-4,(escape.z0+escape.z1)/2,.20,3.75,escape.z1-escape.z0);
  }
  const stones=[],models=['granite-desert-boulder','basalt-block','split-sandstone-boulder'].map(id=>{
    const e=window.portProps.find(p=>p.id===id);
    return {model:window.buildPortInventoryProp(G,e,'industrial'),e};
  });
  for(let j=0;j<235;j++){
    const x=-45+230*rng(),z=-45+210*rng(),d=earth.verge(x,z);
    if(d<15||z>111&&x>-15&&x<155)continue;
    const {model,e}=models[j%models.length];
    const width=1.7+6.9*rng(),h=width*(.62+.31*rng()),depth=width*(.59+.20*rng());
    model.scale.set(width/e.w,h/e.h,depth/e.d);
    model.rotation.y=rng()*6.28;
    model.position.set(x,earth.elevation(x,z)-.39*h,z);
    draw.model(model,()=>rocks);
    earth.shade(x,z,.93*width,.64);
    stones.push({x,z,r:.5*Math.hypot(width,depth)});
    inventory[e.id]=(inventory[e.id]||0)+1;
  }
  const storm=climate.weather==='rainstorm';
  // Keep the crags wholly on the upper bank. Radial bounds include rotated
  // corners, with the base buried into the same triangles as the tree roots.
  const bank=createNocturneBatches(T);
  for(const [i,[x,z,w,h]] of [[67,90,4.6,3.06],[64,90,2.1,1.5],[69,95,2.9,1.66],
    [63,102,3.7,2.28],[68,107,1.7,1.36],[64,113,4.23,3.45],
    [21,119,2.82,2.31],[32,124,3.14,2.55],[42,118,4.55,3.72],[45,119,2.4,1.38]].entries()){
    const {model,e}=models[i%3];
    model.scale.set(w/e.w,h/e.h,w*.67/e.d);
    model.rotation.y=i*2.4;
    model.position.set(x,earth.elevation(x,z)-h*.35,z);
    bank.model(model,()=>rocks);
    earth.shade(x,z,w*.93,.65);
    inventory[e.id]++;
    stones.push({x,z,r:.61*w});
  }
  bank.build(earth.lid);
  const cutForest=provingForest(T,root,k,earth,rng,stones,clock,storm,inventory,G.visual?.foliage);
  const updateWind=provingPerimeter(T,k,draw,cub,root,clock,climate,inventory);
  updateWind();
  const slice=provingSection(T,root,earth,k.cliff,models,rng);
  const beaconSites=[];
  const red=new T.MeshStandardMaterial({name:'proving-beacon',color:0xa72612,roughness:.61,
    emissive:0xff400e,emissiveIntensity:.22*(1-climate.daylight)});
  const floorStone=new T.IcosahedronGeometry(1,0);
  const rock=new T.Mesh(floorStone,rocks);
  for(const [x,y,z,kind] of layout.flares){
    const fire=kind==='fire',id=(fire?'hearth-':'flare-')+beaconSites.length;
    if(fire){
      const {sin,cos}=Math;
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5;
        rock.position.set(x+.41*cos(a),y+.076,z+.41*sin(a));
        rock.rotation.set(.24*rng(),a,.12*rng());
        rock.scale.set(.14+.05*rng(),.12+.044*rng(),.13+.067*rng());
        draw.model(rock);
      }
      for(let i=0;i<6;i++){
        const a=i*2.4;
        draw.beam(k.wood,[x+.32*cos(a),y+.07,z+.32*sin(a)],
          [x-.08*cos(a),y+.26,z-.08*sin(a)],.094);
      }
    }else{
      cub(k.iron,x,y,z,.148,.042,.148);
      cub(red,x,y+.042,z,.064,.21,.064);
      cub(k.yellow,x,y+.193,z,.069,.025,.069);
      cub(k.iron,x,y+.246,z,.076,.02,.076);
    }
    beaconSites.push({id,x,y:y+(fire?.16:.264),z,fire});
    inventory[kind]=(inventory[kind]||0)+1;
  }
  floorStone.dispose();
  const service=new T.Group();service.name='proving-perimeter';draw.build(service);root.add(service);
  const stats={draws:0,triangles:0,trees:inventory['switchback-fir']+inventory['ridge-fir'],boulders:stones.length};
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    stats.draws++;
    stats.triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)*(mesh.count||1)/3;
  });
  art.triangles+=stats.triangles;
  art.staticDraws+=stats.draws;
  const strip=layout.floors.find(f=>f.zone==='canyon'&&f.surface.includes('water'));
  const trough=strip?[(strip.x0+strip.x1)/2,strip.ya+.18,(strip.z0+strip.z1)/2]:[43,-3.82,108];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {stats,beaconSites,trough,
    cutaway(active){earth.lid.visible=!active;cutForest(active);slice.visible=!!active;},
    update(dt){if(!reduced&&Number.isFinite(dt))clock.value+=dt;updateWind();}
  };
}

export { provingLandscape };
