// One 2.4 m repeat of crushed quartz and basalt. RG store signed slopes,
// B stores the mineral value and A the larger patches of cement paste.
// Use linear channels for both the sandblasted wall and the honed tile.
export function aggregate(T){
  const size=1024,mask=size-1,count=size*size;
  const data=new Uint8ClampedArray(count*4),height=new Float32Array(count);
  let seed=19670427;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const index=(x,y)=>(x&mask)+size*(y&mask);
  const paste=new Float32Array(count);
  for(const step of [128,32,8,4]){
    const cells=size/step,grid=Float32Array.from({length:cells*cells},()=>random()-.5);
    const sample=(i,j)=>grid[i%cells+j%cells*cells];
    for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
      const a=sample(i,j),b=sample(i+1,j),c=sample(i,j+1),d=sample(i+1,j+1);
      for(let v=0;v<step;v++){
        const s=v/step,t=s*s*(3-2*s);
        const l=a+(c-a)*t,r=b+(d-b)*t,row=(j*step+v)*size+i*step;
        for(let u=0;u<step;u++){
          const f=u/step;
          paste[row+u]+=(l+(r-l)*f*f*(3-2*f))*.41;
        }
      }
    }
  }
  for(let i=0;i<count;i++){
    const grain=random()-.5;
    height[i]=grain*.26+paste[i]*.32;
    data[i*4+2]=128+grain*68+paste[i]*33;
    data[i*4+3]=128+paste[i]*236;
  }
  for(let i=0;i<42500;i++){
    const x=random()*size,y=random()*size,r=.64+3.18*random()**4;
    const a=2*Math.PI*random(),c=Math.cos(a),s=Math.sin(a),ratio=.46+random()*.54;
    const dark=random()<.56,chip=dark?17+random()*67:169+random()*84;
    const rise=dark?-.28-random()*.38:.13+random()*.23;
    for(let u=Math.floor(x-r);u<=x+r;u++)for(let v=Math.floor(y-r);v<=y+r;v++){
      const dx=u-x,dy=v-y,px=dx*c+dy*s,py=(dy*c-dx*s)/ratio;
      if(px*px+py*py>r*r*(.72+random()*.51))continue;
      const j=index(u,v);
      height[j]=rise;data[j*4+2]=chip;
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=index(x,y)*4;
    data[i]=128+132*(height[index(x-1,y)]-height[index(x+1,y)]);
    data[i+1]=128+132*(height[index(x,y-1)]-height[index(x,y+1)]);
  }
  const texture=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  texture.name='beton-granulat';
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}
