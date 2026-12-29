// Vintage illustrations are already shaded in sRGB. Relight the visible ink
// in a single cropped pass, before HUD scaling, dual-wield cropping or C4 text.
// The source cell and the arms coverage are uploaded only on animation changes.
const vertex=`#version 300 es
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;

const fragment=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D art, arms;
uniform vec3 tint;
uniform vec2 key;
uniform float gain, gloss, wet, finish;
uniform int layers;
out vec4 result;
const vec3 luma=vec3(.213,.715,.072);
float tone(ivec2 p,ivec2 size,float fallback){
  vec4 c=texelFetch(art,clamp(p,ivec2(0),size-1),0);
  return c.a<.94?fallback:dot(c.rgb,luma)/c.a;
}
void main(){
  ivec2 size=textureSize(art,0);
  ivec2 p=ivec2(gl_FragCoord.xy);
  p.y=size.y-1-p.y;
  vec4 ink=texelFetch(art,p,0);
  if(ink.a<.003){result=ink;return;}
  vec3 c=ink.rgb/ink.a;
  float y=dot(c,luma);
  // The upper layer is the operator. Subtract its coverage from the composite,
  // including antialiased cuffs. Never infer a weapon from a skin colour.
  float metal=layers==0?0.:1.;
  if(layers==2)metal=clamp(1.-texelFetch(arms,p,0).a/ink.a,0.,1.);
  vec2 uv=(vec2(p)+.5)/vec2(size);
  float side=dot(vec2(uv.x-.5,.5-uv.y),key);
  float wrap=.10*side*gloss;
  vec3 lit=c*gain*tint*(1.+wrap);
  if(metal>.001 && y>.045 && ink.a>.95){
    // Infer bevels only from painted details within this cell. The original
    // alpha is invariant, even on a translucent shield or a fine sight.
    float left=tone(p-ivec2(1,0),size,y), right=tone(p+ivec2(1,0),size,y);
    float up=tone(p-ivec2(0,1),size,y), down=tone(p+ivec2(0,1),size,y);
    vec2 slope=vec2(left-right,down-up);
    float ridge=smoothstep(.01,.16,y-(up+left+down+right)*.25);
    float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
    float conductor=1.-smoothstep(.045,.22,chroma);
    float rough=mix(.63,.30,conductor*finish)-.13*wet;
    float f=clamp(.36+.56*key.x+.22*key.y,.08,.92);
    float d=uv.x-.48*uv.y+.19-f+.24*dot(slope,key);
    float lobe=exp(-d*d/(rough*rough*.32));
    float face=clamp(.57+.88*dot(slope,key),.15,1.);
    float reflectance=mix(.25,1.,conductor)*finish+.12*wet;
    float polish=(.12*lobe*face+.15*ridge*(.25+lobe)+.034*face);
    float detail=smoothstep(.05,.31,y)*(1.-smoothstep(.7,1.,y));
    lit+=metal*detail*gloss*reflectance*polish*tint;
  }
  result=vec4(clamp(lit,0.,1.)*ink.a,ink.a);
}`;

function makePass(){
  const canvas=document.createElement('canvas');
  // Reserve one drawing buffer for the packed HUD cells, including extended
  // pistol arms and the shield. Resizing a live WebGL buffer can synchronously
  // wait for the preceding weapon's GPU commands. Larger custom art grows it.
  canvas.width=2048;
  canvas.height=672;
  // Retain the last cropped pose for bobbing without rerunning its shader.
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,
    depth:false,stencil:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)return null;
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,vertex);
  attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    const error=gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw Error(error);
  }
  gl.useProgram(program);
  gl.disable(gl.DITHER);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const u={};
  for(const id of ['art','arms','tint','key','gain','gloss','wet','finish','layers'])
    u[id]=gl.getUniformLocation(program,id);
  // Crop in software before uploading. The hands may occupy a very large
  // atlas even when only a few hundred pixels are visible in this cell.
  const mask=document.createElement('canvas'),ctx=mask.getContext('2d',{willReadFrequently:true});
  const textures=[0,1].map(i=>{
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    return texture;
  });
  gl.uniform1i(u.art,0);gl.uniform1i(u.arms,1);
  // Present exactly the original cell, including its filtering boundary.
  const cell=document.createElement('canvas'),copy=cell.getContext('2d');
  let layers, width, height;
  function upload(pose,atlas,hd,gun,density){
    if(width!==pose.width || height!==pose.height){
      width=pose.width; height=pose.height;
      if(width>canvas.width)canvas.width=width;
      if(height>canvas.height)canvas.height=height;
      gl.viewport(0,0,width,height);
      cell.width=width; cell.height=height;
      copy.globalCompositeOperation='copy';
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pose);
    layers=gun && atlas.gunImage ? (hd?2:1) : 0;
    if(layers===2){
      const [src,x,y,r,b]=hd;
      if(mask.width!==width || mask.height!==height){
        mask.width=width; mask.height=height;
      }else ctx.clearRect(0,0,width,height);
      ctx.drawImage(atlas.image,...src,x*density,y*density,(r-x)*density,(b-y)*density);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
    }
  }
  function shade(state,item){
    const response=item==='combat_knife'?1.12:
      /^(c4|defuse|plant|ballistic_shield|.*grenade)$/.test(item) ? .47 : .89;
    gl.uniform1i(u.layers,layers);
    gl.uniform1f(u.finish,response);
    gl.uniform1f(u.gain,state.gain);
    gl.uniform1f(u.gloss,state.gloss);
    gl.uniform1f(u.wet,state.wet);
    gl.uniform3fv(u.tint,state.tint);
    gl.uniform2f(u.key,state.keyX,state.keyY);
    gl.drawArrays(gl.TRIANGLES,0,3);
    copy.drawImage(canvas,0,canvas.height-height,width,height,0,0,width,height);
    return cell;
  }
  return {upload,shade,lost:()=>gl.isContextLost(),dispose(){
    for(const tex of textures)gl.deleteTexture(tex);
    gl.deleteProgram(program);
    canvas.width=mask.width=cell.width=1;
  }};
}

export function createPainter(state){
  let pass,source,atlas,frame,lastRevision=-1,output,mode;
  let fallback;
  function paint(quality,pose,sheet,f,hd,gun,density,item){
    if(quality!=='low' && pass===undefined){
      try {pass=makePass();}
      catch(error){console.warn('Vintage lighting fallback',error);pass=null;}
    }
    const gpu=!!pass && quality!=='low' && !pass.lost();
    const changed=source!==pose||atlas!==sheet||frame!==f||mode!==gpu;
    if(!changed && lastRevision===state.revision)return output;
    if(gpu){
      if(changed)pass.upload(pose,sheet,hd,gun,density);
      output=pass.shade(state,item);
    }else{
      // Low and devices unable to allocate another context keep the same
      // ambient transition. Limit the filter to the cell, never the whole HUD.
      fallback??=document.createElement('canvas');
      if(fallback.width!==pose.width||fallback.height!==pose.height){
        fallback.width=pose.width;fallback.height=pose.height;
      }
      const ctx=fallback.getContext('2d');
      ctx.globalCompositeOperation='copy';
      ctx.filter='brightness('+state.gain.toFixed(3)+')';
      ctx.drawImage(pose,0,0);
      output=fallback;
    }
    state.paints++;
    state.path=gpu?'layered':'ambient';
    state.split=!!(gun && sheet.gunImage);
    source=pose;atlas=sheet;frame=f;mode=gpu;lastRevision=state.revision;
    return output;
  }
  return {paint,dispose(){pass?.dispose();pass=source=atlas=frame=output=fallback=null;}};
}
