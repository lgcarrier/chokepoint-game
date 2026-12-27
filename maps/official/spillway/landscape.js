import { createChasmMesher } from '../../shared/chasm-art.js';
import { chasmMountainRelief, chasmTriplanarReliefShader } from '../../shared/chasm-environment.js';
import { createWhiteoutGranite, whiteoutGraniteShader } from '../whiteout/whiteout-rock.js';
import { buildWater, gates, chuteHeight } from './water.js';
import { woodland } from './woodland.js';

// Whiteout's 1k mineral tile supplies the close relief. Larger fractures use
// Chasm's mountain field, so adjacent ledges share the same bedding planes.
function canyonStone(G) {
  const rock=createWhiteoutGranite(G);
  const relief=chasmMountainRelief(G);
  rock.name='spillway-granite';
  rock.customProgramCacheKey=()=>'spillway-granite-shelves';
  rock.onBeforeCompile=s=>{
    s.uniforms.graniteTile={value:rock.userData.graniteTile};
    s.uniforms.mineralRelief={value:relief};
    s.vertexShader='varying vec3 rockP,rockN;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrockP=position;rockN=normal;');
    s.fragmentShader=whiteoutGraniteShader+chasmTriplanarReliefShader+`
      varying vec3 rockP,rockN;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 axis=normalize(rockN);
      vec3 blend=pow(abs(axis),vec3(4.));
      blend/=max(.001,blend.x+blend.y+blend.z);
      vec4 bed=strata(rockP*vec3(.038,.024,.038),blend);
      vec4 chips=strata(rockP*.084+vec3(.43,.71,.13),blend);
      GraniteSample sampleRock=whiteoutGraniteAt(rockP,blend);
      float fold=rockP.y+.18*rockP.x-.34*rockP.z;
      float split=abs(sin(dot(rockP,vec3(.67,.32,.59))+bed.w*4.2+.57*chips.w+.65*sin(fold*.58)));
      float cut=(1.-smoothstep(.008,.145,split))*smoothstep(.46,.75,chips.w);
      float quartz=.71*bed.w+.29*chips.w;
      vec3 stone=sampleRock.colour*mix(.24,1.08,smoothstep(.27,.82,quartz));
      stone*=mix(vec3(.73,.83,.94),vec3(1.09,.95,.78),smoothstep(.24,.86,bed.w));
      float grit=sampleRock.colour.r+.45*sampleRock.feldspar;
      // Inclined iron-bearing seams run across adjoining facets. Lower
      // ledges retain damp moss and a paler lichen fringe along the lip.
      float seam=abs(fract(fold*.20+.28*sin(fold*.06+rockP.x*.098)+.48*bed.w+.21*chips.w+.13*grit)-.5);
      float ferric=(1.-smoothstep(.015,.14,seam))*smoothstep(.38,.69,bed.w)*.76;
      stone*=mix(vec3(.86,.96,1.04),vec3(1.18,.80,.54),ferric);
      stone*=1.-.36*(1.-smoothstep(.006,.032,seam));
      float moss=smoothstep(.29,.78,axis.y+1.38*(bed.w-.54)+1.39*(chips.w-.53)-.57*grit);
      float grass=smoothstep(.33,.91,chips.w*.71+grit);
      vec3 turf=mix(vec3(.009,.019,.012),vec3(.099,.137,.037),grass);
      turf*=.27+smoothstep(.14,.72,bed.w-.6*grit);
      stone=mix(stone,turf,moss*.91)*(1.-.52*cut);
      stone+=vec3(.067,.075,.029)*4.*moss*(1.-moss)*smoothstep(.24,.46,grit);
      float shore=rockP.z<18. ? 10. : -12.;
      float spray=1.-smoothstep(shore,shore+2.1,rockP.y-chips.w*.74);
      float snow=smoothstep(66.,92.,rockP.y+axis.y*9.+bed.w*15.)*smoothstep(.26,.78,axis.y);
      diffuseColor.rgb=mix(stone*(1.-.68*spray),vec3(.38,.44,.50),snow);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.96,moss)-.43*spray;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 delta=(sampleRock.slope*.79+bed.xyz*.78+chips.xyz*.55);
      normal=normalize(normal-mat3(viewMatrix)*(delta-axis*dot(axis,delta))*faceDirection);
    `);
  };
  return rock;
}

// The inner edge is outside the play hull at every station. Its southern
// ends part around the tailrace. The opposing high points frame the lake.
const banks=[
  [18,191,27],[31,154,19],[37,132,9],[26,113,1],[12,107,3],
  [9,96,5],[6,77,16],[8,55,22],[3,33,31],[2,17,29],
  [-6,-5,37],[6,-27,31],[13,-42,23],[30,-68,30],[49,-46,45],
  [55,-15,42],[73,1,36],[92,8,39],[101,16,37],[101,36,49],
  [98,55,44],[96,65,39],[85,70,26],[79,82,19],[86,106,27],
  [95,121,30],[89,159,22],[105,184,29]
];

// One branch in side elevation. Drawing each pendant spray of needles
// into the tile preserves the open silhouette even at card-sized mipmaps.
function spruceBoughs(T) {
  const tile=document.createElement('canvas');
  tile.width=512;tile.height=384;
  const ctx=tile.getContext('2d');
  let seed=6924;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function twig(x,y,u,v,width,tint){
    ctx.lineWidth=width;ctx.strokeStyle=tint;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  const stem=t=>96+62*Math.sin(t*2.56)+19*t;
  for(let j=0;j<32;j++){
    const t=j/32;
    twig(t*480,stem(t),(t+1/32)*480,stem(t+1/32),9*(1-t)+1,'#554832');
  }
  for(let j=0;j<49;j++){
    const t=.09+.87*random(),x=t*480,y=stem(t);
    const up=j%3===0,slant=up?-1:1;
    const span=(.34+.66*Math.sin(t*2.9))*(.34+.63*random());
    const dx=(490-x)*span*.44,dy=slant*span*(up?125:202);
    const bend=18*random(),tint=up?'#486438':'#35472f';
    const p=u=>[x+u*dx+bend*Math.sin(u*3),y+dy*u];
    const pigment=up?80:41+Math.floor(34*random());
    for(let k=0;k<11;k++){
      const a=p(k/11),b=p((k+1)/11);
      twig(...a,...b,5,tint);
      for(const side of [-1,1]){
        const px=a[0]+side*span*(16+random()*37),py=a[1]+slant*span*(18+random()*32);
        twig(...a,px,py,2.5,tint);
        for(let m=0;m<8;m++){
          const u=m/8,l=(1.1-u*.6)*span*(8+random()*16);
          const sx=a[0]+u*(px-a[0]),sy=a[1]+u*(py-a[1]);
          const g=Math.floor(pigment+random()*28);
          twig(sx,sy,sx+l*(random()*2-.74),sy+slant*l,2.7,`rgb(${g-13},${g},${g-22})`);
        }
      }
    }
  }
  const map=new T.CanvasTexture(tile);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'spillway-spruce',roughness:.95,
    vertexColors:true,map,alphaTest:.4,side:T.DoubleSide});
}

function spruce(draw,bark,needles,near){
  draw.lathe(bark,0,0,0,near?[[0,.132],[1,.093],[4,.059],[7,.009]]:[[0,.114],[7,.008]],near?7:5);
  const count=near?138:60;
  for(let i=0;i<count;i++){
    const t=i/count,angle=i*2.4,c=Math.cos(angle),s=Math.sin(angle);
    const length=(.18+1.3*Math.pow(1-t,.8))*(.89+.18*Math.sin(i*7.53)+.14*Math.cos(i*4.11));
    const base=1.26+t*5.76+.16*Math.sin(i*6.83);
    const tilt=.39*Math.sin(i*4.82);
    const point=(u,v)=>{
      const offset=length*(v-.75)*.63,run=length*u;
      const drop=run*(.21-.17*t+.19*Math.cos(i*7.32));
      return [run*c-s*offset*tilt,base+offset-drop,run*s+c*offset*tilt];
    };
    const shade=.71+.41*t+.2*Math.sin(i*7.35);
    draw.face(needles,[point(0,0),point(1,0),point(1,1),point(0,1)],
      [-s,.42,c],shade,[[0,0],[1,0],[1,1],[0,1]]);
  }
}

function canyon(G,root,kit) {
  const T=G.THREE,stone=canyonStone(G),draw=createChasmMesher(T,kit);
  const tau=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t;
  let seed=58307;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const candidates=[],surface=new Map(),exposures=[];
  let faces=draw;
  const cell=x=>Math.floor(x/8);
  const bin=(x,z)=>x+z*128;
  function triangle(a,b,c,hint,shade,plant=false) {
    faces.face(stone,[a,b,c],hint,shade);
    const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2];
    const det=dx*ez-ex*dz;
    if(Math.abs(det)<.0001)return;
    const f={a,dx,dz,ex,ez,dy:b[1]-a[1],ey:c[1]-a[1],det};
    for(let i=cell(Math.min(a[0],b[0],c[0]));i<=cell(Math.max(a[0],b[0],c[0]));i++){
      for(let j=cell(Math.min(a[2],b[2],c[2]));j<=cell(Math.max(a[2],b[2],c[2]));j++){
        const key=bin(i,j);
        if(!surface.has(key))surface.set(key,[]);
        surface.get(key).push(f);
      }
    }
    if(plant)candidates.push([(a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3]);
  }
  // The toe is broad and broken, the headwall steep. Tilt the bedding as
  // it turns the bends, and vary the setback of each wooded shelf.
  const profile=[[-17,0],[.09,1],[.18,2.5],[.26,3],[.28,6],[.41,7],[.47,7.3],
    [.5,10],[.53,12],[.69,13],[.74,14],[.76,17],[.91,18],[.97,19],[1,22],
    [.98,26],[.94,30],[.77,33],[-17,39]];
  let last,station=0;
  for(let i=1;i<banks.length;i++){
    const [ax,az,ay]=banks[i-1],[bx,bz,by]=banks[i],length=Math.hypot(bx-ax,bz-az);
    const nx=(bz-az)/length,nz=(ax-bx)/length,count=Math.ceil(length/1.85);
    for(let k=0;k<=count;k++,station++){
      const x=mix(ax,bx,k/count),z=mix(az,bz,k/count);
      const h=mix(ay,by,k/count)+2.3*Math.sin(station*.22)+rand()*1.65;
      const ring=profile.map(([f,d],j)=>{
        const turn=.31*station+.49*j;
        const offset=d+1.5*Math.cos(turn)+.95*Math.sin(turn*1.74)+rand()*.8;
        const lean=.71*Math.cos(turn*1.4)+rand()*.78;
        const y=f<0?f:-12+(h+12)*f+Math.sin(turn)*1.7+rand()*.82;
        return [x+nx*offset+nz*lean,y,z+nz*offset-nx*lean];
      });
      if(last)for(let j=1;j<ring.length;j++){
        const n=[-nx,.58,-nz],s=.63+rand()*.24;
        const plant=[2,4,7,8,11,14,15,16].includes(j);
        triangle(last[j-1],ring[j-1],ring[j],n,s,plant);
        triangle(last[j-1],ring[j],last[j],n,s,plant);
        if(j<15&&rand()<(plant ? .044 : .15))exposures.push(ring[j]);
      }
      last=ring;
    }
  }
  // The east tunnel is excavated from this shoulder. The exposed south face
  // ends against the generating station. The open cut in its north face
  // starts above the concrete portal and descends with the stair roof.
  let prior;
  for(let i=0;i<=12;i++){
    const z=18.14+i*1.275,west=70.24-.39*Math.max(0,i-7);
    const end=i===12;
    const row=[west,72,75,78,80,83,85.7,87.5,90,92,94.35,97,100,104,109,114].map((x,j)=>{
      const lip=14+(j===0?-.72:Math.min(1,j/6)*6.56);
      const h=lip+i*.5+Math.sin(i*1.28+j*.36)*1.6+rand()*2.88+Math.max(0,x-96)*.65;
      return [x,Math.max(Math.min(lip,19.65),h),z+(i&&!end?rand()*.8:0)];
    });
    if(prior){
      for(let j=1;j<row.length;j++){
        triangle(prior[j-1],prior[j],row[j],[0,1,0],.83,true);
        triangle(prior[j-1],row[j],row[j-1],[0,1,0],.92,true);
      }
      const a=prior[0],b=row[0];
      draw.face(stone,[a,b,[b[0],-14,b[2]],[a[0],-14,a[2]]],[-1,0,0]);
    }
    if(!i||end)for(let j=1;j<row.length;j++){
      const a=row[j-1],b=row[j];
      const low=j>=7&&j<=10?(end?5.75:19.24):-14;
      draw.face(stone,[a,b,[b[0],low,z],[a[0],low,z]],[0,0,end?1:-1]);
    }
    prior=row;
  }
  // Two successive ridges close the low passes and the downriver horizon.
  // Shared vertices soften the distant slopes. The broken granite walls
  // immediately beside the playable routes retain their fractured normals.
  const peaks=[],indices=[];
  for(let layer=0;layer<2;layer++){
    const base=peaks.length/3;
    for(let i=0;i<224;i++){
      const a=tau*i/224;
      // Set back the distant foothills at both ends of the valley so
      // their large facets cannot cut across the wooded banks at water level.
      const reach=Math.max(0,Math.abs(Math.sin(a))-.56)**2;
      const peak=38+layer*21+11*Math.sin(4*a+layer)+6*Math.sin(8*a)+2*Math.cos(17*a+layer)
        +3.8*Math.sin(13*a+.78*layer)+1.6*Math.sin(39*a+layer)+.93*Math.sin(82*a);
      for(let j=0;j<12;j++){
        const r=85+layer*46+j*6+8*Math.sin(a*4+layer)+(layer?60:206)*reach;
        const y=-16+(peak+16+Math.sin(a*23+j*.51)*2.1+Math.cos(a*51-j*.16)*1.3)*Math.sin(j*.142);
        peaks.push(55+Math.cos(a)*r,y,55+Math.sin(a)*r);
        if(j===11)continue;
        const p=base+i*12+j,q=base+((i+1)%224)*12+j;
        indices.push(p,q,q+1,p,q+1,p+1);
      }
    }
  }
  const ridge=new T.BufferGeometry();
  ridge.setAttribute('position',new T.Float32BufferAttribute(peaks,3));
  ridge.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(peaks.length).fill(1),3));
  ridge.setIndex(indices);
  ridge.computeVertexNormals();
  const mountains=new T.Mesh(ridge,stone);
  mountains.name='spillway-distant-ridges';
  mountains.receiveShadow=true;
  root.add(mountains);
  // Broken granite shares one shadow-casting batch. The lower rim is
  // embedded in its host face. A second, skewed fracture plane cuts a
  // sloping shoulder across the weathered cap.
  const spurs=createChasmMesher(T,kit);
  function crag(x,y,z,w,h,d,small=false,fit=p=>p){
    faces=x>-5&&x<105&&z>-5&&z<112?spurs:draw;
    const n=small?5:8,phase=tau*rand(),lean=rand()*.42-.21;
    const tint=.67+rand()*.38,lip=.48+rand()*.34;
    const edge=Array.from({length:n},(_,j)=>{
      const a=j*tau/n+phase,r=.72+rand()*.28;
      return [Math.cos(a)*r,Math.sin(a)*r];
    });
    const layers=small?[[.96,0],[.68,1]]:[[.96,0],[1,.23],[.91,lip],[.61,1]];
    let last;
    for(const [radius,t] of layers){
      const row=edge.map(([u,v])=>{
        const r=radius*(.81+.24*rand());
        const tilt=(.2*rand()-.1+u*.115-v*.082)*Math.min(h,Math.max(w,d));
        return fit([x+w*(u*r+lean*t),y-h*(1-t)+tilt,z+d*(v*r-lean*t*.6)]);
      });
      if(last)for(let j=0;j<n;j++){
        const k=(j+1)%n,hint=[edge[j][0],.18,edge[j][1]];
        const tone=tint*(.55+.51*t);
        triangle(last[j],last[k],row[k],hint,tone*.94);
        triangle(last[j],row[k],row[j],hint,tone);
      }
      last=row;
    }
    const top=fit([x+w*lean,y+h*.016,z-d*lean*.6]);
    for(let j=0;j<n;j++)triangle(top,last[j],last[(j+1)%n],[0,1,0],tint,!small);
  }
  // Crags break through the long faces above treeline and form eroded
  // islands in the reservoir. Keep the shoreline outside the fenced decks.
  for(const [x,y,z] of exposures){
    const r=1.5+rand()*3.8;
    if(x+r*1.4>5.6&&x-r*1.4<96.6&&z+r*1.4>1&&z-r*1.4<108)continue;
    crag(x,y+r*.37,z,r,.92*r+rand()*r,r*(.65+rand()*.47));
  }
  // Footings of the generating hall, stair tunnel, west abutment and
  // road cut. The highest visible lip sits below the corresponding slab.
  const ledges=[
    [67,-2.1,59,6,13,7],[72,-1.1,62,8,14,7],[78,-1,64,9,14,7],
    [84,-.9,61,10,14,11],[91,-.8,63,11,14,13],[99,1,68,16,17,14],
    [68,-3.9,51,8,12,10],[67,-2,39,5,14,9],[64,2,35,3,17,8],
    [68,10,33,4,22,6],[72,13,31,4,20,4],[77,15,30,6,23,5],
    [83,15,30,4,21,5],[97,17,32,3,20,6],[101,21,42,4,26,13],
    [100,14,55,4,24,11],[104,16,63,6,26,12],[96,11,73,10,24,8],
    [88,4,72,8,17,8],[78,-5,71,10,11,9],[71,-6,66,8,10,9],
    [89,1,80,14,17,9],[84,3,91,10,18,12],[89,7,99,14,21,11],
    [77,-6,95,9,10,12],[92,4,111,15,20,12],[85,-5,119,12,11,15],
    [2,18,28,3,29,12],[1,17,41,4,23,11],[6,9,50,5,23,6],
    [4,12,59,6,26,9],[6,6,68,3,20,8],[4,1,76,4,15,8],
    [5,-1,85,6,14,9],[9,-2,94,6,13,9],[21,-4,107,9,11,7],
    [26,-5,76,5,10,8],[32,-7,81,7,9,6],[40,-9,88,7,7,5],
    [1,14,15,5,15,10],[9,11,17,9,14,4],[1,12,3,8,14,11],
    [46,12,6,4,9,11],[67,13,-2,14,14,8],[83,16,2,12,12,6]
  ];
  for(const p of ledges){
    const [x,y,z]=p;
    crag(...p,false,([u,v,w])=>{
      if(x>60&&z>=30) {
        if(y<0)v=Math.min(v,-1.64);
        else if(z<=33)w=Math.min(w,33.5);
        else if(x<68)u=Math.min(u,67.55);
        else if(x>96&&z<66)u=Math.max(u,96.55);
        else w=Math.max(w,65.35);
      }
      return [u,v,w];
    });
  }
  // The cliff cut rises above the penstock roof but never occludes the
  // two apertures in the stair tunnel or the barrel roof of the hall.
  for(const [x,y,z,w,h,d] of [[71,19,30,3,9,4],[74,21,30,4,9,4],[77,23,30,3,8,4],
    [82,25,30,6,8,5],[87,24,29,4,6,5],[92,27,28,4,7,6],[99,29,30,8,8,11]]) {
    crag(x,y,z,w,h,d,false,([u,v,w])=>[Math.max(68.3,u),Math.max(v,x>77?17:10),Math.min(32.94,w)]);
  }
  faces=spurs;
  // Unbroken sloping bedrock under both sides of the access road. The
  // outer cut runs below the asphalt lip and disappears into the hillside.
  function roadCut(stations,side){
    let prev;
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      const count=Math.ceil((b[2]-a[2])/1.2);
      for(let j=i>1?1:0;j<=count;j++){
        const [x,y,z]=a.map((value,k)=>mix(value,b[k],j/count));
        const reach=side<0?x+5:9+Math.sin(z*.35)*1.72;
        const row=Array.from({length:10},(_,k)=>{
          let h=y-.37;
          if(k>0)h+=Math.sin(z*.52+k*.47)*.38+rand()*.69;
          if(side<0)h+=Math.max(0,k-3)*.82;
          else h-=k<6?k*.23:(k-5)*1.55;
          const offset=k===0?-.19:reach*(k+rand()*.5)/9;
          return [x+side*offset,h,z];
        });
        if(prev)for(let k=1;k<row.length;k++){
          const n=[side*.2,1,0];
          triangle(prev[k-1],prev[k],row[k],n,.78,true);
          triangle(prev[k-1],row[k],row[k-1],n,.89,true);
        }
        prev=row;
      }
    }
  }
  roadCut([[12,12,44],[12,4,54],[12,4,62],[10,1,68],[9.5,-1.5,73],
    [10,-4,78],[12,-6,83],[16,-8,88],[16,-8,98],[25,-8,99],[30,-8,106]],-1);
  roadCut([[20,1,68],[19.5,-1.5,73],[20,-4,78],[22,-6,83],[26,-8,88]],1);
  // Rockfall below the generating station and along the waterline.
  for(const [x,y,z,n] of [[64,-8,65,9],[69,-10,69,12],[75,-9,75,18],
    [72,-11,82,13],[69,-10,91,12],[20,11,-39,14],[9,11,-20,12],[6,11,4,9]]){
    for(let i=0;i<n;i++){
      const r=.6+rand()*2.25;
      crag(x+rand()*7-3,y+rand()*2.6-1.4,z+rand()*8-4,r*1.4,r*1.5+4,r,r<1.5);
    }
  }
  // Finer debris follows the actual displaced surfaces. Scatter in
  // concentrated fans below the exposed ledges rather than a uniform grid.
  const fans=[...ledges,...exposures.map(([x,y,z])=>[x,y,z,3,2,4])];
  for(const [x,,z,w,,d] of fans){
    const close=x>0&&x<102&&z>0&&z<111;
    for(let k=0;k<(close?10:1);k++){
      const u=x+(rand()-.5)*w*2,v=z+(rand()-.5)*d*2;
      const y=heightAt(u,v);
      if(!Number.isFinite(y)||y<(v<18?9:-13))continue;
      const r=.17+Math.pow(rand(),2)*(close?1.85:1.1);
      if(!outsideDeck(u,v,r*1.4,y))continue;
      crag(u,y+r*.52,v,r,r*1.7,r*(.59+rand()*.52),r<.88);
    }
  }
  function outsideDeck(x,z,r,y) {
    if(z+r<1||z-r>107||x+r<5.6||x-r>96.6)return true;
    if(x-r>63&&z-r>65.4||x-r>71&&z-r>19&&z+r<32.8&&y>20)return true;
    if(z-r>45&&x+r<9||z-r>85&&x+r<12)return true;
    if(z-r>63&&z+r<85&&x-r>24&&x+r<30)return true;
    return false;
  }
  // Interrupt the straight far shore behind the reservoir with two wooded
  // spurs. Root the trees on the final crowns using the same height survey.
  const priorSeed=seed, firstSpur=candidates.length;
  for(const [x,y,z,w,h,d] of [[19,17,-49,10,17,8],[24,24,-57,7,24,8],
    [33,19,-60,8,20,7],[43,23,-48,7,24,8],[47,28,-52,11,24,9],[39,14,-40,7,12,8]]){
    crag(x,y,z,w,h,d);
    for(let i=0;i<12;i++){
      const u=x+(rand()-.5)*w*1.7,v=z+(rand()-.5)*d*1.6;
      crag(u,10.4+rand()*4.4,v,1+rand()*2,7,1+rand()*3);
    }
  }
  const shore=candidates.splice(firstSpur);
  seed=priorSeed;
  // These distant silhouettes extend past the playable shadow frustum.
  const cliffs=new T.Group();
  draw.build(cliffs);
  for(const part of cliffs.children){ part.castShadow=false;part.name='spillway-canyon-wall'; }
  root.add(cliffs);
  const outcrops=new T.Group();
  spurs.build(outcrops);
  for(const part of outcrops.children)part.name='spillway-granite-shelves';
  root.add(outcrops);

  // Test actual triangulated shelves and talus at the root and the crown.
  function heightAt(x,z) {
    let y=-Infinity;
    for(const t of surface.get(bin(cell(x),cell(z)))??[]){
      const dx=x-t.a[0],dz=z-t.a[2];
      const u=(dx*t.ez-dz*t.ex)/t.det;
      if(u<0||u>1)continue;
      const v=(t.dx*dz-t.dz*dx)/t.det;
      if(v>=0&&u+v<=1)y=Math.max(y,t.a[1]+u*t.dy+v*t.ey);
    }
    return y;
  }
  const trees=[],density=G.quality?.foliageDensity??1;
  // Keep the entire shoreline represented when a lower preset or the
  // fixed branch budget thins the forest.
  for(let i=candidates.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
  }
  let close=0;
  for(const [x,z] of candidates){
    const y=heightAt(x,z);
    if(!Number.isFinite(y)||y<(z<18?10.4:-11.6))continue;
    const h=2.25+Math.pow(rand(),1.4)*8.4,r=h*.185;
    const clearance=h*.35;
    if(!outsideDeck(x,z,clearance,y))continue;
    if(x+clearance>65&&x-clearance<98&&z+clearance>32&&z-clearance<66)continue;
    if(x+clearance>44&&x-clearance<72&&z+clearance>0&&z-clearance<10)continue;
    if(y<(z<18?12.7:-8.6))continue;
    if(trees.some(p=>Math.hypot(p.x-x,p.z-z)<r+p.h*.153))continue;
    if([[r,0],[-r,0],[0,r],[0,-r]].some(([u,v])=>heightAt(x+u,z+v)>y+.24*h))continue;
    const near=x>0&&x<99&&z>0&&z<104&&close<44*density;
    if(near)close++;
    trees.push({x,y,z,h,angle:tau*rand(),near,span:h/(5.5+rand()*1.5),t:.58+rand()*.52});
    if(trees.length>=420*density)break;
  }
  const needles=spruceBoughs(T),bark=new T.MeshStandardMaterial({
    name:'spillway-bark',color:0x5e5042,roughness:.92,vertexColors:true});
  const pose=new T.Object3D();
  for(const near of [false,true]){
    const list=trees.filter(t=>t.near===near);
    if(!list.length)continue;
    const proto=createChasmMesher(T,kit),group=new T.Group();
    spruce(proto,bark,needles,near);
    proto.build(group);
    for(const part of group.children){
      const inst=new T.InstancedMesh(part.geometry,part.material,list.length);
      inst.name='spillway-'+(near?'near-':'far-')+part.material.name;
      list.forEach(({x,y,z,h,angle,span,t},i)=>{
        pose.position.set(x,y-.23,z);
        pose.scale.set(span,h/7,span);
        pose.rotation.y=angle;
        pose.updateMatrix();
        inst.setMatrixAt(i,pose.matrix);
        inst.setColorAt(i,new T.Color(t*.95,t,t*.89));
      });
      inst.receiveShadow=true;
      inst.castShadow=near;
      inst.computeBoundingSphere();
      root.add(inst);
    }
  }
  // Mix grounded saplings from the new bays into the existing budget.
  for(let i=0;i<shore.length;i+=4)candidates.splice(i*2,0,shore[i]);
  woodland(T,root,{trees,candidates,heightAt,outsideDeck,density});
}

function damFace(kit,{box,face,beam}) {
  const {wall,concrete,dark,steel,black,trim}=kit;
  // Splayed toe of the abutments and the high water cut-off on the west.
  box(wall,-5,-14,17.5,6,11.81,21);
  box(wall,30,-14,26,30.55,11.72,44);
  // The flight is a real 60 cm slab. Run the web up to its underside,
  // recessed behind the fascia and separated from the easternmost chute.
  const web=x=>[[x,13.4,26],[x,3.4,45],[x,-14,45],[x,-14,26]];
  const left=web(56.16),right=web(61.84);
  face(wall,left,[-1,0,0]);face(wall,right,[1,0,0]);
  face(wall,[left[1],right[1],right[2],left[2]],[0,0,1]);
  for(const x of [56.16,61.84]){
    const points=web(x);
    beam(concrete,points[0],points[1],.12);
    for(const z of [30,35,40,44.6])box(concrete,x-.10,-14,z,x+.10,13.4-10*(z-25.67)/19,z+.33);
  }
  for(const [x,X,z,Z,h] of [[22.1,30.52,44,48.5,11.82],[62.18,69.8,26,39,13.67]]){
    const at=u=>[[u,h,z],[u,h,z+.36],[u,8.02,z+.69],[u,-4,Z-2.1],[u,-12,Z],[u,-14,z]];
    const a=at(x),b=at(X);
    for(let j=1;j<a.length;j++)face(wall,[a[j-1],a[j],b[j],b[j-1]],[0,1,1]);
    face(concrete,a,[-1,0,0]);
    face(concrete,b,[1,0,0]);
    for(let u=x+.34;u<X;u+=2.33){
      const p=at(u);
      for(let j=2;j<p.length-1;j++)beam(concrete,p[j-1],p[j],.105);
    }
  }
  // The westernmost arch is below the sloping end of the roadway.
  const crest=x=>14-Math.max(0,38-x)*.25;
  for(const x of gates){
    // Segmental arch over recessed sector gate and steel vertical guides.
    const soffit=t=>[x+3.24*t,crest(x+3.24*t)-2.05+1.17*Math.sqrt(Math.max(0,1-t*t)),27.41];
    const back=([u,v])=>[u,v,26.02];
    const cap=([u])=>[u,crest(u)-.39,27.41];
    for(let j=0;j<16;j++){
      const a=soffit(-1+j/8),b=soffit(-1+(j+1)/8);
      face(wall,[a,b,cap(b),cap(a)],[0,0,1]);
      face(concrete,[cap(a),back(cap(a)),back(cap(b)),cap(b)],[0,1,0]);
      face(concrete,[a,back(a),back(b),b],[0,-1,0],.68);
      beam(concrete,a,b,.097);
    }
    beam(concrete,cap([x-3.29]),cap([x+3.29]),.108);
    const top=crest(x-3.38)-.4;
    box(black,x-3.38,9,25.95,x+3.38,top,26.085);
    box(dark,x-3.18,9.95,26.08,x+3.18,top-.01,26.14);
    for(let y=10;y<top-.08;y+=.53)box(steel,x-3.14,y,26.13,x+3.14,y+.08,26.27);
    for(let i=-2;i<=2;i++)box(dark,x+i*1.34-.075,9.94,26.24,x+i*1.34+.075,top,26.39);
    for(const s of [-1,1])box(steel,x+3.1*s-.084,8.36,26.09,x+3.1*s+.084,top,26.61);
  }
  // All three outlet chutes use the same weir profile as the moving water.
  // Continue below pool level so no open end is visible from the apron.
  const stations=Array.from({length:36},(_,i)=>26+i*1.25);
  for(const x of [31,39,47,55]){
    const h=crest(x-.86)-.35;
    box(wall,x-.76,7.3,25.94,x+.76,h,27.58);
    box(concrete,x-.86,h-.31,26.32,x+.86,h+.05,27.73);
    box(dark,x-.16,10.72,27.56,x+.16,h-.7,27.61);
  }
  for(let j=1;j<stations.length;j++){
    const z=stations[j-1],Z=stations[j];
    function strip(x,X,h,H,material) {
      const top=(x,z)=>[x,chuteHeight(z)+h,z],foot=(x,z)=>[x,H===null?-16:chuteHeight(z)+H,z];
      face(material,[top(x,z),top(x,Z),top(X,Z),top(X,z)],[0,1,0]);
      for(const u of [x,X])
        face(material,[top(u,z),foot(u,z),foot(u,Z),top(u,Z)],[u===x?-1:1,0,0],.83);
    }
    strip(31,55,-.48,null,wall);
    for(const x of [31,39,47,55]){
      strip(x-.63,x+.63,.88,-4.65,wall);
      strip(x-.68,x+.68,.99,.85,concrete);
    }
    // Continue the same 35 cm dark datum along both wet faces of each chute.
    for(const x of gates)for(const sign of [-1,1]){
      const edge=(v,h)=>[x+sign*3.362,chuteHeight(v)+h,v];
      face(trim,[edge(z,0),edge(z,.35),edge(Z,.35),edge(Z,0)],[-sign,0,0]);
    }
  }
}

export function buildLandscape(G,root,kit,mesh) {
  const group=new G.THREE.Group();
  group.name='spillway-canyon';
  root.add(group);
  damFace(kit,mesh);
  canyon(G,group,kit);
  return buildWater(G,group);
}
