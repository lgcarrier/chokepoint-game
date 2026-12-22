import { bayouRandom } from './bayou-materials.js';

// Four cutouts share a mipmapped atlas. The roots of each cutout sit on
// the attaching edge. Leave gutters around the outermost leaf tips.
function bayouPlantAtlas(T) {
  const canvas=document.createElement('canvas'),r=bayouRandom(48103);
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  c.lineCap='round';
  function stroke(x,y,u,v,w,col){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  const tones=['#435c3b','#6b7e40','#879742','#638448','#9fa757','#748549'];
  // Arched cypress branchlets, tips in sunlight, darker interior needles.
  for(let stem=-3;stem<=3;stem++){
    const length=429-Math.abs(stem)*56+r()*37,lean=stem*.29+.11*r();
    let x=256,y=510;
    for(let i=1;i<=13;i++){
      const t=i/13,a=lean+.25*(t-.5);
      const u=x+length*Math.sin(a)/13,v=y-length*Math.cos(a)/13;
      stroke(x,y,u,v,7-5*t,'#71643e');
      if(i>1)for(const side of [-1,1]){
        const b=a+side*(.47+.52*r()),size=(.55+.53*r())*(132-42*Math.abs(stem)/3)*Math.sin(Math.PI*(t*.87+.05));
        const dx=Math.sin(b),dy=-Math.cos(b),colour=tones[Math.min(5,Math.floor(t*2+4*r()))];
        const branch=(s,offset=0)=>[u+dx*s+offset*dy,v+dy*s+Math.pow(s/110,2)*20-offset*dx];
        stroke(u,v,...branch(size),2.4,colour);
        for(let q=0;q<15;q++)for(const hand of [-1,1]){
          const lobe=(.54+r()*.86)*size*(.07+.18*Math.sin(Math.PI*q/14)),d=size*q/15;
          const shade=tones[Math.floor(6*r())];
          stroke(...branch(d),...branch(d+lobe*.71,hand*lobe),1.3+r()*2.1,r()<.36?colour:shade);
        }
      }
      x=u;y=v;
    }
  }
  // Individual sprays of Spanish moss droop from a narrow fork. Vary the
  // density, silhouette, and direction of the hanging strands.
  c.save();c.translate(512,0);
  for(let clump=0;clump<14;clump++){
    const x=58+396*r(),length=(448-.7*Math.abs(252-x))*(.21+.76*r());
    for(let i=0;i<18;i++){
      let px=x+(r()-.5)*53,py=6+r()*36;
      stroke(256+(px-256)*.77,3,px,py,2,'#7c8d60');
      const colour=['#879763','#a0ad74','#acb988','#c6c793','#778457'][i%5],len=length*(.51+.49*r());
      const phase=r()*6.28,sway=9+r()*13;
      for(let k=1;k<=13;k++){
        const t=k/13,nx=px+(r()-.5)*11+sway*(.43*Math.sin(phase+t*13)+.29*t);
        const ny=py+len/13;
        stroke(px,py,nx,ny,(1-t)*3.9+1,colour);
        if(k%2)stroke(px,py,px+19*(r()-.5),ny+6,1.5,colour);
        px=nx;py=ny;
      }
    }
  }
  c.restore();
  // Marsh grass and river cane use narrow, bent blades. Their crowns grow
  // from one small rooted clump even on sharply folding clay banks.
  for(let kind=0;kind<2;kind++){
    c.save();c.translate(kind*512,512);
    for(let i=0;i<124;i++){
      const x=256+(r()-.5)*106,dx=(r()-.5)*359;
      const height=(437-.94*Math.abs(dx))*(.34+.67*r()),w=(kind?4:9)*(.45+.85*r());
      const green=54+r()*31;
      const grad=c.createLinearGradient(0,512,0,512-height);
      grad.addColorStop(0,'#39432a');
      grad.addColorStop(.54,'hsl('+green+',39%,'+(29+14*r())+'%)');
      grad.addColorStop(1,'hsl('+(green-6)+',48%,'+(38+22*r())+'%)');
      c.fillStyle=grad;c.beginPath();c.moveTo(x-w*.5,512);
      const end=512-height+Math.abs(dx)*.34;
      c.quadraticCurveTo(x+dx*.26-w,512-height,x+dx,end);
      c.quadraticCurveTo(x+dx*.26+w,516-height,x+w*.5,512);
      c.fill();
    }
    if(kind)for(let i=0;i<5;i++){
      const u=127+r()*258,v=92+145*r(),d=(u-256)*.04;
      stroke(256+(r()-.5)*93,512,u,v,4,'#82904e');
      stroke(u,v,u+d*1.61,v-70,2,'#c0a262');
      stroke(u,v,u+d,v-48,12,'#795237');stroke(u-3,v,u+d-3,v-48,3,'#a67746');
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'Bayou cypress, moss and sedges',map,side:T.DoubleSide,
    alphaTest:.44,vertexColors:true,roughness:.87,metalness:0,envMapIntensity:.53});
}

// The elevated bridge railing runs across the canal. Its piles must
// terminate on either side of both the 6 m landing and lower walkway.
function bayouPileClear(x,z){
  return !(x>48.8&&x<55.2&&z>=38.8&&z<=47.3);
}

// Trace short, rippled reflections without redrawing the world. This plan
// texture stores distance to nearby round timbers and their height, tree
// crown height, and the height of land, decks and houses above the water.
// A deck is a thin plate with open space below it. Distant trees and
// moving actors are left to the environment probe.
function bayouReflectionPlan(T,layout,trees,waterY){
  const size=1024,extent=160,scale=size/extent,origin=-30,range=6,bytes=new Uint8Array(size*size*4);
  const pixel=v=>(v-origin)*scale;
  for(let i=0;i<bytes.length;i+=4)bytes[i]=255;
  function pole(x,z,w,h,crown=0){
    const cx=pixel(x),cz=pixel(z),d=scale*(range+w);
    const loX=Math.max(0,Math.floor(cx-d)),hiX=Math.min(size,Math.ceil(cx+d));
    const loZ=Math.max(0,Math.floor(cz-d)),hiZ=Math.min(size,Math.ceil(cz+d));
    for(let j=loZ;j<hiZ;j++)for(let i=loX;i<hiX;i++){
      const k=4*(j*size+i),rad=Math.sqrt((i+.5-cx)**2+(j+.5-cz)**2)/scale;
      const gap=Math.max(0,Math.round((rad-w)*255/range));
      if(gap<bytes[k]){bytes[k]=gap;bytes[k+1]=Math.min(255,Math.round(h*12));}
      if(rad<crown){
        const weight=h*(1-.33*(rad/crown)**2);
        bytes[k+2]=Math.max(bytes[k+2],Math.floor(weight*12));
      }
    }
  }
  for(const t of trees)pole(t.x,t.z,.57*t.scale,13*t.scale,t.variant===3?0:3.4*t.scale);
  for(const p of layout.pads)if(p.material!=='mud')for(let j=0;j<p.points.length;j++){
    const a=p.points[j],b=p.points[(j+1)%p.points.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/3.6);
    for(let k=0;k<n;k++)pole(a[0]+(b[0]-a[0])*k/n,a[2]+(b[2]-a[2])*k/n,.16,a[1]-waterY);
  }
  for(const {a,b,material} of layout.edges)if(material==='wood'||material==='timber'){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2.38);
    for(let k=0;k<=n;k+=2){
      const x=a[0]+(b[0]-a[0])*k/n,z=a[2]+(b[2]-a[2])*k/n;
      if(bayouPileClear(x,z))pole(x,z,.12,a[1]-waterY);
    }
  }
  // Upper bit marks solid ground and walls. In those cells the canopy
  // channel is free to encode the underside of a building on stilts.
  function polygon(points,solid,normal=[0,1,0],bottom=waterY){
    const px=points.map(p=>pixel(p[0])),pz=points.map(p=>pixel(p[2]));
    const loX=Math.max(0,Math.floor(Math.min(...px))),hiX=Math.min(size,Math.ceil(Math.max(...px)));
    const loZ=Math.max(0,Math.floor(Math.min(...pz))),hiZ=Math.min(size,Math.ceil(Math.max(...pz)));
    for(let j=loZ;j<hiZ;j++)for(let i=loX;i<hiX;i++){
      let inside=true;
      for(let m=0;m<points.length;m++){
        const next=(m+1)%points.length;
        if((px[next]-px[m])*(j+.5-pz[m])>(pz[next]-pz[m])*(i+.5-px[m])){inside=false;break;}
      }
      if(inside){
        const k=4*(j*size+i)+3;
        const y=points[0][1]-waterY-((i+.5-px[0])*normal[0]+(j+.5-pz[0])*normal[2])/(scale*normal[1]);
        const code=Math.min(127,Math.round(y*10))+(solid?128:0);
        if(y>0&&code>bytes[k]){
          bytes[k]=code;
          if(solid)bytes[k-1]=Math.max(0,Math.round((bottom-waterY)*10));
        }
      }
    }
  }
  for(const f of layout.faces)if(f.kind==='deck'||f.kind==='bank')polygon(f.points,f.material==='mud',f.normal);
  const slab=(x,z,X,Z,y,bottom)=>polygon([[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]],true,undefined,bottom);
  for(const b of layout.buildings)slab(b.x0,b.z0,b.x1,b.z1,b.eave,b.y-.28);
  for(const {kind,min,max} of layout.boxes)if(kind==='abutment')slab(min[0],min[2],max[0],max[2],max[1]);
  const map=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  map.magFilter=map.minFilter=T.NearestFilter;map.needsUpdate=true;
  return map;
}

function bayouBlackwater(T,layout,trees,waterY,clock,lattice,shadeMap){
  const climate=window.CZBayouClimate;
  const field=bayouReflectionPlan(T,layout,trees,waterY);
  const mat=new T.MeshStandardMaterial({name:'bayou-blackwater',color:0x276359,roughness:.23,metalness:.14,envMapIntensity:.60});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{byWaterTime:clock,byRain:{value:climate.weather==='rainstorm'?1:0},
      byLattice:{value:lattice},byOcclusion:{value:shadeMap},byPlan:{value:field},byDay:{value:climate.daylight}});
    s.vertexShader='varying vec3 byPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbyPoint=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying vec3 byPoint;uniform float byWaterTime,byRain,byDay;
      uniform sampler2D byLattice,byOcclusion,byPlan;
      float byNoise(vec2 p){return texture2D(byLattice,(p+.5)/128.).r;}
      // The first few centimetres around each post stay in contact with
      // the reflection. Attenuate remote hits behind the low river mist.
      vec3 byTrace(vec3 dir,vec3 sky,float detail){
        float travel=.04;
        for(int i=0;i<14;i++){
          vec2 uv=(byPoint.xz+dir.xz*travel+30.)/160.;
          if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
          vec4 info=floor(textureLod(byPlan,uv,0.)*255.+.5);
          float gap=info.r*(6./255.),y=travel*dir.y;
          float crown=info.a>127.?0.:info.b/12.,deck=mod(info.a,128.)*.10;
          float base=info.a>127.?info.b*.1:deck-.47;
          bool wood=gap<.085&&y<info.g/12.;
          bool leaf=y>crown*.31&&y<crown;
          bool land=deck>0.&&y<=deck&&y>=base;
          if(land||leaf||wood){
            vec3 ink=wood?vec3(.064,.045,.028):leaf?vec3(.080,.119,.048):vec3(.120,.084,.047);
            float glint=.28+.82*detail+.32*sin(y*4.3);
            ink*=glint*(.12+byDay)*(1.-byRain*.45);
            return mix(ink,sky,.055+.68*smoothstep(5.,35.,travel));
          }
          float stepDist=gap;
          if(y>info.g/12.)stepDist=max(gap,1.3);
          if(base>y)stepDist=min(stepDist,(base-y)/max(.04,dir.y)+.1);
          travel+=clamp(stepDist,.16,3.7);
        }
        return sky;
      }
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 byWater=byPoint.xz;
        vec2 eddy=vec2(byNoise(byWater*.18),byNoise(byWater.yx*.24+52.7));
        float algae=byNoise(byWater*.14+eddy*1.4)+.21*byNoise(byWater*.57+eddy);
        float shade=texture2D(byOcclusion,(byWater+46.+eddy*.28)/192.).r;
        float speck=byNoise(byWater*29.);
        float duckweed=smoothstep(.80,.95,algae+speck*.34-shade*.22)*smoothstep(.58,.8,speck);
        diffuseColor.rgb*=mix(vec3(.46,.61,.64),vec3(.87,.94,.65),smoothstep(.25,.95,algae))*mix(.36,1.,shade);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.21,.045),duckweed);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float t=byWaterTime;
        vec2 rip=byWater*vec2(2.4,6.9)+eddy*1.7;
        float flow=byNoise(rip+vec2(.34,-.31)*t)-.5;
        float wave=byNoise(rip*2.3+vec2(-.62,.78)*t)-.5;
        float grit=byNoise(byWater*26.+vec2(t,.28*t))-.5;
        vec2 perturb=vec2(.045*wave+.034*flow,.081*flow+.063*wave)+vec2(.024,.042)*grit;
        if(byRain>.5){
          vec2 cell=byWater*2.14;
          float phase=byNoise(floor(cell));
          vec2 dr=fract(cell)-.5;
          float radius=length(dr)-.45*fract(t*1.21+phase);
          perturb+=dr*radius*10.*exp(-radius*radius*390.);
        }
        normal=normalize(normal+mat3(viewMatrix)*vec3(perturb.x,0.,perturb.y));`)
      .replace('#include <opaque_fragment>',`
        vec3 byView=normalize(cameraPosition-byPoint);
        vec3 byRefl=reflect(-byView,normalize(vec3(perturb.x,1.,perturb.y)));
        byRefl.y=max(.023,byRefl.y);
        vec3 bySky=reflectedLight.indirectSpecular+vec3(.018,.026,.026)*byDay;
        vec3 byImage=byTrace(byRefl,bySky,eddy.x+wave*.53);
        float byFresnel=.14+.86*pow(1.-clamp(byView.y,0.,1.),3.);
        vec3 bySurface=totalDiffuse+mix(bySky,byImage,.94)*(.64+.45*byFresnel)*mix(.22,1.,shade);
        outgoingLight=bySurface+reflectedLight.directSpecular*(1.-duckweed)*shade;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'bayou-blackwater-hd';
  const water=new T.Mesh(new T.PlaneGeometry(460,460),mat);
  water.rotation.x=-Math.PI/2;water.position.set(50,waterY,50);
  water.receiveShadow=true;water.name=mat.name;
  return water;
}

// Bald cypress bark breaks into long irregular scales. A 1.5 m repeat
// closes three times around a full trunk. The darker tide mark depends
// on the world elevation after each tree's instance transform.
function bayouCypressBark(T){
  const n=512,rand=bayouRandom(27971),field=Float32Array.from({length:256*256},rand);
  const texel=(x,y)=>field[(x&255)+((y&255)<<8)];
  const mix=(a,b,t)=>a+t*(b-a),clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=t=>t*t*(3-2*t);
  function noise(u,v,sx,sy){
    const x=(u-Math.floor(u))*sx,y=v*sy,i=x|0,j=y|0;
    const k=(i+1)%sx,l=(j+1)%sy,a=smooth(x-i);
    return mix(mix(texel(i,j),texel(k,j),a),mix(texel(i,l),texel(k,l),a),smooth(y-j));
  }
  const pigment=new Uint8ClampedArray(n*n*4),surface=new Uint8ClampedArray(n*n*4);
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    const u=x/n,v=y/n,fleck=rand()-.5;
    const broad=noise(u,v,5,6),coarse=noise(u,v,24,32),scab=noise(u,v,81,139);
    const s=u+.032*broad+.0055*coarse+.0018*scab;
    const plate=noise(s,v,38,7),fiber=noise(s,v,109,18),peel=noise(s,v,225,43);
    const shape=.57*plate+.24*fiber+.11*peel+.08*scab;
    const relief=smooth(clamp((shape-.24)*2.94)),fissure=clamp((.29-fiber)*5.);
    const growth=smooth(clamp((.43*broad+.23*coarse+.34*scab+.066*fleck-.55)*9));
    const tone=47+relief*54+plate*30+peel*31-27*fissure+fleck*30+(coarse-.5)*28;
    pigment[k]=tone-16*growth; pigment[k+1]=tone*.80+17*growth; pigment[k+2]=tone*.59+2*growth; pigment[k+3]=255;
    // Bump sampling uses red. Also use it as local occlusion in deep crevices.
    surface[k]=116+139*clamp(.62*relief+.25*shape+.12*peel+.075*fleck-.12*fissure+.05*growth);
    surface[k+1]=184+53*relief+12*growth;
    surface[k+2]=0;
    surface[k+3]=255;
  }
  function texture(bytes){
    const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat);
    map.repeat.set(1/1.5,1/3);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
    return map;
  }
  const map=texture(pigment),detail=texture(surface);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshStandardMaterial({map,roughnessMap:detail,aoMap:detail,bumpMap:detail,bumpScale:.009,
    roughness:1,vertexColors:true});
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying float byRoot;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 byBase=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        byBase=instanceMatrix*byBase;
      #endif
      byRoot=(modelMatrix*byBase).y+1.85;`);
    s.fragmentShader='varying float byRoot;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float wetRoot=1.-smoothstep(.02,.42+diffuseColor.r*1.23,byRoot);
        roughnessFactor=mix(roughnessFactor,.33,wetRoot);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.21,.31,.27),wetRoot);`);
  };
  mat.customProgramCacheKey=()=>'bayou-bark-hd';
  return mat;
}

export { bayouBlackwater, bayouCypressBark, bayouPileClear, bayouPlantAtlas };
