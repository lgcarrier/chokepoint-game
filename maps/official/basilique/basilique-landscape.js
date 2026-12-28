import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { basiliqueSnowBanks } from '../../shared/basilique-winter.js';

// The cut stone terraces are the playable boundary. Everything beyond them
// shares one mountainside, from the maple woods to the boulevard pavement.
function basiliqueBackdrop(G) {
  const root=new G.THREE.Group();
  root.name='basilique-horizon';G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}

// Clip three sprays and four fallen leaves from the same maple drawing.
// The outer shoots are porous, with a darker mass of foliage in the centre.
function basiliqueMaples(T,random,clock,climate) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=1024;
  const ctx=tile.getContext('2d'),tau=2*Math.PI;
  const leaf=new Path2D('M0 4 L-8 6 -7 3 -13 -2 -10 -2 -11 -6 -7 -5 -6 -7 -4 -2 -5 -11 -2 -9 0 -14 2 -9 5 -11 4 -2 7 -7 7 -5 12 -6 10 -2 13 -2 7 3 8 6 0 4Z');
  function print(x,y,r,v,angle,color){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r*(.49+random()*.56),r);
    ctx.fillStyle=color||'rgb('+v+','+(v*(.78+random()*.28))+','+(v*.86)+')';
    if(climate.winter){
      // Use the autumn seed sequence so the woods and skyline stay put.
      // Fine twigs, with uneven ridges of snow on their upper sides.
      ctx.strokeStyle='#444654';ctx.lineWidth=1.34;
      ctx.beginPath();ctx.moveTo(-11,6);ctx.lineTo(10,-6);ctx.moveTo(-2,1);ctx.lineTo(-1,-10);ctx.stroke();
      if(v>117){
        ctx.fillStyle='hsl(211,21%,'+Math.min(98,23+v*.32)+'%)';
        ctx.beginPath();ctx.ellipse(0,-3,10,4.5,-.49,0,tau);ctx.fill();
      }
      ctx.restore();return;
    }
    ctx.fill(leaf);
    ctx.strokeStyle='rgba(255,219,159,.4)';ctx.lineWidth=.62;
    ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(0,9);ctx.stroke();
    ctx.restore();
  }
  for(const [j,clusters] of [23,74,13].entries()){
    ctx.save();ctx.translate(j===1?768:256,j===2?768:256);
    // Small, separate tufts form the outline of the more distant crowns.
    for(let i=0;i<clusters;i++){
      const a=i*2.39996,r=Math.sqrt(random())*(j===1?192:160);
      const x=Math.cos(a)*r,y=Math.sin(a)*r,span=(j===1?29:54)*(1+random()*.38);
      const light=90+random()*96-.15*y;
      ctx.strokeStyle='#604c3f';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,64);ctx.quadraticCurveTo(x*.56,y+35,x,y);ctx.stroke();
      for(let b=0;b<55;b++){
        const t=tau*random(),s=span*Math.sqrt(random());
        print(x+Math.cos(t)*s,y+Math.sin(t)*s,span*(.006+.013*random()),light+random()*67,t);
      }
    }
    ctx.restore();
  }
  for(const [i,tint] of ['#bc4b1e','#dca638','#a33017','#d98427'].entries())
    print(640+256*(i%2),640+256*Math.floor(i/2),8.4,0,(random()-.5)*.7,tint);
  const map=new T.CanvasTexture(tile);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.name=climate.winter?'basilique-frosted-twigs':'basilique-maple-sprays';
  const litter=new T.MeshStandardMaterial({name:'basilique-leaf-litter',map,vertexColors:true,
    side:T.DoubleSide,alphaTest:.43,roughness:.88});
  const spray=new T.MeshLambertMaterial({name:'basilique-maple-canopy',map,vertexColors:true,
    side:T.DoubleSide,alphaTest:.31});
  spray.customProgramCacheKey=()=>'basilique-maple-wind';
  spray.onBeforeCompile=shader=>{
    shader.uniforms.mountainClock=clock;
    shader.uniforms.mountainWind={value:climate.weather==='snowstorm'?.012:climate.weather==='rainstorm'?.009:.0035};
    shader.vertexShader='uniform float mountainClock,mountainWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      float gust=sin(p.z*.65+p.x*.29-mountainClock*2.7)+.38*sin(p.y*1.21-p.x*.32+5.8*mountainClock);
      transformed.xz+=vec2(1.,-.34)*gust*mountainWind*smoothstep(.1,.9,position.y);
    `);
    // Use the branch direction on both sides of the thin leaves.
    shader.uniforms.mountainScatter={value:.019+.24*climate.daylight*(climate.weather==='rainstorm'?.58:1)};
    shader.fragmentShader='uniform float mountainScatter;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*mountainScatter;
      #include <opaque_fragment>
    `);
  };
  return {litter,spray};
}

function basiliqueLandscape(G,layout,root,{T,k,draw,cub,lathe,prop,note,treads}) {
  const {cos,sin,PI}=Math,tau=2*PI,climate=window.CZBasiliqueClimate,clock={value:0};
  let seed=2756,draws=0,triangles=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+random()*(b-a);
  const clamp=v=>Math.min(1,Math.max(0,v));
  const {spray,litter}=basiliqueMaples(T,random,clock,climate);
  function attach(mesh,name,cast){
    mesh.name='basilique-'+name;mesh.castShadow=cast;mesh.receiveShadow=true;
    mesh.computeBoundingSphere?.();root.add(mesh);
    draws++;triangles+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3*(mesh.count||1);
  }
  // Grade each corner against the lowest overlapping floor, including the
  // lower crypt. Sampling the same triangle diagonal keeps the roots planted.
  const startX=-162,startZ=-92,endZ=112,step=2,nx=179,nz=(endZ-startZ)/step;
  const terrain=new T.PlaneGeometry(nx*step,nz*step,nx,nz);
  const {position,uv}=terrain.attributes,tones=[];
  function margin(x,z){
    let dist=Infinity;
    for(const f of layout.floors){
      const u=Math.max(0,f.x0-x,x-f.x1),v=Math.max(0,f.z0-z,z-f.z1);
      dist=Math.min(dist,u*u+v*v);
    }
    return Math.sqrt(dist);
  }
  function grade(x,z){
    const swell=.86*sin(x*.088+z*.05)+.64*cos(z*.18-x*.087)+.27*sin(x*.39)*cos(z*.41);
    const high=clamp((47-z)/94),slope=clamp((109-z)/102);
    let h=-6.05+clamp((109-z)/32)*(swell*2-1.3)+10*slope+23*high+
      clamp((Math.abs(x-50)-45)/48)*(12+7*swell)*slope;
    for(const f of layout.floors){
      const dx=Math.max(0,f.x0-x,x-f.x1),dz=Math.max(0,f.z0-z,z-f.z1);
      if(dx>31||dz>31)continue;
      const bed=layout.grade(f,Math.max(f.x0,Math.min(x,f.x1)),Math.max(f.z0,Math.min(z,f.z1)));
      h=Math.min(h,bed-.92+Math.max(0,Math.max(dx,dz)-step)*.68);
    }
    return h;
  }
  for(let i=0;i<position.count;i++){
    const x=startX+(i%(nx+1))*step,z=startZ+Math.floor(i/(nx+1))*step;
    const value=.7+.14*sin(x*.37+z*.27)+.16*cos(z*.43)+range(-.10,.11);
    const verge=clamp((z-87)/15);
    position.setXYZ(i,x,grade(x,z),z);uv.setXY(i,x,z);
    const ochre=clamp(.42+.24*sin(x*.24+z*.16)+.33*cos(x*.39-z*.48));
    tones.push(value*(.49+.14*verge+.31*ochre),value*(.54+.20*verge-.07*ochre),value*.27);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  terrain.computeVertexNormals();
  attach(new T.Mesh(terrain,k.gravel),'mount-royal',false);
  function soil(x,z){
    const u=(x-startX)/step,v=(z-startZ)/step,i=Math.floor(u),j=Math.floor(v);
    const base=i+j*(nx+1),s=u-i,t=v-j;
    const a=position.getY(base),b=position.getY(base+1),c=position.getY(base+nx+1),d=position.getY(base+nx+2);
    return s+t<1?a*(1-s-t)+b*s+c*t:d*(s+t-1)+c*(1-s)+b*(1-t);
  }

  // Switchback's three rock profiles form the outcrops beyond the eastern
  // tunnel. Use their transformed footprints when excluding nearby trees.
  const stones=[],granite=k.cliff.clone(),forms=['granite-desert-boulder','split-sandstone-boulder','basalt-block'];
  granite.color.setRGB(.64,.66,.69);granite.name='basilique-hornfels';
  // Switchback's quarry finish projects grain in metres onto each slope.
  // Reuse that convention on the merged inventory stones along the crypt.
  granite.customProgramCacheKey=()=>'basilique-hornfels';
  granite.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hornfelsP,hornfelsN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      hornfelsP=position;
      hornfelsN=normal;
    `);
    shader.fragmentShader='varying vec3 hornfelsP,hornfelsN;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 p=hornfelsP*.29;
      vec3 w=pow(abs(hornfelsN),vec3(4.));w/=max(dot(w,vec3(1.)),.001);
      vec3 stone=texture2D(map,p.yz).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;
      float value=dot(stone,vec3(.25,.54,.21));
      float strata=abs(sin(9.6*p.y+1.75*p.x+2.8*p.z+.49*sin(2.6*p.x)+stone.r*2.3));
      float moss=smoothstep(.61,.9,sin(2.5*p.x)*cos(p.z*1.61))*smoothstep(.33,.84,hornfelsN.y);
      diffuseColor.rgb*=mix(stone,vec3(value),.76)*mix(.54,.97,smoothstep(.024,.18,strata));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.14,.069),.61*moss);
    `);
  };
  const models=forms.map(id=>{
    const entry=window.portProps.find(e=>e.id===id),model=window.buildPortInventoryProp(G,entry,'industrial');
    return {model,entry};
  });
  for(let j=0;j<260;j++){
    const east=j<121,bank=j>=224;
    const x=bank?range(86.4,94):east?range(80,110):range(-8,101),z=bank?range(42,69):range(9,84);
    const r=bank?range(2.4,4.1):range(.88,east?4.65:2.4),h=r*(bank?range(1.2,2.3):range(.8,1.61));
    if(margin(x,z)<r+.65)continue;
    const {model,entry}=models[j%3];
    model.rotation.y=random()*tau;
    model.scale.set(1.45*r/entry.w,h/entry.h,1.28*r/entry.d);
    model.position.set(x,soil(x,z)-h*.39,z);
    draw.model(model,()=>granite);note(entry.id);
    stones.push({x,z,r});
  }

  const palette=climate.winter?
    [0xe4e8ee,0xf8faff,0xdce6ed,0xffffff,0xadbccc,0xe5eef8,0xa9b5bd,0x8e9da3,0xc7d1d6,0xbfcbdc]:
    [0xc93418,0xf09227,0xe8a42d,0xf2c543,0xc94622,0xe7711e,0xc37a27,0x8c982d,0x777938,0x546438];
  const trees=[],matrix=new T.Object3D(),tempColor=new T.Color();
  function addTree(x,z,h,distant=false,shrub=false){
    const dist=margin(x,z),r=h*(distant?.38:.43);
    if(dist<r+.6||z+r>111.25||stones.some(s=>(s.x-x)**2+(s.z-z)**2<(s.r+.7)**2))return;
    if(!distant&&trees.some(t=>(t.x-x)**2+(t.z-z)**2<((t.r+r)*.64)**2))return;
    const color=palette[Math.floor(shrub?range(5,10):range(0,10))];
    trees.push({x,y:soil(x,z),z,h,r,color,type:shrub?3:distant?2:Math.floor(random()*2),yaw:tau*random()});
    note(shrub?'sumac':distant?'woodland-maple':'sugar-maple');
  }
  for(let i=0;i<1260;i++){
    const x=range(-14,114),z=range(-14,109),d=margin(x,z);
    if(d<3.6||d>19)continue;
    addTree(x,z,Math.min(range(8.2,14),2*(d-.5)));
  }
  for(let z=-85;z<104;z+=5.3)for(let x=-152;x<188;x+=5.3){
    const u=x+range(-2.2,2.2),v=z+range(-2.2,2.2);
    if(margin(u,v)>15)addTree(u,v,range(9,16),true);
  }
  for(let i=0;i<1250;i++){
    const x=range(-9,109),z=range(0,110),d=margin(x,z);
    if(d>.84&&d<9)addTree(x,z,Math.min(range(.72,2.6),d-.2),false,true);
  }
  for(const sign of [-1,1]){
    for(const x of [10,20,35,55,72]){
      const h=range(5.25,7);
      trees.push({x:50+sign*x,y:-6,z:129.4,h,r:h*.42,color:palette[Math.floor(random()*8)],type:1,yaw:tau*random()});
      note('street-maple');
    }
    for(let z=136;z<184;z+=9.2){
      trees.push({x:50+sign*5.15,y:-6,z,h:6.2,r:2.8,color:palette[Math.floor(random()*9)],type:0,yaw:tau*random()});
      note('street-maple');
    }
  }
  // Draw a small set of branching patterns once. Each instance carries its
  // own foliage pigment, rotation and scale. The trunks keep the oak grain.
  const bark=k.wood.clone();bark.color.setHex(0x67594b);bark.name='basilique-maple-bark';
  function treeTemplate(type){
    const batch=createNocturneBatches(T),group=new T.Group();
    function limb(a,b,r,R,n=5){
      const up=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
      const u=new T.Vector3(1,0,0).cross(up).normalize(),v=up.clone().cross(u);
      const edge=(pt,rad,t)=>new T.Vector3(...pt).addScaledVector(u,cos(t)*rad).addScaledVector(v,sin(t)*rad).toArray();
      for(let j=0;j<n;j++){
        const t=j*tau/n,q=(j+1)*tau/n;
        batch.polygon(bark,[edge(a,r,t),edge(a,r,q),edge(b,R,q),edge(b,R,t)],edge([0,0,0],1,t),
          range(.6,.94),[[j*.28,a[1]*10],[(j+1)*.28,a[1]*10],[(j+1)*.28,b[1]*10],[j*.28,b[1]*10]]);
      }
    }
    function tuft([x,y,z],a,tilt,w,h,index,tone){
      const p=(u,v)=>[x+u*w*cos(a)-v*h*sin(a)*sin(tilt),y+v*h*cos(tilt),z+u*w*sin(a)+v*h*cos(a)*sin(tilt)];
      const l=index===1?.503:.003,r=l+.494,b=index===2?.003:.503,t=b+.494;
      batch.polygon(spray,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[0,1,0],tone,[[l,b],[r,b],[r,t],[l,t]]);
    }
    if(type<2){
      const stem=t=>[.013*sin(t*7),t,.015*sin(t*5)];
      limb(stem(-.06),stem(.08),.034,.019,9);
      limb(stem(.08),stem(.37),.019,.015,8);
      limb(stem(.37),stem(.79),.015,.006,7);
      for(let i=0;i<13;i++){
        const t=i/13,a=i*2.39996+type,b=.31+t*.47,d=(.18-.085*t*t)*range(.73,1.05);
        const joint=[d*cos(a),b+.067,d*sin(a)];
        limb(stem(b),joint,.009,.004);
        for(let j=-1;j<=1;j++){
          const s=a+j*.51,l=range(.062,.102)*(1-t*t);
          const tip=[joint[0]+l*cos(s),b+range(.1,.19),joint[2]+l*sin(s)];
          limb(joint,tip,.004,.0015,3);
          const r=range(.114,.147),tone=.34+tip[1]*.79;
          tuft(tip,s,range(-.55,.56),r,r,0,tone);
          tuft(tip,s+1.3,range(.45,1.17),r,r,0,tone*.89);
          tuft(tip,s-1.3,-.83,r*.7,r*.75,0,tone*.94);
        }
      }
    }else if(type===2){
      limb([0,-.1,0],[0,.76,0],.019,.006,4);
      // Small overlapping sprays wrap the stem, with no flat cross-plane
      // spanning the entire tree when viewed along the hillside.
      for(let i=0;i<10;i++){
        const a=i*2.4,t=i/10,r=.153*(1-t*t);
        tuft([r*cos(a),.47+.36*t,r*sin(a)],a+1.42,range(-.7,.87),range(.195,.253),.229,1,.68+.35*t);
      }
      tuft([.05,.81,.025],.74,.88,.15,.21,1,.98);
      tuft([-.012,.84,-.04],-.41,-.6,.17,.175,1,.99);
    }else{
      for(let i=0;i<4;i++)tuft([0,.32,0],i*PI/4,range(-.24,.38),.58,.5,2,.84);
      tuft([0,.41,0],1.2,1.34,.55,.48,2,.91);
    }
    batch.build(group);
    return group;
  }
  for(let type=0;type<4;type++){
    const items=trees.filter(t=>t.type===type);
    if(!items.length)continue;
    for(const {geometry,material} of treeTemplate(type).children){
      const leaves=material===spray;
      if(leaves){
        const {normal,position:p}=geometry.attributes;
        const dir=new T.Vector3();
        for(let j=0;j<p.count;j++){
          dir.set(p.getX(j),p.getY(j)-(type===3?.16:.415),p.getZ(j)).normalize();
          normal.setXYZ(j,dir.x,dir.y,dir.z);
        }
      }
      const mesh=new T.InstancedMesh(geometry,material,items.length);
      items.forEach(({x,y,z,yaw,h,color},i)=>{
        const breadth=type===2?h*(1.21+.13*cos(yaw*3)):h;
        matrix.position.set(x,y,z);matrix.rotation.y=yaw;matrix.scale.set(breadth,h,breadth);
        matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);
        if(leaves)mesh.setColorAt(i,tempColor.setHex(color).multiplyScalar(range(.87,1.43)));
      });
      attach(mesh,(leaves?'crowns-':'bark-')+type,type!==2);
    }
  }

  // Pockets of litter sit along exposed edges, never on the deck below
  // a second floor and never across the threshold into a roofed room.
  for(const f of layout.floors){
    if(f.ya!==f.yb||!['stone','wood','concrete'].includes(f.surface))continue;
    const count=Math.floor((f.x1-f.x0+f.z1-f.z0)*.67);
    for(let i=0;i<count;i++){
      const side=i%2===0;
      const cx=side?range(f.x0,f.x1):(i%4===1?f.x0+.65:f.x1-.65);
      const cz=side?(i%4===0?f.z0+.65:f.z1-.65):range(f.z0,f.z1);
      for(let j=0;j<7;j++){
        const x=cx+range(-1.25,1.25),z=cz+range(-1.25,1.25);
        if(x<f.x0+.16||x>f.x1-.16||z<f.z0+.16||z>f.z1-.16||layout.at(x,z)!==f)continue;
        if(layout.shelters.some(s=>x>s.min[0]&&x<s.max[0]&&z>s.min[2]&&z<s.max[2]&&s.max[1]>f.ya))continue;
        const r=range(.054,.125),a=tau*random(),t=range(.004,.013);
        const edge=(u,v)=>[x+r*(cos(a)*u-sin(a)*v),f.ya+t+u*.0025,z+r*(sin(a)*u+cos(a)*v)];
        const u=j%2?.753:.503,v=j%4<2?.003:.253;
        const shade=range(.52,.86);
        if(!climate.winter)draw.polygon(litter,[edge(-1,-1),edge(1,-1),edge(1,1),edge(-1,1)],[0,1,0],shade,
          [[u,v],[u+.244,v],[u+.244,v+.244],[u,v+.244]]);
      }
    }
  }
  basiliqueBoulevard(T,k,draw,cub,lathe,prop,note,random,climate);
  // Windrows collect at the edges. Use the visible tread, not the
  // controller incline. Leave each leading edge and board end clear.
  if(climate.winter)basiliqueSnowBanks(T,draw,treads);
  else for(const {f,y,z,step} of treads)for(const s of [-1,1]){
    if(random()<.43)continue;
    const edge=s<0?f.x0:f.x1;
    const count=Math.floor(2+random()*5);
    for(let j=0;j<count;j++){
      const r=range(.043,.086),a=tau*random();
      const x=edge-s*(.41+1.45*random()**3),t=z+step*.46+range(-.02,.02);
      const u0=j%2?.753:.503,v0=j%4<2?.003:.253;
      const point=(u,v)=>[x+r*(cos(a)*u-sin(a)*v),y+.006+.001*j+.002*u,t+r*(sin(a)*u+cos(a)*v)];
      draw.polygon(litter,[point(-1,-1),point(1,-1),point(1,1),point(-1,1)],[0,1,0],range(.69,1.04),
        [[u0,v0],[u0+.244,v0],[u0+.244,v0+.244],[u0,v0+.244]]);
    }
  }
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {draws,triangles,update(dt){if(!reduced&&Number.isFinite(dt))clock.value+=dt;}};
}

// The boulevard continues south through a marked intersection between
// two rows of Montréal walk-ups. All measurements stay in world metres.
function basiliqueBoulevard(T,k,draw,cub,lathe,prop,note,random,climate){
  const {beam,polygon}=draw,road=-6.15,sidewalk=-6;
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const c=tile.getContext('2d');
  c.fillStyle='#958474';c.fillRect(0,0,512,512);
  for(let j=0;j<32;j++)for(let i=-1;i<13;i++){
    const x=(i+j%2*.5)*512/12;
    c.fillStyle='hsl('+(8+random()*13)+',40%,'+(29+random()*15)+'%)';c.fillRect(x,j*16,41,14.8);
  }
  const map=new T.CanvasTexture(tile);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.setScalar(1/3.12);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  const brick=new T.MeshStandardMaterial({name:'basilique-red-brick',map,vertexColors:true,roughness:.86,
    normalMap:k.plaster.normalMap});
  cub(k.asphalt,50,-9,168,292,9+road,112,.81);
  cub(k.flagstone,50,-7.2,113.5,292,1.2,3);
  for(const sign of [-1,1]){
    cub(k.flagstone,50+sign*75.25,-7.2,175.5,141.5,1.2,97);
    for(let i=0;i<24;i++)cub(k.marble,50+sign*(9+i*5.8),road,120.97+sign*2.9,2.94,.018,.11);
    for(const z of [121.12,120.88])cub(k.ochre,50+sign*75,road,z,138,.017,.12);
    cub(k.marble,50+sign*8.83,road,121,.24,.02,11.7);
    for(let i=0;i<12;i++)cub(k.marble,50+sign*6,road,115.5+i,2.65,.016,.43);
    cub(k.ochre,50+sign*.15,road,176,.11,.016,95);
    const edge=50+sign*5;
    prop('pedestrian-crossing-signal',[edge,sidewalk,114.55],[.45,2.75,.35]);
    prop('fire-hydrant',[edge+sign*12,sidewalk,114.5],[.53,.85,.34]);
    for(let i=0;i<5;i++){
      const x=50+sign*(11+18*i),z=i%2?127.7:114.5,s=i%2?-1:1;
      lathe(k.iron,x,sidewalk,z,[[.18,0],[.18,.23],[.106,.35],[.073,5.85],[.056,6.0]],8);
      const p=t=>[x,sidewalk+5.9+.44*Math.sin(2.1*t),z+s*t*1.98];
      for(let j=1;j<=5;j++)beam(k.iron,p((j-1)/5),p(j/5),.072);
      cub(k.iron,x,p(1)[1]-.12,p(1)[2],.46,.135,.88);
      cub(k.lantern,x,p(1)[1]-.18,p(1)[2],.36,.081,.73);
    }
  }
  for(let i=0;i<8;i++)cub(k.marble,46.5+i,road,129,.46,.018,2.8);
  // Parked saloons use Nightshift's bonnet, roof and trunk sections.
  for(const [x,z,body] of [[17,116.3,k.iron],[31,125.74,k.shutter],[65.5,116.35,k.shadow],
    [73,125.77,k.wine],[7,125.7,k.iron],[94,116.32,k.iron]]){
    const sections=[[-2.22,.72,.84],[-1.95,.89,.89],[-.99,.91,.89],[-.51,1.38,.72],
      [.61,1.41,.72],[1.31,.91,.88],[2.13,.78,.84],[2.24,.64,.82]];
    const p=([s,h,w],sign)=>[x+s,road+h,z+sign*w];
    cub(body,x,road+.23,z,4.42,.48,1.71);
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      polygon(i===3||i===5?k.glass:body,[p(a,-1),p(a,1),p(b,1),p(b,-1)],[0,1,0]);
      for(const s of [-1,1]){
        polygon(i>=3&&i<=5?k.glass:body,[p(a,s),p(b,s),[x+b[0],road+.6,z+s*.85],
          [x+a[0],road+.6,z+s*.85]],[0,0,s]);
        if(i===3||i===5)beam(body,p(a,s),p(b,s),.064);
      }
    }
    for(const s of [-1,1]){
      cub(k.marble,x+2.21,road+.48,z+s*.54,.074,.17,.44);
      cub(k.wine,x-2.21,road+.52,z+s*.54,.06,.16,.39);
      for(const a of [-1.43,1.36])for(const [mat,r,d] of [[k.shadow,.33,.78],[k.iron,.18,.805]]){
        const wheel=new T.Mesh(new T.CylinderGeometry(r,r,.21,12),mat);
        wheel.position.set(x+a,road+.33,z+s*d);wheel.rotation.x=Math.PI/2;
        draw.model(wheel);wheel.geometry.dispose();
      }
    }
    note('parked-saloon');
  }
  const windows=k.windowLit.clone();
  windows.name='basilique-apartments';windows.emissiveIntensity=.2+(1-climate.daylight)*1.32;
  const sash=k.shadow;
  function house(x,z,width,floors,i,side){
    const y=sidewalk,depth=12,h=3.18*floors+.57,top=y+h;
    const material=i%4===1?k.limestone:brick;
    const block=(mat,Z,w,H,d,D,value=1)=>cub(mat,x+Z,y+H,z-d,w,D,.14,value);
    cub(material,x,y,z+depth/2,width,h,depth,.72+random()*.42);
    cub(k.darkStone,x,y,z+depth/2,width+.11,.35,depth+.13);
    cub(k.darkStone,x,top,z+depth/2,width+.09,.13,depth+.06);
    cub(k.limestone,x,top+.08,z+.025,width+.14,.43,.31);
    cub(sash,x,top-.16,z-.08,width+.12,.21,.38);
    for(const sign of [-1,1])cub(k.limestone,x+sign*(width/2-.15),top+.08,z+depth/2,.28,.35,depth);
    cub(brick,x+side*2.53,top,z+4,.97,1.85,.85);
    cub(k.limestone,x+side*2.53,top+1.83,z+4,1.08,.12,.98);
    cub(k.iron,x,top,z+9,2.12,.73,1.9);
    for(let floor=0;floor<floors;floor++)for(let j=0;j<3;j++){
      const door=floor===0&&j===1,X=(j-1)*width/3.16,Y=floor*3.18+(door?.45:.83),H=door?2.33:1.85;
      const mat=random()<.07+(1-climate.daylight)*.39?windows:k.glass;
      block(sash,X,1.45,Y,.04,H);
      block(door?k.shutter:mat,X,1.24,Y+.084,.06,H-.16,.83);
      block(k.limestone,X,1.65,Y+H,.10,.165,.83);
      block(k.limestone,X,1.57,Y-.12,.13,.13,.74);
      block(sash,X,1.31,Y+1.15,.107,.086);
      block(sash,X,.054,Y+.05,.097,H-.09);
      if(door){
        block(k.glass,X,.93,Y+1.18,.089,.98);
        for(let s=0;s<3;s++)cub(k.darkStone,x,y+s*.15,z-.75+.23*s,1.83,.15,1.52-.46*s);
      }
      if(i%3!==1&&j===1&&floor>0){
        cub(k.darkStone,x,y+Y-.25,z-.8,3.96,.17,1.59);
        for(let post=-6;post<=6;post++)block(k.iron,post*.31,.036,Y-.08,1.54,.93);
        cub(k.iron,x,y+Y+.82,z-1.54,3.94,.06,.08);
        for(const sign of [-1,1])cub(k.iron,x+sign*1.88,y+Y+.82,z-.77,.063,.06,1.54);
      }
      if(i%8===0){
        const u=x-side*width/2;
        cub(sash,u,y+Y,z+2.1+j*3.8,.08,H,1.48);
        cub(mat,u-side*.043,y+Y+.08,z+2.1+j*3.8,.061,H-.15,1.23,.72);
        cub(k.limestone,u,y+Y+H,z+2.1+j*3.8,.25,.136,1.64);
      }
    }
    note('montreal-walkup');
  }
  // A mottled curtain wall wraps the background blocks. The texture follows
  // metre coordinates so the floor height matches on both visible sides.
  const tower=document.createElement('canvas');
  tower.width=tower.height=512;
  const q=tower.getContext('2d');
  q.fillStyle='#918679';q.fillRect(0,0,512,512);
  for(let f=0;f<8;f++)for(let j=0;j<12;j++){
    const x=j*512/12,y=f*64,bright=random()<.28*(1-climate.daylight);
    q.fillStyle='#362f2b';q.fillRect(x+3,y+6,37,43);
    const glass=random()<.3?'#596571':'#354354';
    q.fillStyle=bright?'#ffcc93':glass;q.fillRect(x+4,y+9,35,39);
    q.fillStyle='rgba(203,210,208,.37)';q.fillRect(x+4,y+9,35,random()*26);
    q.fillStyle='#49484a';q.fillRect(x+21,y+9,1,39);
  }
  const pane=new T.CanvasTexture(tower);pane.wrapS=pane.wrapT=T.RepeatWrapping;
  pane.repeat.setScalar(1/25.6);pane.colorSpace=T.SRGBColorSpace;
  const blocks=new T.MeshStandardMaterial({name:'basilique-skyline',map:pane,vertexColors:true,
    roughness:.69,emissiveMap:pane,emissive:0xffd297,emissiveIntensity:.24*(1-climate.daylight)});
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=50+side*(13.7+i*10.75);
    house(x,133.75+random()*.95,10.69,3+Math.floor(random()*2.4),i+(side===1?8:0),side);
    for(let j=0;j<2;j++){
      const z=163+j*31.5+random()*5,h=(3+j+Math.floor(random()**2*6))*3.2,w=10.68;
      cub(k.darkStone,x,sidewalk,z,w,.35,18);
      cub(blocks,x,sidewalk+.35,z,w,h,18,.66+random()*.42);
      cub(k.shadow,x,sidewalk+.35+h,z,w+.14,.36,18.06);
      cub(k.darkStone,x+.81,sidewalk+.71+h,z+2.85,4.8,1.26,5.4);
    }
  }
  cub(blocks,50,sidewalk,217,40,22.4,12);
  cub(k.darkStone,50,sidewalk,217,40.12,.35,12.12);
  cub(k.shadow,50,sidewalk+22.4,217,40.17,.39,12.15);
}

export { basiliqueBackdrop, basiliqueLandscape, basiliqueMaples };
