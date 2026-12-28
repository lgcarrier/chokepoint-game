// White birch bark, twig fans and evergreen ground cover use the same print
// sheet. The winter version replaces foliage with ridges of snow on twigs.
function nursery(T,winter){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d');
  let state=67167;
  const rnd=()=>(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296;
  const line=(x,y,X,Y,r,tint)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);
    c.lineWidth=r;c.strokeStyle=tint;c.stroke();
  };
  for(let i=0;i<6;i++){
    const shrub=i>=4,frost=winter&&!shrub,lean=(i%2?1:-1)*42;
    c.save();c.translate(i%3*512,i>=3?512:0);
    c.beginPath();c.rect(6,6,500,500);c.clip();
    line(256,497,256+lean,119,6,'#594836');
    for(let j=0;j<26;j++){
      const t=j/26,side=j%2?1:-1,u=256+lean*t,v=481-t*350;
      const X=u+side*(57+rnd()*147)*(1-.78*t*t),Y=v-rnd()*92-32;
      line(u,v,X,Y,2.5,'#6e573e');
      if(frost)line(u,v-2,X,Y-2,3.5,'#b4beca');
      for(let a=0;a<7;a++){
        const s=.2+.8*rnd(),x=u+(X-u)*s,y=v+(Y-v)*s;
        const dx=x+(rnd()-.5)*68,dy=y-rnd()*44;
        line(x,y,dx,dy,1.8,'#504331');
        if(frost){
          if(rnd()<.61)line(x,y-2,dx,dy-2,2+5*rnd(),'#e9f4fc');
          continue;
        }
        const n=shrub?18:10;
        for(let b=0;b<n;b++){
          const f=rnd()*6.283,r=Math.sqrt(rnd())*(shrub?43:34),l=24+rnd()*26+.026*(260-dy);
          const px=dx+Math.cos(f)*r,py=dy+Math.sin(f)*r;
          c.save();c.translate(px,py);c.rotate(f);c.scale(.51+rnd()*.61,.56+rnd()*.6);
          c.fillStyle=winter&&rnd()<.18?'#e2e9ed':'hsl('+(shrub?92+rnd()*18:65+rnd()*26)+',42%,'+l+'%)';
          c.beginPath();c.moveTo(0,-12);c.quadraticCurveTo(17,3,0,10);c.quadraticCurveTo(-16,3,0,-12);c.fill();
          line(0,-8,0,11,1.3,'rgba(242,230,165,.55)');c.restore();
        }
      }
    }
    c.restore();
  }
  c.fillStyle='#dfd8c5';c.fillRect(1560,0,488,1024);
  for(let i=0;i<4100;i++){
    const x=1560+rnd()*488,y=rnd()*1024;
    const scar=i%7===0;
    line(x,y,x+(scar?4+48*rnd():7*rnd()),y+3*rnd(),scar?1+5*rnd():1,scar?'#5f564c':'#b2aea4');
  }
  const map=new T.CanvasTexture(sheet);
  map.name='beton-pepiniere';map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function garden(T,root,props,k,{box,face,beam},climate){
  const {sin,cos,PI}=Math,clock={value:0};
  let state=8224;
  const random=()=>(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296;
  const range=(a,b)=>a+(b-a)*random();
  const map=nursery(T,climate.winter);
  const bark=new T.MeshStandardMaterial({name:'beton-bouleau',map,vertexColors:true,roughness:.88});
  const positions=[],normals=[],colors=[],uv=[],indices=[],flex=[];
  // A fan grows from the end of a branch. Light from the outside of the
  // crown on both sides so individual flat leaves do not form dark crosses.
  function fan([x,y,z],angle,size,lean,shade,shrub=false){
    const a=cos(angle),b=sin(angle),index=positions.length/3;
    const tile=shrub?4+Math.floor(2*random()):Math.floor(4*random());
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const h=(u-.5)*size,r=lean*size*v;
      positions.push(x+a*r+b*h,y+v*size,z+b*r-a*h);
      const nx=a+b*(u-.5),nz=b-a*(u-.5),ny=.19+.76*v;
      const len=Math.hypot(nx,ny,nz);
      normals.push(nx/len,ny/len,nz/len);
      const l=shade*(.58+.58*v);
      colors.push(l,l,l);
      uv.push((tile%3+.01+.98*u)*.25,((tile<3?1:0)+.01+.98*v)*.5);
      flex.push(shrub?.26*v:v);
    }
    indices.push(index,index+1,index+2,index,index+2,index+3);
  }
  function birch(x,y,z){
    const height=range(5.4,6.44),bend=range(0,PI*2);
    const stem=t=>[x+.21*t*t*cos(bend)+.043*sin(t*7),y+t*height,z+.25*t*t*sin(bend)];
    // Taper from a flared foot to a thin white leader. Use metre-height
    // bark detail independent of the varying tree height.
    const rings=[[-.018,.164],[.05,.112],[.31,.09],[.52,.065],[.73,.042],[.95,.012]];
    for(let j=1;j<rings.length;j++){
      const [a,r]=rings[j-1],[b,R]=rings[j],n=10;
      const p=([X,Y,Z],t,s)=>[X+s*cos(t),Y,Z+s*sin(t)];
      for(let i=0;i<n;i++){
        const t=i*2*PI/n,T=(i+1)*2*PI/n,U=.766+.23*i/n,V=U+.23/n;
        const v=j%2?.02:.97,w=j%2?.97:.02;
        face(bark,[p(stem(a),t,r),p(stem(a),T,r),p(stem(b),T,R),p(stem(b),t,R)],
          [cos(t),0,sin(t)],j===1?.5:.97,[[U,v],[V,v],[V,w],[U,w]]);
      }
    }
    for(let i=0;i<21;i++){
      const t=i/21,h=.308+t*.52,angle=bend+2.39996*i;
      const r=range(.68,1.26)*(1-.72*t*t)*(1+.21*cos(angle-bend)),start=stem(h);
      const fork=[start[0]+r*cos(angle)*.51,start[1]+range(.32,.59),start[2]+r*sin(angle)*.51];
      beam(k.trim,start,fork,.028*(1-.54*t),.031*(1-.54*t),5);
      for(const sign of [-1,0,1]){
        const a=angle+sign*.82,span=range(.51,.77)*r;
        const q=[fork[0]+span*cos(a),fork[1]+range(-.13,.49),fork[2]+span*sin(a)];
        beam(k.trim,fork,q,.012,.012,4);
        const size=range(.84,1.4)*(1-.41*t*t),shade=(.68+.51*t)*range(.81,1.19);
        fan(q,a,size,range(.1,.51),shade);
        fan(q,a+1.52,size*.81,range(-.22,.37),shade);
      }
    }
  }
  for(const {kind,x,y,z,w,h,d} of props){
    if(kind!=='birch'&&kind!=='hedge')continue;
    const tree=kind==='birch',rim=y+h-(tree?0:.24);
    const a=x-w/2,A=x+w/2,b=z-d/2,B=z+d/2;
    box(k.trim,a+.04,y,b+.04,A-.04,y+.115,B-.04);
    box(k.concrete,a,y+.106,b,A,rim-.102,B);
    box(k.trim,a+.014,rim-.102,b+.014,A-.014,rim-.087,B-.014);
    box(k.gravel,a+.119,rim-.087,b+.119,A-.119,rim-.045,B-.119,{shade:.37});
    for(const X of [a,A-.125])box(k.pale,X,rim-.087,b,X+.125,rim,B);
    for(const Z of [b,B-.125])box(k.pale,a+.125,rim-.087,Z,A-.125,rim,Z+.125);
    if(tree)birch(x,rim,z);
    const nx=Math.max(1,Math.ceil((w-.4)/.24)),nz=Math.max(1,Math.ceil((d-.4)/.24));
    for(let u=0;u<nx;u++)for(let v=0;v<nz;v++){
      const X=a+.2+(w-.4)*(u+random())/nx,Z=b+.2+(d-.4)*(v+random())/nz;
      const p=[X,rim-.066,Z],angle=range(0,PI*2),size=tree?range(.15,.35):range(.28,.47);
      for(let j=0;j<3;j++)fan(p,angle+2.1*j,size,range(.17,.84),range(.51,1.04),true);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setIndex(indices);
  geo.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
  const leaves=new T.MeshLambertMaterial({name:'beton-feuilles',map,vertexColors:true,alphaTest:.35,side:T.DoubleSide});
  leaves.customProgramCacheKey=()=>'beton-foliage';
  leaves.onBeforeCompile=s=>{
    s.uniforms.birchClock=clock;
    s.uniforms.breeze={value:climate.weather.endsWith('storm')?.086:.034};
    s.uniforms.sunFill={value:.022+.22*climate.daylight};
    s.vertexShader='attribute float flex;uniform float birchClock,breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float oscillation=sin(position.x*.45+position.z*.65-birchClock*2.45);
      float flutter=.26*sin(position.y*2.+position.z+6.*birchClock);
      transformed.xz+=vec2(1.,-.35)*breeze*(oscillation+flutter)*flex;`);
    s.fragmentShader='uniform float sunFill;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;').replace('#include <opaque_fragment>',
      'outgoingLight+=sunFill*diffuseColor.rgb;\n#include <opaque_fragment>');
  };
  const canopy=new T.Mesh(geo,leaves);
  canopy.name='beton-jardins';canopy.castShadow=canopy.receiveShadow=true;
  root.add(canopy);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return dt=>{if(!still&&Number.isFinite(dt))clock.value+=dt;};
}
