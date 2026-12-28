// Coordinates here run along and out from the shipping channel. Distances are
// from the centreline, heights from the river. The scenery, its reflection
// chart and the glimmer of the beacon all travel at the same speed.
const period=672,quay=208,lightX=59,lightZ=132;
export const bankProjection=`
  const float period=${period}., quay=${quay}.;
  const vec2 beacon=vec2(${lightX}.,${lightZ}.);
  float riverMile(float t){return mod(t*.82,period);}
  float visibility(float x){return 1.-smoothstep(310.,510.,abs(x-55.));}
`;

export function ferryBanks(T,uniforms,waterline,winter){
  const positions=[],colors=[],indices=[];
  const samples=1024,profile=new Uint8Array(samples*4);
  let seed=1557;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tint=([r,g,b,a],s)=>[r*s,g*s,b*s,a];
  const slate=[.044,.067,.093,.87],pine=[.022,.067,.055,.78],ivory=[.74,.704,.575,.91];
  const red=[.54,.047,.019,.94],ochre=[.61,.32,.097,.82],seaGreen=[.082,.21,.198,.84];
  const snow=[.79,.864,.91,.83],stone=[.136,.135,.116,.87],iron=[.024,.029,.037,.92];
  // The last component stores atmospheric contrast. Values above 1 are
  // emissive windows, pier lamps and the brighter lantern room at the point.
  const lamp=[1.7,.75,.23,1.1],lit=uniforms.day.value<.85;
  for(const side of [-1,1]){
    const centre=side<0?108:448;
    // A pair of height/light channels per bank. This small skyline proxy
    // breaks up on wind chop without a second pass over the entire scene.
    function reflect(x,w,h,light=0){
      const u=samples/period;
      for(let i=Math.floor((x-w*.5)*u);i<=Math.floor((x+w*.5)*u);i++){
        const j=((i+samples)%samples)*4+(side<0?0:2);
        profile[j]=Math.max(profile[j],Math.round(4*h));
        profile[j+1]=Math.max(profile[j+1],Math.round(255*light));
      }
    }
    function face(color,...points){
      const first=positions.length/3;
      for(const [x,y,z] of points){
        positions.push(x,y+waterline,side*z);
        colors.push(...color);
      }
      for(let i=2;i<points.length;i++)indices.push(first,first+i-1,first+i);
    }
    const wall=(color,x,y,z,w,h)=>face(color,[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]);
    function box(color,x,y,z,w,h,d){
      wall(color,x,y,z,w,h);
      for(const X of [x,x+w])face(tint(color,X===x?.74:.52),
        [X,y,z],[X,y,z+d],[X,y+h,z+d],[X,y+h,z]);
      face(tint(color,1.15),[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]);
    }
    function spruce(x,y,z,h,w){
      const c=tint(pine,.38+rand()*.94),lean=(rand()-.5)*w*.46;
      const frost=tint(snow,.44+rand()*.27);
      for(let j=0;j<4;j++){
        const r=w*(1-.182*j),u=x+lean*j*.25,v=y+.191*j*h;
        const depth=z-.17*j;
        face(winter&&j>1?frost:c,[u-r,v,depth],[u+lean*.26,v+.43*h,depth],[u+r,v+.23,depth]);
      }
    }
    // Ridges have independent relief, folds and shadow colours. Their
    // cross-sections meet exactly at the repeat, including the snow line.
    const phase=rand()*6;
    for(const [distance,mean,relief,contrast] of [[460,61,21,.34],[331,31,13,.53],[251,13,7,.72]]){
      const height=x=>{
        const t=x*2*Math.PI/period;
        return mean+relief*(Math.sin(t*2+phase+distance)+.53*Math.sin(t*5+distance)+
          .28*Math.sin(t*9+phase)+.13*Math.sin(t*19+distance)+.064*Math.sin(t*47+phase));
      };
      const near=distance===251,step=near?4:7;
      const ridge=near?pine:[.071,.129,.161,contrast];
      const point=x=>[x,height(x),distance+Math.sin(x*2*Math.PI/period*4+phase)*8];
      let a=point(0);
      for(let i=step;i<=period;i+=step){
        const b=point(i),shade=.96+(b[1]-a[1])*.04;
        const color=tint(ridge,shade);
        const foot=([x,y,z])=>[x,-2,z-(near?23:48)];
        if(near){
          face(color,a,b,foot(b),foot(a));
          // Interleaved conifers vary in silhouette, size and density.
          for(const offset of [0,2]){
            const x=i-offset,h=4+rand()*8,y=height(x)-2.7,w=1.34+rand()*2.3;
            spruce(x,y,point(x)[2]-.56-rand()*.84,h,w);
            reflect(x,w,y+h);
          }
          if(rand()>.17)spruce(i,2,224+rand()*9,5+rand()*12,1.7+rand()*2.6);
        }else{
          const fold=([x,y,z])=>[x-3,y*(.68+.10*Math.cos(x*Math.PI/28)),z-13];
          const cap=winter&&Math.min(a[1],b[1])>42?tint([.65,.72,.84,contrast],shade):color;
          face(cap,a,b,fold(b),fold(a));
          face(tint(color,.62),fold(a),fold(b),foot(b),foot(a));
        }
        a=b;
      }
    }

    // Breakwater, tide line, scattered boulders and timber landing stages.
    const pier=quay-11;
    for(let x=0;x<period;x+=24){
      wall(stone,x,-2,quay,24,5);
      face(winter?snow:stone,[x,3,quay],[x+24,3,quay],[x+24,3,258],[x,3,258]);
    }
    function boulder(i,z,h){
      const crest=[i+1+rand()*4,h,z],start=[i-1,-1,z+3],end=[i+8,-1,z+3],tip=[i+6,h*.59,z-1.1];
      face(tint(stone,.5+rand()*.47),start,crest,tip,end);
      face(winter?snow:tint(stone,1.2),crest,[i,h-.35,z+4],[i+7,h-.53,z+4],tip);
      face(tint(stone,.5),start,[i,h-.35,z+4],crest);
      face(tint(stone,.62),end,[i+7,h-.53,z+4],tip);
    }
    for(let i=0;i<period;i+=5.25)boulder(i,quay-2-rand()*4,1.6+rand()*2.25);
    for(const x of [centre-62,centre+56]){
      box(slate,x,2,pier,30,1,12);
      for(let i=0;i<=28;i+=4){
        wall(iron,x+i,-1,pier-.3,.59,4.4);
        if(i%12===0){
          wall(iron,x+i,3,pier,.29,4.3);
          wall(lit?lamp:ivory,x+i-.34,7,pier-.3,1,.57);
          reflect(x+i,1,7,.68);
        }
      }
    }
    function cottage(x,z,w,h,color,roof,church=false){
      const d=w*.69,eaves=h+3,peak=eaves+.28*w;
      color=tint(color,.78);
      box(color,x,2.9,z,w,h+.1,d);
      wall(tint(color,.41),x,2.9,z-.16,w,.56);
      wall(tint(color,.49),x,eaves-.68,z-.16,w,.68);
      wall(iron,x-.48,eaves-.25,z-.55,w+.96,.25);
      for(const X of [x,x+w])face(tint(color,.83),[X,eaves,z],[X,peak,z+d/2],[X,eaves,z+d]);
      for(const Z of [z-.55,z+d+.55])face(Z<z?roof:tint(roof,.57),
        [x-.45,eaves,Z],[x+w+.45,eaves,Z],[x+w+.45,peak,z+d/2],[x-.45,peak,z+d/2]);
      reflect(x+w/2,w,peak);
      if(church)return;
      box(stone,x+w*.72,peak-.8,z+d*.51,.83,2.4,.81);
      wall(iron,x+w*.47,3,z-.37,1.47,2.64);
      box(roof,x+w*.47-.43,5.58,z-1.33,2.29,.24,1.41);
      for(const dx of [.19,.79]){
        const X=x+w*dx;
        for(let j=0;j<(h>5.6?2:1);j++){
          const on=rand()>.45&&lit;
          const y=4+j*2.3;
          wall(ivory,X-.94,y-.19,z-.31,1.88,1.93);
          wall(on?lamp:iron,X-.68,y,z-.56,1.36,1.56);
          if(on&&z>190)reflect(X,1.5,peak,.44);
        }
      }
    }
    // Clapboard hamlets with coloured standing-seam roofs. Leave the church
    // a clear waterfront frontage and a working wharf on either side.
    const paints=[tint(red,.59),ivory,seaGreen,ochre,ivory];
    for(let x=centre-106;x<centre+103;){
      const w=7+rand()*6,h=4.1+rand()*3.3;
      if(side>0||x>centre+21||x+w<centre-18){
        const roof=rand()>.7?tint(red,.51):slate;
        cottage(x,quay+3+rand()*15,w,h,paints[Math.floor(rand()*paints.length)],winter?snow:roof);
      }
      x+=w+1+rand()*3.9;
    }
    for(const shift of [-81,-74,-51,-28,26,68,71,96]){
      const x=centre+shift;
      spruce(x,3,quay+1.4,7+3*Math.cos(shift),2.24);
      spruce(x-2.4,3,quay+1.9,5.8,1.8);
    }
    // Tapered octagons construct both the bell tower and the lighthouse.
    function tower(x,z,sections){
      for(let i=1;i<sections.length;i++){
        const [a,r]=sections[i-1],[b,R,material]=sections[i];
        const vertex=(n,h,r)=>[x+r*Math.cos(n*Math.PI/4),h,z+r*Math.sin(n*Math.PI/4)];
        for(let j=0;j<8;j++){
          const l=.73-.27*Math.cos((j+.5)*Math.PI/4);
          const top=vertex(j+1,b,R);
          face(tint(material,l),vertex(j,a,r),vertex(j+1,a,r),top,vertex(j,b,R));
        }
      }
    }
    if(side<0){
      const x=centre,z=quay+6,r=winter?snow:seaGreen;
      cottage(x-15,z,32,11,ivory,r,true);
      for(let i=-2;i<=2;i++){
        box(tint(ivory,.63),x+6*i-1.95,3,z-1.1,1.2,10.9,1.2);
        wall(lit?lamp:slate,x+6*i-.16,6,z-.43,2.1,5.5);
        wall(ivory,x+6*i+.77,6,z-.73,.26,5.56);
        wall(ivory,x+6*i-.17,9.45,z-.73,2.14,.27);
        face(slate,[x+6*i-.16,11.5,z-.43],[x+6*i+.89,12.55,z-.43],[x+6*i+1.94,11.5,z-.43]);
      }
      box(ivory,x-3.2,3,z-4.5,6.4,17,6);
      wall(iron,x-1.2,3,z-4.8,2.4,5.2);
      for(const y of [8.4,16.4,19.7])box(stone,x-3.59,y,z-5.1,7.18,.48,6.4);
      wall(lit?lamp:slate,x-1.37,11,z-4.91,2.74,3.41);
      for(let i=0;i<4;i++)wall(iron,x-3.1+i*1.95,24,z-4.83,.42,4.3);
      tower(x,z-1.5,[[20,5],[23,3,r],[24,3.5,ivory],[28,3.2,slate],[29,3.6,ivory],
        [32,2,r],[33,2.2,r],[42,.16,r]]);
      wall(iron,x-.18,41,z-1.5,.36,3.6);
      wall(iron,x-1.2,43.4,z-1.5,2.4,.31);
      reflect(x,5,40,lit?.52:0);

      // Fishing boat at anchor out in the channel. Loft the gunwale,
      // rubbing strake and bilge from the same rising bow stations.
      const boat=period-31,offshore=126;
      const stations=[[-10,2,0],[-8,3.06,0],[-1,3.14,.05],[5,2.88,.26],[8,1.82,.69],[11,0,1.07]];
      const bands=[[.78,-1],[1,.41],[1,1.9],[1.05,2.14],[1.05,2.38],[1,2.38],[1,2.65]];
      for(const s of [-1,1]){
        function section(i,j){
          const [u,w,curve]=stations[i],[scale,h]=bands[j];
          return [boat+u,h+curve,offshore+s*w*scale];
        }
        for(let i=1;i<stations.length;i++){
          for(const [j,c] of [slate,red,ivory,iron,iron,red].entries())
            face(c,section(i-1,j),section(i,j),section(i,j+1),section(i-1,j+1));
          face(slate,section(i-1,6),section(i,6),[boat+stations[i][0],2.5,offshore],
            [boat+stations[i-1][0],2.5,offshore]);
        }
      }
      face(red,...[[-2,-.5],[2,-.5],[2,2.65],[-2,2.65]].map(([v,h])=>[boat-10,h,offshore+v]));
      box(ivory,boat-.4,2.41,offshore-2.22,5.41,3.66,4.44);
      box(slate,boat-.77,6.07,offshore-2.57,6.19,.44,5.14);
      for(let i=0;i<3;i++)wall(lit?lamp:slate,boat+.02+1.66*i,4.42,offshore-2.35,1.26,1.25);
      for(const u of [-.47,5.09])for(let i=0;i<2;i++){
        const v=offshore-1.78+i*2.0;
        face(slate,[boat+u,4.4,v],[boat+u,4.4,v+1.6],[boat+u,5.68,v+1.6],[boat+u,5.68,v]);
      }
      box(ochre,boat+1.6,6.48,offshore-.19,.38,5.54,.38);
      box(iron,boat+.29,9.85,offshore-.21,3,.24,.42);
      box(lit?lamp:ivory,boat+1.52,12,offshore-.22,.54,.43,.44);
      box(iron,boat-1.6,2.5,offshore-.37,.74,4.81,.74);
      box(ochre,boat-6.56,2.5,offshore-1.87,2.93,1.51,3.74);
      for(const s of [-1,1]){
        const v=offshore+2.3*s;
        box(ochre,boat-8.2,2.51,v-.19,.38,5.8,.38);
        face(iron,[boat-8,8,v],[boat-8,8.18,v],[boat+1.8,10.49,offshore],[boat+1.8,10.3,offshore]);
      }
      box(ochre,boat-8.2,8.21,offshore-2.61,.38,.44,5.22);
    }else{
      const x=lightX,z=lightZ;
      // Granite shoal and a low keeper's cottage separate the light from
      // the far bank. The cap and skirt are joined all around the island.
      const core=[x,4.2,z],rim=[];
      for(let i=0;i<24;i++){
        const t=i*Math.PI/12,b=1+rand()*.17;
        rim.push([[x+Math.sin(t)*20,3.2+rand()*.66,z+Math.cos(t)*11],
          [x+Math.sin(t)*b*29,-1,z+Math.cos(t)*b*17]]);
      }
      for(let i=0;i<rim.length;i++){
        const [a,b]=rim[i],[c,d]=rim[(i+1)%rim.length];
        face(winter?snow:tint(stone,1.24),a,c,core);
        face(tint(stone,.43+rand()*.47),a,b,d,c);
      }
      for(let i=-25;i<24;i+=3)boulder(x+i-3,z-13+.014*i*i,2+2*rand());
      cottage(x-15,z-3,9,4.5,ivory,winter?snow:red);
      tower(x,z,[[3,5.3],[5.1,4.7,stone],[12,3.8,ivory],[17.2,3.2,red],[23.5,2.5,ivory],
        [24.6,3.6,red],[25.2,3.6,slate],[25.2,2.33,iron],[28.75,2.33,lit?[4.8,2.6,.8,1.1]:ivory],
        [29.1,3,slate],[31,.29,red],[32,.29,iron]]);
      for(let i=0;i<16;i++){
        const t=i*Math.PI/8;
        const rail=(a,h)=>[x+3.63*Math.cos(a),h,z+3.63*Math.sin(a)];
        face(iron,rail(t,25.1),rail(t+.043,25.1),rail(t+.043,26.55),rail(t,26.55));
        face(iron,rail(t,26.4),rail(t+Math.PI/8,26.4),rail(t+Math.PI/8,26.57),rail(t,26.57));
        if(i%2)continue;
        wall(iron,x+2.4*Math.cos(t)-.12,25,z+2.4*Math.sin(t),.24,4.1);
      }
      box(iron,x-.41,31,z-.41,.82,1.8,.82);
      box(iron,x-.11,32,z-.11,.22,1.9,.22);
      wall(slate,x-.66,6,z-4.8,1.32,2.5);
      wall(slate,x-.49,19,z-3.1,.98,1.82);
    }
  }
  const strip=new T.DataTexture(profile,samples,1);
  strip.name='ferry-reflected-shore';strip.needsUpdate=true;
  strip.wrapS=T.RepeatWrapping;strip.magFilter=T.LinearFilter;
  strip.generateMipmaps=true;strip.minFilter=T.LinearMipmapLinearFilter;
  uniforms.shore={value:strip};

  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('tint',new T.Float32BufferAttribute(colors,4));
  geo.setAttribute('tile',new T.InstancedBufferAttribute(new Float32Array([-1,0,1]),1));
  geo.instanceCount=3;
  geo.setIndex(indices);
  const mat=new T.ShaderMaterial({name:'ferry-banks',uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 tint;
      attribute float tile;
      uniform float clock,day,storm,sheet;
      uniform vec3 sky,horizon,key;
      varying vec4 bank;
      varying vec2 atlas;
      ${bankProjection}
      void main(){
        vec3 p=position;
        atlas=vec2(p.x+p.z*.43,p.y-p.z*.21);
        p.x+=55.+tile*period-riverMile(clock);
        p.z+=24.;
        vec2 ray=normalize(p.xz-cameraPosition.xz);
        float t=.5+.5*dot(ray,normalize(key.xz));
        vec3 fog=mix(sky,horizon,pow(max(0.,t),2.7));
        float weight=visibility(p.x)*(1.-.64*storm)*min(1.,tint.a);
        vec3 land=tint.rgb*(tint.a>1.?1.:(.064+.936*day));
        weight*=.91+.09*smoothstep(0.,20.,position.y);
        bank=vec4(mix(fog,land,weight)+sheet*vec3(.036,.061,.1),weight);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 bank;
      varying vec2 atlas;
      uniform sampler2D chop;
      void main(){
        // The shared seamless height field breaks up distant painted
        // facades, rock and forests at two scales without extra textures.
        float detail=texture2D(chop,atlas*.113).b-.5;
        float grain=texture2D(chop,atlas*.015).b-.5;
        gl_FragColor=vec4(bank.rgb*(1.+bank.a*(.21*detail+.23*grain)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const banks=new T.Mesh(geo,mat);
  banks.frustumCulled=false;
  banks.name='ferry-river-banks';
  return banks;
}
