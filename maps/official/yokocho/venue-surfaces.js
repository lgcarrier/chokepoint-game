// Keep the tile bevels, roughness and occlusion aligned to the kit's 70 cm
// squares. Only the arcade has these blue/purple inserts and polished finish.
function arcadeFloor(T,k){
  const lino=k.floor.clone(),{data,width,height}=k.floor.map.image;
  const pixels=new Uint8ClampedArray(data.length),unit=width/8;
  for(let y=0,p=0;y<height;y++)for(let x=0;x<width;x++,p+=4){
    const alt=(Math.floor(x/unit)+Math.floor(y/unit))%2;
    const dx=Math.abs(x%unit+.5-unit/2),dy=Math.abs(y%unit+.5-unit/2);
    const fleck=dx+dy>unit*.823&&dx+dy<unit*.906;
    pixels[p]=data[p]*(fleck?.99:alt?.56:.53);
    pixels[p+1]=data[p+1]*(fleck?1.06:alt?.64:.53);
    pixels[p+2]=data[p+2]*(fleck?1.14:alt?.85:.72);
    pixels[p+3]=255;
  }
  lino.name='yokocho-linoleum';
  lino.map=new T.DataTexture(new Uint8Array(pixels.buffer),width,height);
  lino.map.colorSpace=T.SRGBColorSpace;
  lino.map.wrapS=lino.map.wrapT=T.RepeatWrapping;
  lino.map.repeat.copy(k.floor.map.repeat);
  lino.map.magFilter=T.LinearFilter;lino.map.minFilter=T.LinearMipmapLinearFilter;
  lino.map.anisotropy=8;lino.map.generateMipmaps=true;lino.map.needsUpdate=true;
  lino.roughness=.89;
  // The district adds kwWorld and district() to this shader. Pick up the
  // coloured CRT cores at monitor height on either floor, fading at the walls.
  lino.customProgramCacheKey=()=>'yokocho-linoleum';
  lino.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 eyeRay=normalize(kwWorld-cameraPosition);
      vec3 tileN=inverseTransformDirection(normal,viewMatrix);
      vec3 mirrorRay=reflect(eyeRay,normalize(mix(vec3(0.,1.,0.),tileN,.5)));
      vec3 crtPoint=kwWorld+mirrorRay*1.4/max(.10,mirrorRay.y);
      vec2 edgeDist=min(crtPoint.xz-vec2(8.,16.),vec2(32.,38.)-crtPoint.xz);
      vec4 crt=district(crtPoint);
      float gloss=smoothstep(.0,.84,min(edgeDist.x,edgeDist.y))*(1.-roughnessFactor);
      reflectedLight.indirectSpecular+=crt.rgb*gloss*(.028+.24*crt.a);
    `);
  };
  return lino;
}

// Staggered seigaiha fans woven into the lounge's burgundy carpet.
function loungeFloor(T,k){
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const c=tile.getContext('2d');
  c.fillStyle='#461f3a';c.fillRect(0,0,512,512);
  // Fans project 86 pixels above a 64 pixel course. Draw one course
  // beyond the bottom edge so its crown wraps into the previous tile.
  for(let i=0;i<=9;i++)for(let j=-1;j<=4;j++){
    const x=128*j+(i%2)*64,y=64*i;
    for(const r of [86,72,58,44,30,16]){
      c.beginPath();c.arc(x,y,r,Math.PI,Math.PI*2);
      c.fillStyle=i%2?'#592336':'#55213b';c.fill();
      c.strokeStyle=r===86?'#421b31':r===72?'#834044':'#722c3f';c.lineWidth=r===86?6:4;c.stroke();
    }
  }
  const dye=c.getImageData(0,0,512,512),thread=k.canvas.map.image.data;
  for(let i=0;i<dye.data.length;i+=4){
    const tuft=.32+.81*thread[i]/255;
    for(let j=0;j<3;j++)dye.data[i+j]*=tuft;
  }
  c.putImageData(dye,0,0);
  const mat=k.canvas.clone();mat.name='karaoke-carpet';mat.color.setHex(0xffffff);
  mat.map=new T.CanvasTexture(tile);mat.map.colorSpace=T.SRGBColorSpace;
  mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping;mat.map.anisotropy=8;
  mat.map.repeat.setScalar(.50);mat.bumpScale=.001;mat.roughness=.92;
  return mat;
}

export function venueFloors({T,kit}){
  return {lino:arcadeFloor(T,kit),carpet:loungeFloor(T,kit)};
}
