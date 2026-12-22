
// The level has one walking surface per XZ. A static, world-space field
// records occlusion around the surveyed footprints and the reach of lanterns.
// R contact, G shelter, B light falloff in plan, A luminous centre height.
function createCloisterPatina(T,layout,kit) {
  const size=1024, density=10, pixels=new Uint8Array(size*size*4);
  function stamp(x,z,w,d,yaw,radius,channel,strength,lampHeight) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const X=(Math.abs(c)*w+Math.abs(s)*d)/2+radius,Z=(Math.abs(s)*w+Math.abs(c)*d)/2+radius;
    const bound=v=>Math.min(size,Math.max(0,Math.round(v*density)));
    const right=bound(x+X),end=bound(z+Z);
    for(let j=bound(z-Z);j<end;j++)for(let i=bound(x-X);i<right;i++){
      const dx=(i+.5)/density-x,dz=(j+.5)/density-z;
      const a=Math.abs(c*dx-s*dz)-w/2,b=Math.abs(s*dx+c*dz)-d/2;
      const dist=Math.hypot(Math.max(a,0),Math.max(b,0));
      const weight=Math.max(0,1-dist/radius);
      const value=Math.round(255*strength*weight*weight),k=(j*size+i)*4+channel;
      if(value<=pixels[k])continue;
      pixels[k]=value;
      if(channel===2)pixels[k+1]=Math.round((lampHeight+5)*12);
    }
  }
  for(const {a:[x,,z],b:[u,,v],depth} of layout.walls){
    stamp((x+u)/2,(z+v)/2,Math.hypot(x-u,z-v),depth,Math.atan2(z-v,u-x),1.12,0,.85);
  }
  for(const {axis,position:[x,,z],width,ring,depth} of layout.portals)for(const sign of [-1,1]){
    const offset=sign*(width+ring)/2;
    stamp(x+(axis==='z'?offset:0),z+(axis==='x'?offset:0),ring,depth,axis==='z'?0:Math.PI/2,.9,0,1);
  }
  for(const {kind,position:[x,,z],size:[w,,d],yaw} of layout.props){
    if(kind!=='cistern-water'&&kind!=='flare')stamp(x,z,w,d,yaw,.65,0,1);
  }
  for(const b of layout.roofs){
    stamp((b.x0+b.x1)/2,(b.z0+b.z1)/2,b.x1-b.x0-1,b.z1-b.z0-1,0,2.6,1,/vault|cistern/.test(b.id)?1:.6);
  }
  const field=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  field.name='cloister-contact-and-lanterns';
  field.minFilter=field.magFilter=T.LinearFilter;
  field.needsUpdate=true;
  // Only the vertical wall courses use this attribute. The ends of each
  // sloping run interpolate their own pavement datum in the shader.
  const courses=new Map();
  for(const source of [kit.limestone,kit.cellar,kit.darkStone]){
    const mat=source.clone();mat.name=source.name+'-course';
    courses.set(source,{mat,heights:[]});
  }
  const programmed=new Set();
  function finish(mat,mode) {
    if(programmed.has(mat))return;
    programmed.add(mat);
    const wall=mode==='wall',floor=mode==='floor';
    const before=mat.onBeforeCompile.bind(mat),cache=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>cache+'-cloister-patina-3-'+mode+(mat===kit.gravel?'-gravel':'');
    mat.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      shader.uniforms.abbeyLightField={value:field};
      shader.vertexShader='varying vec4 abbeyPosition;\n'+(wall?'attribute float courseHeight;\n':'')+
        shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          abbeyPosition=vec4((modelMatrix*vec4(transformed,1.)).xyz,${wall?'courseHeight':'0.'});`);
      shader.fragmentShader='varying vec4 abbeyPosition;uniform sampler2D abbeyLightField;\n'+
        shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec3 ap=abbeyPosition.xyz;
          vec4 af=texture2D(abbeyLightField,ap.xz/102.4);
          float shelter=af.g*(1.-smoothstep(2.,6.,ap.y));
          float smoke=sin(dot(ap,vec3(.82,.56,.34))+.74*sin(ap.z*1.34))+sin(ap.z*.54+ap.x*.51);
          diffuseColor.rgb*=1.+.034*smoke-.36*shelter;
          ${wall?`
            vec2 runUV=vec2(ap.x+ap.z,ap.y);
            float patina=texture2D(map,runUV*vec2(.31,.092)).r;
            float stain=1.-smoothstep(.12,.68+patina*.31,abbeyPosition.w+patina*.33-.16);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.45,.46,.34)+.46*patina,stain);
            diffuseColor.rgb*=.925+.22*patina;`:''}
          ${floor?`
            float erosion=texture2D(map,(ap.xz+ap.zx*.36)*.38).r;
            diffuseColor.rgb*=1.-af.r*vec3(.54,.52,.57)*(.86+.40*erosion);
            diffuseColor.rgb*=.925+.20*erosion;
            ${mat===kit.gravel?`
              float garden=step(38.,ap.x)*step(ap.x,56.)*step(6.,ap.z)*step(ap.z,22.);
              float trail=min(abs(ap.x-47.-2.7*sin(ap.z*.31)),abs(ap.z-15.7+.9*cos(ap.x*.5)));
              float worn=1.-smoothstep(.48,2.08,trail+1.9*erosion+.17*smoke-.66);
              diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.80,.94,.72),vec3(1.68,1.50,1.27),worn),garden);`:''}`:''}
          float fall=abs(ap.y-(af.a*21.25-5.));
          float spill=af.b*af.b/(.24+fall*fall);
          // Broad bounce on the treads beneath the high hanging fixtures.
          ${floor?'spill+=.78*af.b*shelter;':''}
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.68,.67,.16)*spill;
        `);
    };
  }
  for(const {mat} of courses.values())finish(mat,'wall');
  for(const mat of [kit.flagstone,kit.cellarFloor,kit.gravel,kit.cobble])finish(mat,'floor');
  for(const mat of [kit.limestone,kit.cellar,kit.marble,kit.wood,kit.darkStone,kit.staves,kit.caskHead])finish(mat,'trim');
  return {
    lamp(x,y,z){stamp(x,z,0,0,0,4.6,2,1,y);},
    side(draw,source,points,normal,shade,lo,hi){
      const batch=courses.get(source);
      if(!batch)return draw.polygon(source,points,normal,shade);
      draw.polygon(batch.mat,points,normal,shade);
      batch.heights.push(lo,lo,hi,hi);
    },
    bind(root){
      for(const {mat,heights} of courses.values()) {
        if(!heights.length)continue;
        const mesh=root.children.find(m=>m.material===mat);
        if(mesh.geometry.attributes.position.count!==heights.length)throw Error('Broken wall course '+mat.name);
        mesh.geometry.setAttribute('courseHeight',new T.Float32BufferAttribute(heights,1));
      }
    }
  };
}

export { createCloisterPatina };
