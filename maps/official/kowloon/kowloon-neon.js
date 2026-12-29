
// One sheet for the district's neon. Each face has its own inset chart. A
// rotated cell also holds a vertical shop blade without stretching the type.
function kowloonSigns(T,draw,high,options={}){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  const W=672,H=224,columns=6,rows=11;
  canvas.width=columns*W;canvas.height=rows*H;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const ink=new T.MeshBasicMaterial({name:'kowloon-glass-tubes',map,color:new T.Color(2.12,2.12,2.12)});
  const cache=new Map(),mirrors=[];
  const palette={amber:'#ff951f',cyan:'#03deff',pink:'#ff1863',white:'#cfebff',mint:'#11fbb1'};
  for(const batch of [draw,high]){
    const polygon=batch.polygon;
    batch.polygon=(material,pts,normal,shade,uv)=>{
      if(!material.neon)return polygon(material,pts,normal,shade,uv);
      const {x,y,vertical}=material;
      const chart=uv.map(([a,b])=>{
        const u=vertical?1-b:a,v=vertical?a:b;
        return [(x+3+u*(W-6))/canvas.width,1-(y+3+(1-v)*(H-6))/canvas.height];
      });
      polygon(ink,pts,normal,1,chart);
      // The streets are horizontal. Keep the mirror field off the hall,
      // stairs and underpass, where the simple street projection ends.
      const [X,Y,Z]=pts[0];
      if((options.streetAt?.(X,Z)??(Z>39&&X<66))&&Y>1.2&&Y<10&&pts.length===4)mirrors.push({pts,chart,normal,vertical});
    };
  }
  function sign(text,tone='cyan',vertical=false){
    const key=[text,tone,vertical].join('/');
    if(cache.has(key))return cache.get(key);
    if(cache.size>=columns*rows)throw Error('Kowloon sign sheet is full');
    const x=W*(cache.size%columns),y=H*Math.floor(cache.size/columns);
    const card={x,y,vertical,neon:true};
    cache.set(key,card);
    const color=palette[tone],accent=tone==='pink'?palette.cyan:tone==='amber'?palette.pink:palette.amber;
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,W,H);c.clip();
    c.fillStyle='#070c19';c.fillRect(0,0,W,H);
    const spill=c.createLinearGradient(0,0,0,H);
    spill.addColorStop(0,color+'32');spill.addColorStop(.44,color+'0b');spill.addColorStop(1,color+'29');
    c.fillStyle=spill;c.fillRect(0,0,W,H);
    for(let i=8;i<H;i+=22){c.fillStyle='#03061177';c.fillRect(0,i,W,3);}
    c.lineJoin='round';c.lineCap='round';
    const tube=(path,hue=color,r=5)=>{
      c.shadowBlur=15;c.shadowColor=hue;c.strokeStyle=hue;c.lineWidth=r+2;c.stroke(path);
      c.shadowBlur=5;c.lineWidth=r;c.stroke(path);
      c.shadowBlur=0;c.lineWidth=r*.39;c.strokeStyle='#fff6dd';c.stroke(path);
    };
    function type(label,u,v,size,col=color,solid=false){
      c.textAlign='center';c.textBaseline='middle';
      c.font=(solid?'700 ':'600 ')+size+'px "PingFang HK", "Noto Sans CJK TC", sans-serif';
      c.shadowColor=col;c.shadowBlur=20;c.lineWidth=solid?6:10;c.strokeStyle=col;
      c.strokeText(label,u,v,614);
      c.shadowBlur=8;c.fillStyle=col;c.fillText(label,u,v,614);
      c.shadowBlur=0;c.fillStyle=solid?'#fff7e7':col+'6e';
      c.fillText(label,u,v,614);
      if(!solid){c.lineWidth=2.8;c.strokeStyle='#fff5d8';c.strokeText(label,u,v,614);}
    }
    const illustrated=text.startsWith('@');
    const navigation=/[↑↓→←]/.test(text),hero=['九龍夜市','廟街夜市','九龍街市','彌敦道'].includes(text);
    const border=new Path2D();
    border.roundRect(14,14,W-28,H-28,vertical?42:hero?26:10);
    tube(border,color,5);
    if(illustrated){
      const [icon,label,en]=text.slice(1).split('/');
      // Hand bent outlines on enamel, with a warm white core in each tube.
      if(icon==='bowl'){
        tube(new Path2D('M49 99 L226 99 Q205 168 137 168 Q70 167 49 99 M70 124 L205 124 M103 180 H176'),palette.cyan);
        tube(new Path2D('M96 85 Q108 68 96 53 M123 85 Q108 66 128 46 M151 88 L198 38 M168 90 L220 53'),palette.amber);
      }else if(icon==='fish'){
        tube(new Path2D('M39 59 L91 94 Q160 40 224 110 Q172 184 91 130 L39 166 Q64 116 39 59 Z M167 82 Q144 113 169 143 M93 76 L118 50 L154 60'),palette.mint);
        tube(new Path2D('M185 104 a6 6 0 1 1 12 0 a6 6 0 1 1 -12 0 M84 157 q14 15 30 0 t30 0 t30 0 t30 0'),palette.pink);
      }else if(icon==='tea'){
        tube(new Path2D('M60 81 H189 V111 Q186 153 138 153 H112 Q67 150 60 81 Z M191 88 Q248 76 212 120 L184 127 M44 166 Q126 193 217 166'),palette.amber);
        tube(new Path2D('M98 66 Q88 48 104 38 M127 66 Q110 51 127 35 M154 66 Q143 50 157 38'),palette.mint);
      }else{
        tube(new Path2D('M138 179 V106 C61 111 51 58 57 44 C119 25 146 64 138 106 C156 36 215 52 218 52 Q218 107 138 106 M83 63 L138 106 L185 70'),palette.mint);
        tube(new Path2D('M95 132 H181 M75 154 H201 M62 176 H213'),palette.pink);
      }
      type(label,445,88,103,color,true);
      type(en,440,166,35,accent,true);
    }else if(vertical){
      c.translate(0,H);c.rotate(-Math.PI/2);
      for(const [i,ch] of Array.from(text).entries())
        type(ch,H/2,34+(i+.5)*(W-66)/text.length,Math.min(141,545/text.length),color,i%2===0);
      const ticks=new Path2D();
      for(const u of [28,H-28])for(let v=57;v<W-45;v+=28){ticks.moveTo(u,v);ticks.lineTo(u,v+4);}
      tube(ticks,accent,3);
    }else{
      if(hero){
        const wing=new Path2D('M35 69 V40 H116 M556 40 H637 V69 M35 155 V184 H116 M556 184 H637 V155');
        tube(wing,accent,5);
      }else{
        const bars=new Path2D();
        for(const u of [29,W-29]){bars.moveTo(u,45);bars.lineTo(u,H-45);}
        tube(bars,navigation?color:accent,3);
      }
      type(text,W/2,H*.521,Math.min(150,(hero?515:574)/text.length),color,navigation||!hero);
    }
    c.restore();
    return card;
  }
  sign.reflections=(root,aggregate)=>kowloonNeonReflections(T,root,map,mirrors,aggregate,options);
  return sign;
}

// Project the same signs onto the rain-slick street. Interpolate homogeneous
// UVs so the letters stay anchored as the player moves. This pass draws only
// projected light, depth-tested against props, with no second scene render.
function kowloonNeonReflections(T,root,map,mirrors,aggregate,{climate=window.CZKowloonClimate,streetMask}){
  if(climate.weather!=='rainstorm')return 0;
  const pos=[],coords=[],directions=[],limits=[];
  for(const {pts,chart,normal,vertical} of mirrors){
    const mid=pts[0].map((v,i)=>(v+pts[2][i])*.5);
    const zoom=vertical?[1.38,1.55]:[1.14,2.15];
    for(const i of [0,1,2,0,2,3]){
      pos.push(...pts[i].map((v,j)=>mid[j]+(v-mid[j])*zoom[Number(j===1)]));
      coords.push(...chart[i].map((v,j)=>v+(v-(chart[0][j]+chart[2][j])*.5)*(zoom[vertical?1-j:j]-1)));
      directions.push(normal[0],normal[2],Number(vertical),mid[0]<29&&mid[2]<82?1:mid[2]>82.2?2:0);
      limits.push(chart[0][0],chart[0][1],chart[2][0],chart[2][1]);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [id,data,n] of [['position',pos,3],['uv',coords,2],['heading',directions,4],['bounds',limits,4]])
    geo.setAttribute(id,new T.Float32BufferAttribute(data,n));
  const mat=new T.ShaderMaterial({
    name:'kowloon-reflected-letters',transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true,
    uniforms:{letters:{value:map},aggregate:{value:aggregate},gain:{value:1.17-.89*climate.daylight}},
    vertexShader:`
      attribute vec4 heading;
      attribute vec4 bounds;
      varying vec3 projected;
      varying vec4 clipRect;
      varying vec2 street,kind;
      varying float facing;
      void main(){
        float height=max(.01,cameraPosition.y);
        float t=height/(height+position.y);
        street=mix(cameraPosition.xz,position.xz,t);
        projected=vec3(uv,1.)*t;
        clipRect=bounds;
        vec2 toEye=cameraPosition.xz-position.xz;
        kind=heading.zw;
        facing=smoothstep(0.,1.4,dot(toEye,heading.xy))*smoothstep(.05,1.,height)
          *(1.-smoothstep(8.,22.,length(toEye)));
        gl_Position=projectionMatrix*viewMatrix*vec4(street.x,.007,street.y,1.);
      }`,
    fragmentShader:`
      uniform sampler2D letters,aggregate;
      uniform float gain;
      varying vec3 projected;
      varying vec4 clipRect;
      varying vec2 street,kind;
      varying float facing;
      void main(){
        vec2 p=street;
        ${streetMask??`bool market=p.x>35.&&p.x<50.&&p.y>52.&&p.y<82.;
        bool road=p.x>24.&&p.x<65.&&p.y>82.&&p.y<96.;
        bool west=p.x>10.&&p.x<28.&&p.y>56.&&p.y<82.;
        if(facing<.01||!(kind.y>1.5?road:kind.y>.5?west:market))discard;`}
        vec2 a=min(clipRect.xy,clipRect.zw),b=max(clipRect.xy,clipRect.zw);
        vec4 wave=texture2D(aggregate,p/5.5);
        vec2 ripple=texture2D(aggregate,p*.67).rg-.5;
        vec2 off=(wave.rg-.5+ripple*.49)*mix(vec2(.41,3.22),vec2(1.29,.68),kind.x);
        vec2 f=(projected.xy/projected.z-a)/(b-a)+off;
        vec2 fade=smoothstep(vec2(0.),vec2(.08),min(f,1.-f));
        vec3 color=texture2D(letters,mix(a,b,clamp(f,.02,.98)),1.6).rgb;
        gl_FragColor=vec4(color,gain*facing*fade.x*fade.y*(.32+.68*wave.a));
      }`
  });
  const light=new T.Mesh(geo,mat);
  light.name='kowloon-neon-on-bitumen';light.frustumCulled=false;
  root.add(light);
  return pos.length/9;
}

export { kowloonSigns };
