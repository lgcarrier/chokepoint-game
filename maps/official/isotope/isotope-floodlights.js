import { createChasmMesher } from '../../shared/chasm-art.js';

// Yard fixtures use separate direct and atmospheric passes. Opaque surfaces and
// actors receive the real spotlights. The short shafts describe light in rain.
function isotopeYardFloodlights(G,root) {
  const T=G.THREE;
  const lights=[
    {id:'silo-apron',pole:[94.30,70.2],height:10.8,aim:[79,.35,62],color:0xffb86c,power:1550,angle:.64,shadow:true},
    {id:'garage-loading',mount:[82.0,4.85,26.47],aim:[83,.2,37.9],color:0xffcf88,power:710,angle:.71,shadow:true},
    {id:'pipe-gallery',mount:[62.32,8.73,49.1],aim:[77,.2,48.5],color:0xc8e6ff,power:1080,angle:.64},
    {id:'south-security',pole:[52.4,95.34],height:8.4,aim:[47,.2,85.8],color:0xffc280,power:980,angle:.77},
    {id:'north-cooling',pole:[49.6,3.65],height:7.8,aim:[54,.2,12.4],color:0xc3e2ff,power:825,angle:.76},
    {id:'west-delivery',mount:[31.70,5.15,45.6],aim:[20,.5,48],color:0xffc384,power:415,angle:.69},
  ];
  const group=new T.Group();group.name='isotope-yard-floodlights';root.add(group);
  const steel=G.mats.get('steel_galv',{vertexColors:true}),dark=G.mats.get('steel_dark',{vertexColors:true});
  const warm=new T.MeshBasicMaterial({color:new T.Color(1,.68,.32).multiplyScalar(5.5)});
  const cold=new T.MeshBasicMaterial({color:new T.Color(.66,.86,1).multiplyScalar(5)});
  const draw=createChasmMesher(T,{}),spotlights=[];
  const beams={position:[],origin:[],axis:[],extent:[],color:[]};
  const glowPoints=[],glowColors=[];
  for(const spec of lights){
    const target=new T.Vector3(...spec.aim);
    let pivot;
    if(spec.pole){
      const [x,z]=spec.pole,h=spec.height;
      pivot=new T.Vector3(x,h,z);
      draw.box(dark,x-.25,0,z-.25,x+.25,.40,z+.25);
      draw.beam(steel,[x,.35,z],[x,h-.13,z],.103,.103,8);
    }else pivot=new T.Vector3(...spec.mount);
    const horizontal=target.clone().sub(pivot);horizontal.y=0;horizontal.normalize();
    const source=pivot.clone().addScaledVector(horizontal,spec.pole ? .76 : .52);
    draw.beam(dark,pivot.toArray(),source.toArray(),.082,.073);
    const axis=target.clone().sub(source).normalize();
    const side=new T.Vector3(0,1,0).cross(axis).normalize();
    const up=axis.clone().cross(side).normalize();
    const world=(x,y,z)=>source.clone().addScaledVector(side,x).addScaledVector(up,y).addScaledVector(axis,z).toArray();
    draw.beam(steel,world(-.74,0,-.18),world(.74,0,-.18),.065);
    const lens=spec.color===0xc8e6ff||spec.color===0xc3e2ff?cold:warm;
    const color=new T.Color(spec.color);
    for(const center of [-.355,.355]){
      function rectangle(mat,l,r,lo,hi,z) {
        draw.face(mat,[world(l,lo,z),world(r,lo,z),world(r,hi,z),world(l,hi,z)],axis.toArray());
      }
      const left=center-.28,right=center+.28;
      const back=[world(left,-.20,-.27),world(right,-.20,-.27),world(right,.20,-.27),world(left,.20,-.27)];
      const front=[world(left,-.20,.11),world(right,-.20,.11),world(right,.20,.11),world(left,.20,.11)];
      draw.face(dark,back,axis.clone().negate().toArray());
      for(const [i,normal] of [[0,up.clone().negate()],[1,side],[2,up],[3,side.clone().negate()]]){
        const j=(i+1)%4;draw.face(steel,[back[i],back[j],front[j],front[i]],normal.toArray());
      }
      rectangle(dark,left,right,-.20,.20,.11);
      for(const offset of [-.109,.109])rectangle(lens,center+offset-.094,center+offset+.094,-.142,.142,.119);
    }
    const distance=source.distanceTo(target);
    const lamp=new T.SpotLight(spec.color,spec.power,distance+13,spec.angle,.65,2);
    lamp.name='isotope-flood-'+spec.id;lamp.position.copy(source);lamp.target.position.copy(target);
    if(spec.shadow){
      lamp.castShadow=true;lamp.shadow.mapSize.set(512,512);
      lamp.shadow.camera.near=.5;lamp.shadow.normalBias=.025;lamp.shadow.bias=-.0003;
      lamp.shadow.autoUpdate=false;lamp.shadow.needsUpdate=true;
    }
    group.add(lamp,lamp.target);spotlights.push(lamp);
    const length=distance*.79, tangent=Math.tan(spec.angle*.57),sides=16;
    const ring=(k,d)=>world(Math.cos(k/sides*2*Math.PI)*(.24+d*tangent),
      Math.sin(k/sides*2*Math.PI)*(.24+d*tangent),d);
    function vertex(p){
      beams.position.push(...p);beams.origin.push(...source.toArray());beams.axis.push(...axis.toArray());
      beams.extent.push(length,tangent);beams.color.push(color.r,color.g,color.b);
    }
    for(let i=0;i<sides;i++){
      const a=ring(i,.12),b=ring(i+1,.12),c=ring(i+1,length),d=ring(i,length);
      for(const p of [a,c,b,a,d,c])vertex(p);
    }
    glowPoints.push(...world(0,0,.16));glowColors.push(color.r,color.g,color.b);
  }
  draw.build(group);
  const shape=new T.BufferGeometry();
  for(const [key,values] of Object.entries(beams))shape.setAttribute(key,new T.Float32BufferAttribute(values,key==='extent'?2:3));
  const shaft=new T.Mesh(shape,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 origin,axis,color;attribute vec2 extent;
      varying vec3 pos,o,a,tint;varying vec2 span;
      void main(){pos=position;o=origin;a=axis;tint=color;span=extent;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pos,o,a,tint;varying vec2 span;
      void main(){vec3 viewRay=normalize(pos-cameraPosition);
        vec3 radial=(pos-o)-a*dot(pos-o,a);
        if(dot(viewRay,normalize(radial)-a*span.y)>0.)discard;
        float fog=0.,stepSize=span.x/10.;
        for(int i=0;i<10;i++){
          vec3 p=pos-o+viewRay*(float(i)+.5)*stepSize;
          float h=dot(p,a),r=.24+max(0.,h)*span.y;
          float core=1.-smoothstep(.05,1.,length(p-h*a)/r);
          fog+=core*step(.0,h)*(1.-smoothstep(span.x*.24,span.x,h))/(1.+.12*max(0.,h));
        }
        gl_FragColor=vec4(tint,min(.15,fog*stepSize*.016));}`,
  }));
  shaft.name='isotope-floodlight-mist';group.add(shaft);
  const bulbs=new T.BufferGeometry();
  bulbs.setAttribute('position',new T.Float32BufferAttribute(glowPoints,3));bulbs.setAttribute('color',new T.Float32BufferAttribute(glowColors,3));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'rgba(255,255,255,.94)');glow.addColorStop(.12,'rgba(255,255,255,.54)');
  glow.addColorStop(.40,'rgba(255,255,255,.12)');glow.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  const halos=new T.Points(bulbs,new T.PointsMaterial({map:new T.CanvasTexture(canvas),vertexColors:true,
    size:2.8,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  halos.name='isotope-fixture-bloom';group.add(halos);
  return spotlights;
}

export { isotopeYardFloodlights };
