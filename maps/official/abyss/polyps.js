// A square metre of hydroids needs thousands of stalks. Paint the finest
// branches into four mipmapped cutouts, then drape each one over a curved
// patch fixed to a real shelf. No camera-facing rotation.
export function colonyAtlas(T,rand){
  const page=document.createElement('canvas');
  page.width=page.height=1024;
  const ctx=page.getContext('2d');
  ctx.lineCap='round';
  function tile(index){
    ctx.restore();ctx.save();
    ctx.translate(index%2*512+256,Math.floor(index/2)*512+496);
    ctx.beginPath();ctx.rect(-246,-484,492,490);ctx.clip();
  }
  function stroke(x,y,u,v,width,color){
    ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function dot(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  // Forks drift back toward the light as the tips approach the waterline.
  function branch(x,y,a,l,w,n,red){
    const u=x+l*Math.sin(a),v=y-l*Math.cos(a);
    const light=red?'#ff7b66':'#be8bff',tip=red?'#ffd4a5':'#fde9ff';
    stroke(x,y,u,v,w+2,red?'#af1e39':'#6233ae');
    stroke(x,y-1,u,v-1,w*.7,light);
    for(let i=0;i<l*.29;i++){
      const f=rand(),r=(rand()-.5)*w;
      dot(x+(u-x)*f+r,y+(v-y)*f,1.5+rand()*1.2,rand()<.8?light:tip);
    }
    if(!n)return dot(u,v,2.3,tip);
    for(const s of [-1,1]){
      const bend=a*.68+s*(.13+.53*rand())-.0011*u;
      branch(u,v,bend,l*(.69+.23*rand()),w*.72,n-1,red);
    }
  }
  tile(0);
  for(let j=-4;j<=4;j++)branch(j*3,0,j*.285,(78+26*rand())*(1-.057*Math.abs(j)),11,6,true);
  tile(1);
  // Luminous lavender thickets, arched out of one encrusted base.
  for(let j=-6;j<=6;j++)branch(j*17,0,j*.132,(104+16*rand())*(1-.065*Math.abs(j)),17,5,false);
  tile(2);
  for(let j=0;j<14;j++){
    const a=(rand()-.5)*1.3,h=224+rand()*235-95*Math.abs(a);
    const deep=['#0d594d','#218573','#437952'][j%3];
    let x=0,y=0;
    for(let i=1;i<=36;i++){
      const f=i/36,u=h*Math.sin(a)*f+17*Math.sin(f*7+j),v=-h*f;
      stroke(x,y,u,v,5,deep);
      for(const s of [-1,1]){
        const w=s*(12+rand()*24)*(1-f*f),run=13+rand()*16;
        stroke(u,v,u+w,v-run,10,deep);
        stroke(u,v-2,u+w,v-run-2,5,j%2?'#88d86d':'#41d8ab');
      }
      x=u;y=v;
    }
  }
  tile(3);
  for(let j=0;j<172;j++){
    const a=(rand()-.5)*2.5,l=(190+rand()*265)*(1-.42*Math.abs(a));
    let x=0,y=0;
    for(let i=1;i<=14;i++){
      const f=i/14,u=l*Math.sin(a)*f+17*f*Math.sin(f*9+j),v=-l*f*Math.cos(a*.7);
      stroke(x,y,u,v,13-6*f,j%2?'#f67823':'#c13c28');
      stroke(x,y-2,u,v-2,6-3*f,'#ffc55c');
      x=u;y=v;
    }
    dot(x,y,4.7,'#fff0ac');
  }
  ctx.restore();
  const map=new T.CanvasTexture(page);
  map.name='Abyss sea fans and soft corals';
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function colonies(T,mat,rand,rocks,restaurant){
  const pos=[],uv=[],idx=[];
  function fan(x,y,z,width,height,angle,tile){
    const start=pos.length/3,tilt=rand()-.5,curve=(rand()-.5)*.86;
    for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
      const v=j/4,u=i/4,t=u-.5;
      const a=(t+v*v*tilt*.35)*width,b=(curve*t*t+v*.16*Math.sin(3*v+2*t+angle))*width;
      pos.push(x+Math.cos(angle)*a-Math.sin(angle)*b,y+v*height,z+Math.sin(angle)*a+Math.cos(angle)*b);
      // Stop inside each cell so a moving tip keeps its full bending
      // weight even when it sits at the top of a row.
      uv.push((tile%2+.006+u*.988)*.5,((tile<2?1:0)+.006+v*.988)*.5);
      if(i&&j){
        const k=start+j*5+i;
        idx.push(k,k-5,k-1,k-5,k-6,k-1);
      }
    }
  }
  for(const [x,y,z,w,h,d,wall] of rocks){
    const r=Math.min(w,d,1.56),back=restaurant?z<7:Math.abs(x-49)>12;
    if(wall){
      for(let i=0;i<3;i++){
        const span=.54+rand()*.39;
        fan(x-.12*i,y+h*.72,z+.24*(i-1),span,span+.25,Math.PI/2+.65*(rand()-.5),
          i===0?2:Math.floor(4*rand()));
      }
      continue;
    }
    const facing=restaurant?0:Math.PI/2,side=restaurant?1:Math.sign(49-x);
    const n=back?5:3;
    for(let i=0;i<n;i++){
      const a=(i+rand()*.5)*Math.PI*2/n,dx=.42*r*Math.cos(a),dz=.42*r*Math.sin(a);
      const tile=i===0?2:i===1?Math.floor(2*rand()):Math.floor(4*rand());
      const span=(back?(restaurant?1.07:1.33):.82)*(.68+.61*rand())*r;
      const orientation=facing+(rand()-.5)*2;
      // Seat the lower stalks well into the irregular shoulder of the rock.
      const base=y+h*.76;
      fan(x+dx,base,z+dz,span,span+.16*h,orientation,tile);
    }
    // A shorter layer cantilevers off the lip, in front of the polyps above.
    const front=.72*r*side;
    fan(x+(restaurant?0:front),y+h*.51,z+(restaurant?front:0),r,r*.68+h*.19,
      facing+(rand()-.5),rand()<.5?2:3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  const mesh=new T.Mesh(geo,mat);
  mesh.name=restaurant?'Abyss restaurant colonies':'Abyss tunnel colonies';
  return mesh;
}
