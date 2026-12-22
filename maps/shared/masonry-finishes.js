
/* Masonry remaster. Continuous finishes use metres. Detail charts use native
 * UV registration with new procedural pigment, relief and surface response. */
const masonryFinishProfiles={
  // family, sRGB base pigment, physical repeat, bake size, seed
  lime:['lime',[201,174,136],5.6,256,101],
  'lime-repair':['lime',[190,160,124],5.6,128,127],
  'lime-ochre':['lime',[188,152,105],5.6,128,139],
  sandstone:['rock',[162,126,86],4.2,256,163],
  ashlar:['ashlar',[179,148,109],3.52,256,181],
  screed:['screed',[171,145,110],5.4,256,194],
  'screed-repair':['screed',[156,128,98],5.4,128,203],
  paving:['paving',[164,146,121],4.8,256,227],
  'packed-earth':['packed-earth',[166,138,103],4.8,256,251],
  'loose-sand':['loose-sand',[190,157,107],4.8,256,277],
  'dressed-block':['block',[171,145,110],2.8,256,193],
  soffit:['soffit',[185,164,131],3.8,256,293],
  'site-b':['site-b',[164,146,121],1,256,311],
  window:['window',[200,172,133],1,256,331],
  door:['door',[148,99,60],1,256,349],
  'door-oak':['door',[157,119,77],1,128,373],
  'door-teal':['door',[91,116,103],1,128,389],
  'door-leaf-oak':['door-leaf',[147,102,66],1,256,373],
  'door-leaf-edge':['door-leaf',[115,76,49],1,256,373],
  'crate-small':['crate',[143,109,66],1,128,401],
  'crate-large':['crate',[138,103,64],1,128,419],
  'crate-lid-small':['lid',[128,101,65],1,128,439],
  'crate-lid-large':['lid',[120,91,54],1,128,449],
  'military-case':['crate',[104,108,72],1,128,457],
  'military-case-reinforced':['crate',[89,97,65],1,128,479],
  'military-lid':['lid',[104,107,70],1,128,503],
  wood:['wood',[134,94,60],1.4,128,521],
  military:['wood',[145,152,101],1.4,128,541],
  metal:['metal',[82,75,63],1.6,128,557],
  lamp:['lamp',[211,183,122],.4,64,569],
  'lime-buff':['lime',[197,169,132],5.6,128,587],
  inscription:['inscription',[186,156,120],1,128,601],
  'pale-marker':['plain',[191,179,152],1,16,617],
  'dark-marker':['plain',[48,45,39],1,16,631]
};

const masonryChartFamilies = new Set(['site-b','window','door','door-leaf','crate','lid','inscription']);
const masonryWeatherFamilies = new Set(['lime','rock','ashlar']);

// Other environments reuse the original recipes. Only the Masonry
// adapter requests these larger bakes and their calibrated relief.
const masonryHdSizes={
  lime:512, sandstone:512, ashlar:512, screed:512, paving:512, 'packed-earth':512,
  'loose-sand':512, 'site-b':512, window:512, door:512, 'door-leaf-oak':512,
  'crate-small':256, 'crate-large':256, 'military-case':256, 'military-case-reinforced':256,
  wood:256, military:256
};
const masonryHdPigments={ashlar:[174,137,97],paving:[157,137,110],'site-b':[157,137,110],window:[201,174,136]};

function createMasonryFinish(T, kind, hd=false) {
  const [family,pigmentBase,period,resolution,seed]=masonryFinishProfiles[kind]||masonryFinishProfiles.lime;
  const base=hd && masonryHdPigments[kind] || pigmentBase;
  const size=hd && masonryHdSizes[kind] || resolution;
  const chart=masonryChartFamilies.has(family), weather=masonryWeatherFamilies.has(family);
  const pigment=new Uint8Array(size*size*4),normal=new Uint8Array(pigment.length);
  const orm=new Uint8Array(pigment.length),heights=new Float32Array(size*size);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix=(a,b,x)=>a+(b-a)*x;
  const wrap=(a,p)=>(a%p+p)%p;
  const hash=(x,y,salt)=>{
    let v=Math.imul(x+179,374761393)^Math.imul(y+307,668265263)^salt;
    v=Math.imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/4294967296;
  };
  function noise(u,v,w,h,salt) {
    const x=u*w,y=v*h,ix=Math.floor(x),iy=Math.floor(y);
    const x0=wrap(ix,w),x1=(x0+1)%w,y0=wrap(iy,h),y1=(y0+1)%h;
    return mix(mix(hash(x0,y0,salt),hash(x1,y0,salt),smooth(x-ix)),
      mix(hash(x0,y1,salt),hash(x1,y1,salt),smooth(x-ix)),smooth(y-iy));
  }
  function segment(u,v,ax,ay,bx,by) {
    const dx=bx-ax,dy=by-ay,t=clamp(((u-ax)*dx+(v-ay)*dy)/(dx*dx+dy*dy));
    return Math.hypot(u-ax-t*dx,v-ay-t*dy);
  }
  function boxGap(u,v,x0,x1,y0,y1) {
    return Math.min(u-x0,x1-u,v-y0,y1-v);
  }
  // Mottled mortar and wear masks share the same height and roughness layers.
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,i=y*size+x;
    const macro=noise(u,v,4,5,seed), patches=noise(u,v,11,13,seed+31),
      mineral=noise(u,v,41,39,seed+67),grit=noise(u,v,83,91,seed+97),grain=hash(x,y,seed+131);
    const sand=hd ? grit*.42+mineral*.32+grain*.26 : 0;
    const pits=hd?smooth((.285-sand)*12):0, flecks=hd?smooth((sand-.73)*11):0;
    const aggregate=(mineral-.5)*13+(grit-.5)*12+(grain-.5)*15-pits*27+flecks*16;
    let tone=hd ? (macro-.5)*20+(patches-.5)*13+aggregate
      : (macro-.5)*9+(patches-.5)*7+(mineral-.5)*4+(grain-.5)*2;
    let height=hd ? (grit-.5)*.002+(grain-.5)*.0013-pits*.0024 : (grit-.5)*.0013,rough=.86,ao=1,metal=0,color=base;

    if(family==='lime'||family==='rock'){
      const rock=family==='rock';
      const cloud=macro*.55+patches*.32+mineral*.13;
      const chips=smooth((cloud-(rock?.41:.57))*(rock?7:12));
      const pebbles=smooth((mineral*.6+grit*.4-.58)*8);
      const tool=noise(u,v,rock?9:5,rock?45:31,seed+139);
      const pores=smooth((.34-grit*.75-mineral*.25)*7);
      if(rock){
        const bedding=Math.sin(2*Math.PI*(v*7+(macro-.5)*.32));
        const erosion=smooth((bedding*.5+.5)*(.55+patches*.6)-.48);
        tone+=(tool-.5)*10-chips*7+pebbles*9-pores*5+erosion*9;
        height+=bedding*.010+erosion*.014;
        rough=.81+erosion*.12+grit*.05;
      }else if(!hd){
        tone=(macro-.5)*7+(patches-.5)*4+(tool-.5)*3-chips*3.5-pores*1.5;
        color=[base[0]+chips*2,base[1]-chips*2,base[2]-chips*4];
      }else{
        // Flaking limewash reveals a coarser, redder scratch coat.
        const wear=smooth((cloud*.76+grit*.13+grain*.11-.625)*24);
        const rim=4*wear*(1-wear);
        tone=(macro-.5)*20+(patches-.5)*13+(tool-.5)*9+aggregate*.45-chips*6-wear*12+rim*9;
        height+=rim*.001-wear*.005+pebbles*.001;
        color=[base[0]+wear*5,base[1]-wear*4,base[2]-wear*11];
      }
      height+=(tool-.5)*(rock?.012:.0016)-chips*(rock?.0035:.001)+pebbles*(rock?.005:.0005)-pores*.001;
      if(!rock)rough=.78+chips*.12+grit*.06;
      ao=hd ? 1-pores*(rock?.13:.07)-pits*.1 : 1-pores*(rock?.10:.035);
    }else if(family==='ashlar'||family==='paving'||family==='site-b'){
      const trim=family==='ashlar',target=family==='site-b';
      const rows=hd?(trim?9:10):(trim?8:6),cols=hd?(trim?5:7):(trim?4:5),repeat=target?4.8:period;
      const yy=hd ? v*rows+(patches-.5)*.048+(grit-.5)*.028 : v*rows+(patches-.5)*(trim?.12:.15);
      const row=Math.floor(yy),rowV=yy-row;
      // Both stones at a joint share its offset so the course wraps seamlessly.
      const course=u*cols+hash(5,wrap(row,rows),seed+239);
      const xx=hd ? course+(hash(wrap(Math.round(course),cols),wrap(row,rows),seed+241)-.5)*.39
        +(mineral-.5)*.03+(grit-.5)*.018 : course+(mineral-.5)*.045;
      const col=Math.floor(xx),colU=xx-col;
      const join=Math.min(Math.min(colU,1-colU)*repeat/cols,Math.min(rowV,1-rowV)*repeat/rows);
      const piece=hash(wrap(col,cols),wrap(row,rows),seed+251);
      const face=noise(u,v,18,54,seed+271);
      const sediment=smooth((macro*.6+patches*.4-.38)*3);
      let stone;
      if(hd){
        const bite=smooth((sand*.58+patches*.42-.57)*9);
        const corner=1-smooth(Math.hypot(Math.min(rowV,1-rowV),Math.min(colU,1-colU))*7);
        stone=smooth((join-.003-bite*.023-corner*.016)/(trim?.016:.018));
        tone+=(piece-.5)*(trim?37:34)*stone+(face-.5)*15-(1-stone)*(trim?50:41)*(1-sediment*.64);
        tone+=stone*(1-stone)*41;
        color=[base[0]+piece*7,base[1]+(piece-.4)*3,base[2]+(1-piece)*9];
        height+=stone*(trim?.013:.009)+(face-.5)*.006+(piece-.5)*.005*stone;
      }else{
        stone=smooth((join-.005+grit*.004)/(trim?.020:.026));
        tone+=(piece-.5)*(trim?28:23)*stone+(face-.5)*(trim?12:7)-(1-stone)*(trim?31:24)*(1-sediment*.50);
        height+=stone*(trim?.020:.011)+(face-.5)*(trim?.009:.004);
      }
      rough=mix(.98,.77+grit*.1+sediment*.07,stone);
      ao=mix(trim?.72:.80,1,stone);
      if(target){
        const ring=Math.abs(Math.hypot(u-.5,v-.5)-.302),stem=segment(u,v,.415,.35,.415,.66);
        const bTop=Math.abs(Math.hypot((u-.486)*.96,v-.58)-.083);
        const bBottom=Math.abs(Math.hypot((u-.493)*.89,v-.423)-.092);
        const glyph=u<.411?stem:Math.min(stem,bTop,bBottom);
        const pigmentEdge=Math.min(ring,glyph);
        const pigmentMask=(1-smooth((pigmentEdge-.015)/.006))*(.88+.12*smooth((grit+mineral-.74)*4));
        const outline=(1-smooth((pigmentEdge-.020)/.004))*(1-pigmentMask)*.73;
        color=base.map((c,n)=>mix(mix(c,[116,60,40][n],outline),[153,36,23][n],pigmentMask));
        tone*=1-pigmentMask*.48;
        rough=mix(rough,.84,pigmentMask);
      }
    }else if(family==='block'){
      // Dressed voussoirs already have geometric mortar joints.
      tone=(macro-.5)*19+(patches-.5)*11+aggregate*.7;
      height+=(mineral-.5)*.003;
      ao=1-.1*pits;
    }else if(family==='screed'||family==='soffit'){
      const roof=family==='soffit';
      const passes=noise(u,v,roof?5:8,roof?34:23,seed+307);
      const pours=5,rows=v*pours;
      const row=Math.floor(rows),distanceToSeam=Math.min(rows-row,1-(rows-row))/pours;
      const columns=roof?2:4;
      const along=u*columns+hash(5,row,seed+314)*.76;
      const across=wrap(along,1),distanceToEnd=Math.min(across,1-across)/columns;
      const distance=Math.min(distanceToSeam,distanceToEnd);
      const edge=1-smooth((distance-(roof?.0012:.0019))/(roof?.004:.006));
      const patch=hash(wrap(Math.floor(along),columns),row,seed+316)-.5;
      const washed=smooth((macro*.65+patches*.35-.49)*4);
      if(hd){
        tone=(macro-.5)*18+aggregate*.76+(passes-.5)*12+patch*(roof?18:25)-edge*(roof?26:32)+washed*8;
        height+=(passes-.5)*.0038-edge*(roof?.0019:.0052);
      }else{
        tone=(macro-.5)*7+(passes-.5)*(roof?7:4)+patch*(roof?10:17)-edge*(roof?10:20)+washed*5;
        height=(passes-.5)*.0018-edge*(roof?.0019:.0052);
      }
      rough=.88+passes*.062;
      ao=1-edge*.12;
    }else if(family==='packed-earth'||family==='loose-sand'){
      const loose=family==='loose-sand';
      const drift=noise(u,v,5,4,seed+311);
      const ripple=Math.sin(2*Math.PI*(u*3+v*12+drift*.58));
      const granule=smooth((grit*.65+grain*.35-(loose?.61:.64))*6);
      const stones=smooth((mineral*.55+patches*.45-(loose?.68:.56))*7);
      tone+=hd ? (drift-.5)*20+ripple*(loose?6:2)+granule*13-stones*(loose?14:23)
        : (drift-.5)*10+ripple*(loose?3.5:1.2)+granule*9-stones*(loose?8:16);
      height+=ripple*(loose?.004:.001)+(granule-.3)*.003+stones*.005;
      rough=.9+mineral*.09;
    }else if(family==='window'){
      const frame=boxGap(u,v,82/512,430/512,82/512,432/512);
      const jamb=boxGap(u,v,104/512,408/512,102/512,412/512);
      const inset=boxGap(u,v,119/512,393/512,117/512,397/512);
      const mux=Math.abs(u-.5),muy=Math.abs(v-(1-252/512));
      const paneX=u<.5?(u-119/512)*4:(393/512-u)*4;
      const folds=noise(u,v,57,4,seed+317);
      const textile=smooth((paneX-(.10+.12*macro))/.05);
      const slat=(1-smooth((wrap(v*18,1)-.72)/.25))*smooth((mux-.13)/.023);
      if(frame>0){color=[167,136,97];height+=.016;}
      if(jamb>0){color=[88,69,49];height-=.026;ao=.8;}
      if(inset>0){
        const glass=hd?.16+.42*macro+.11*patches:.33+.35*macro+.17*patches;
        color=hd ? [mix(22,79,glass),mix(39,116,glass),mix(49,121,glass)]
          : [mix(48,122,glass),mix(55,120,glass),mix(49,109,glass)];
        const cloth=hd?textile*.23+slat*.18:textile*.52+slat*.19;
        color=color.map((c,n)=>mix(c,[124,110,87][n]+(folds-.5)*22,cloth));
        height-=.009;
        if(hd){
          tone=(folds-.5)*9;rough=.25+cloth*.25+grit*.06;ao=.88;
          // Leaded diamond lights with small bronze intersections.
          const a=Math.abs(wrap(8*u+12*v,1)-.5), b=Math.abs(wrap(8*u-12*v,1)-.5);
          if(Math.min(a,b)<.034){color=[40,41,35];height+=.004;rough=.64;}
          if(a+b<.13){color=[156,113,65];height+=.006;metal=.45;}
        }else{
          tone*=.62;rough=.43+cloth*.38+grit*.08;ao=.91;
        }
      }
      if(inset>0&&(mux<.014||muy<.011)){color=[95,70,47];height+=.022;rough=.76;}
      if(frame>0&&v<.205&&v>.166){color=[182,154,114];height+=.019;}
    }else if(family==='wood'||family==='door'||family==='door-leaf'||family==='crate'||family==='lid'){
      const door=family==='door',leafChart=family==='door-leaf',crate=family==='crate',lid=family==='lid';
      const drift=noise(u,v,7,4,seed+347);
      const grainU=u+(drift-.5)*.03+(hd?(mineral-.5)*.004:0);
      const fiber=noise(grainU,v,99,9,seed+359);
      const broadFiber=noise(u+(drift-.5)*.025,v,27,6,seed+373);
      const inlay=door?boxGap(u,v,.123,.877,0,.955):1;
      const panelX=door?(u-.135)/.73:u;
      const plank=panelX*(door||leafChart?7:lid?5:6),board=Math.floor(plank),joint=wrap(plank,1);
      const seam=smooth(Math.min(joint,1-joint)*22);
      if(hd){
        const latewood=noise(grainU,v,211,14,seed+362);
        const split=smooth((.29-latewood*.61-fiber*.39)*13);
        const edgeWear=smooth((.13-Math.min(joint,1-joint))*14);
        tone+=(fiber-.5)*31+(latewood-.5)*27+(broadFiber-.5)*26+(hash(board,0,seed+389)-.5)*28-(1-seam)*49-split*18+edgeWear*9;
        height+=latewood*.0016-split*.002;
      }else{
        tone+=(fiber-.5)*21+(broadFiber-.5)*21+(hash(board,0,seed+389)-.5)*22-(1-seam)*24;
      }
      height+=seam*.007+(fiber-.5)*.004;
      rough=.68+grit*.15;ao=.82+.18*seam;
      if(door){
        const leaf=boxGap(u,v,.14,.86,.005,.925);
        if(inlay<=0){color=[184,151,110];height-=.005;rough=.90;tone=(mineral-.5)*9+(patches-.5)*8;}
        else if(leaf<=0){color=[111,86,59];height+=.019;ao=.87;}
        const arch=Math.abs(Math.hypot((u-.5)/.36,(v-.80)/.14)-1)*.14;
        const bevel=v>.8?arch:Math.min(Math.abs(u-.14),Math.abs(u-.86));
        if(v>.03&&bevel<.015){tone+=10;height+=.008;}
        if(leaf>0&&Math.min(Math.abs(v-.32),Math.abs(v-.68))<.022){color=[84,76,60];height+=.009;rough=.70;}
        if(leaf>0&&Math.hypot(u-.76,v-.51)<.021){color=[130,103,63];height+=.015;metal=.43;rough=.52;}
      }
      if(crate||lid){
        const edge=Math.min(u,1-u,v,1-v);
        const stroke=Math.min(Math.abs(u-v),Math.abs(u+v-1))*.707;
        const militaryCase=kind.startsWith('military-');
        const brace=crate&&edge>.066&&stroke<.035;
        const rails=edge>.026&&edge<.087&&(crate||u<.11||u>.89);
        const bolt=crate&&Math.hypot(Math.min(Math.abs(u-.089),Math.abs(u-.911)),Math.min(Math.abs(v-.089),Math.abs(v-.911)))<.014;
        if(rails||brace){
          tone=hd ? (broadFiber-.5)*21+(fiber-.5)*17+aggregate*.55+(militaryCase?34:17)
            : (broadFiber-.5)*21+(fiber-.5)*13+(militaryCase?41:17);
          height+=.008;
          if(militaryCase)color=[base[0]+9,base[1]+7,base[2]+8];
        }else if(militaryCase&&crate&&edge>.066&&stroke<.045){
          tone-=12;
          ao=.80;
        }
        if(edge<.02){tone-=24;height-=.004;ao=.77;}
        if(bolt){color=[78,73,59];height+=.005;metal=.46;rough=.52;}
        // Steel corner shoes and recessed screws on the painted transit cases.
        const ex=Math.min(u,1-u),ey=Math.min(v,1-v);
        if(hd&&militaryCase&&Math.max(ex,ey)<.153&&Math.min(ex,ey)<.057){
          color=[64,63,50];tone=aggregate*.8;metal=.56;rough=.56;height+=.008;
          if(Math.hypot(ex-.029,ey-.114)<.011||Math.hypot(ey-.029,ex-.114)<.011){
            color=[152,132,94];height+=.005;
          }
        }
      }
    }else if(family==='metal'){
      const oxidation=smooth((patches*.55+macro*.30+mineral*.15-.41)*4);
      tone+=(1-oxidation)*23+(grit-.5)*7;metal=.68-.48*oxidation;rough=.48+.35*oxidation;
      height+=oxidation*.0018;
    }else if(family==='inscription'){
      const panel=boxGap(u,v,.08,.92,.18,.82);
      if(Math.abs(panel)<.022){
        color=base.map((c,n)=>mix(c,[142,105,66][n],.47+grit*.34));
        height+=.002;rough=.84;
      }
    }else if(family==='lamp'){
      tone=(mineral-.5)*9;rough=.69;
    }else{
      tone*=.23;rough=.92;
    }
    heights[i]=height;
    pigment[i*4]=color[0]+Math.max(-color[0],Math.min(255-color[0],Math.round(tone)));
    pigment[i*4+1]=color[1]+Math.max(-color[1],Math.min(255-color[1],Math.round(tone*.91)));
    pigment[i*4+2]=color[2]+Math.max(-color[2],Math.min(255-color[2],Math.round(tone*.81)));
    pigment[i*4+3]=255;
    orm[i*4]=Math.round(ao*255);
    orm[i*4+1]=Math.round(clamp(rough+(hd?(grain-.5)*.062:0))*255);
    orm[i*4+2]=Math.round(metal*255);
    orm[i*4+3]=255;
  }

  const sample=(x,y)=>heights[wrap(y,size)*size+wrap(x,size)];
  const tangentScale=size/(2*(chart?2.8:period));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(sample(x+1,y)-sample(x-1,y))*tangentScale,dy=(sample(x,y+1)-sample(x,y-1))*tangentScale;
    const inv=1/Math.hypot(dx,dy,1),i=(y*size+x)*4;
    normal[i]=Math.round(127.5*(1-dx*inv));
    normal[i+1]=Math.round(127.5*(1-dy*inv));
    normal[i+2]=Math.round(127.5*(1+inv));
    normal[i+3]=255;
  }
  function texture(data,suffix,color=false){
    const t=new T.DataTexture(data,size,size,T.RGBAFormat);
    if(color)t.colorSpace=T.SRGBColorSpace;
    t.name='Masonry '+kind+' '+suffix;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/period);
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
    t.anisotropy=hd?8:4;t.needsUpdate=true;return t;
  }
  const packed=texture(orm,'ORM');
  const material=new T.MeshStandardMaterial({map:texture(pigment,'albedo',true),normalMap:texture(normal,'normal'),
    aoMap:packed,roughnessMap:packed,metalnessMap:packed,metalness:1,roughness:1,vertexColors:true,side:T.DoubleSide});
  if(weather){
    material.onBeforeCompile=shader=>masonryWeatherPlaster(shader,family,hd);
    material.customProgramCacheKey=()=>'gate-pair-weather-'+family+(hd?'-hd':'');
  }else if(family==='window'){
    material.onBeforeCompile=masonryWeatherWindow;
  }
  if(family==='lamp'){material.emissive.setHex(0xffdb98);material.emissiveIntensity=.32;}
  material.name='Masonry · '+kind;
  material.userData.bspSourceUV=chart;
  material.userData.environmentArt={id:'masonry.material.'+kind,kind,family,groundWeather:weather,
    channels:['albedo','normal','occlusion','roughness','metalness'],periodMetres:chart?null:period,uv:chart?'object chart':'metres'};
  return material;
}

// Index only original walkable architecture. Query on the exposed side of a wall so roof
// caps, furnishings and boxes behind the wall do not become its weathering datum.
function masonryWeatherPlaster(shader, family, hd) {
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float wallFloorGap; varying float vWallFloorGap; varying vec3 vWallPosition;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvWallFloorGap=wallFloorGap; vWallPosition=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying float vWallFloorGap; varying vec3 vWallPosition;
    float czPigmentHash(vec2 p){return fract(sin(mod(dot(p,vec2(12.9898,78.233)),3.14159))*43758.5453);}
    float czPigmentNoise(vec2 v){vec2 i=floor(v),s=fract(v);s=s*s*(3.-2.*s);return mix(mix(czPigmentHash(i),czPigmentHash(i+vec2(1.,0.)),s.x),mix(czPigmentHash(i+vec2(0.,1.)),czPigmentHash(i+vec2(1.)),s.x),s.y);}
  `).replace('#include <map_fragment>',`#include <map_fragment>
    vec2 wallUv=vec2(vWallPosition.x+vWallPosition.z${hd?'*.81':''},vWallPosition.y);
    float undercoat=czPigmentNoise(wallUv*vec2(.58,.33));
    float streaks=czPigmentNoise(wallUv*vec2(2.8,.22));
    float edge=czPigmentNoise(wallUv*vec2(3.,2.));
    float plasterBase=1.-smoothstep(.07,.47+edge*.36,vWallFloorGap);
    float scuffs=smoothstep(.47,.76,undercoat*.7+edge*.3);
    ${hd ? `
    diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.32),plasterBase*(.44+.55*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.75,.66),scuffs*mix(.5,1.,plasterBase));
    ` : `
    diffuseColor.rgb*=mix(vec3(1.),vec3(.65,.59,.50),plasterBase*(.30+.54*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.87,.83,.76),scuffs*mix(.17,1.,plasterBase));
    `}
    ${hd&&family==='lime' ? `
    // A continuous worn coat over the masonry. The metre UVs are also
    // continuous across split faces. Use mip-filtered grit to break its edge.
    float grit=texture2D(map,vMapUv*4.67).g-.41;
    float wear=.45*undercoat+.25*edge+.15*streaks+.15*czPigmentNoise(wallUv*8.)+grit*.57;
    float exposed=smoothstep(.755,.805,wear+.13*plasterBase);
    vec2 block=vMapUv*vec2(10.,21.);
    block.x+=floor(block.y)*.5;
    vec2 bevel=abs(fract(block+grit*.24)-.5);
    float mortar=smoothstep(.44,.50,max(bevel.x,bevel.y));
    vec3 clay=mix(vec3(.66,.37,.22),vec3(.85,.63,.45),czPigmentHash(floor(block)));
    diffuseColor.rgb*=mix(vec3(1.),mix(clay,vec3(.41,.32,.25),mortar),exposed);
    diffuseColor.rgb*=(1.+grit*.81)*mix(vec3(.78,.68,.59),vec3(1.10,1.10,1.08),.28+.72*streaks);
    ` : ''}
    ${family==='rock' ? `
    // Continuous world-space beds carry around neighboring faces. Distorted,
    // interrupted contours avoid a brick grid or a repeated painted texture.
    vec2 bed=vec2(vWallPosition.x+vWallPosition.z*.73,vWallPosition.y);
    float warp=czPigmentNoise(bed*vec2(.22,.31))-.5;
    float ridge=sin((bed.y+warp*.46)*4.2+czPigmentNoise(bed*vec2(.61,.18))*1.3);
    float fine=sin((bed.y+warp*.18)*13.1+czPigmentNoise(bed*vec2(.9,.55))*2.1);
    float pockets=czPigmentNoise(bed*vec2(.42,1.2));
    float erosion=smoothstep(.48,.9,ridge*.5+.5)*smoothstep(.30,.72,pockets);
    float fissure=1.-smoothstep(.025,.065,abs(fract(bed.x*.37+warp*.6)-.5));
    fissure*=smoothstep(.50,.76,czPigmentNoise(bed*vec2(.65,1.6)));
    float bands=(ridge*.5+.5)*.18+(fine*.5+.5)*.08;
    diffuseColor.rgb*=vec3(.79,.75,.69)+bands*vec3(.94,.88,.78)+erosion*vec3(.10,.08,.05)-fissure*.18;
    ` : ''}
  `);
}

function masonryWeatherWindow(shader) {
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec3 vSedimentWindowPosition;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSedimentWindowPosition=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vSedimentWindowPosition;
    float sedimentWindowHash(vec3 p){
      p=fract(p*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
  `).replace('#include <map_fragment>',`#include <map_fragment>
    vec2 chart=fract(vMapUv);
    float inside=smoothstep(.0,.012,min(min(chart.x-.232,.768-chart.x),min(chart.y-.228,.775-chart.y)));
    // World position enters continuously so adjacent split faces agree.
    vec3 pos=vSedimentWindowPosition*vec3(.22,.14,.22);
    vec3 cell=floor(pos), f=fract(pos); f=f*f*(3.-2.*f);
    float low=mix(mix(sedimentWindowHash(cell),sedimentWindowHash(cell+vec3(1.,0.,0.)),f.x),
      mix(sedimentWindowHash(cell+vec3(0.,0.,1.)),sedimentWindowHash(cell+vec3(1.,0.,1.)),f.x),f.z);
    float hi=mix(mix(sedimentWindowHash(cell+vec3(0.,1.,0.)),sedimentWindowHash(cell+vec3(1.,1.,0.)),f.x),
      mix(sedimentWindowHash(cell+vec3(0.,1.,1.)),sedimentWindowHash(cell+vec3(1.,1.,1.)),f.x),f.z);
    float age=mix(low,hi,f.y);
    diffuseColor.rgb*=mix(vec3(.77,.83,.87),vec3(1.14,1.07,.98),age*inside+(1.-inside)*.67);
  `);
}

export { createMasonryFinish };
