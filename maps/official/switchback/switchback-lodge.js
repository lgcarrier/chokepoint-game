
// Render-only joinery. Read the cut list from the original manor so all
// surrounds, beam ends and glazing respect the playable opening dimensions.
function switchbackJoinery(layout,k,draw,flowers) {
  const {box,beam,face,lathe}=draw;
  const {walnut,cedar,brass,iron,oxide,paint,verdigris,copper,amber}=k;
  const pi=Math.PI;
  function rosette(x,y,z,r) {
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      const p=(d,w)=>[x+r*(d*Math.cos(a)+w*Math.sin(a)),y+r*(d*Math.sin(a)-w*Math.cos(a)),z];
      face(paint,[p(.11,0),p(.55,.164),p(1,0),p(.55,-.164)],[0,0,1]);
    }
    beam(brass,[x,y,z-.025],[x,y,z+.022],r*.22,r*.22,10);
  }
  // The front and back bargeboards follow each individual roof pitch.
  for(const ramp of layout.ramps){
    if(ramp.material!=='roof')continue;
    const {x0,x1,z0,z1,ya,yb}=ramp;
    const start=ya<yb?x0:x1,mid=ya<yb?x1:x0,base=Math.min(ya,yb),ridge=Math.max(ya,yb);
    const roofAt=t=>[start+(mid-start)*t,base+(ridge-base)*t];
    for(const [end,side] of [[z1,1],[z0,-1]]){
      const front=end+side*.018,skin=end-side*.24,loft=ramp.id.startsWith('principal')&&side===1;
      const X=t=>roofAt(t)[0],Y=t=>roofAt(t)[1];
      beam(walnut,[start,base-.125,front],[mid,ridge-.125,front],.067,.145);
      beam(verdigris,[start,base+.024,front],[mid,ridge+.024,front],.085,.033);
      beam(paint,[start,base-.17,front+side*.07],[mid,ridge-.17,front+side*.07],.012,.019);
      // Exposed purlin tails, with brass pegs in the end grain.
      for(const t of [.13,.48,.82]){
        const x=X(t),h=Y(t)-.318;
        box(walnut,x-.125,h-.11,skin-.36,x+.125,h+.1,skin+.36);
        beam(brass,[x,h,skin+side*.34],[x,h,skin+side*.39],.042,.042,8);
      }
      const z=skin+side*.082;
      const endT=loft?.72:.986;
      beam(walnut,[X(.07),base,z],[X(endT),Y(endT)-.32,z],.065,.088);
      beam(walnut,[X(endT),base,z],[X(endT),Y(endT)-.28,z],.069,.096);
      if(!loft)beam(walnut,[X(.4),Y(.4)-.25,z],[X(.82),base,z],.057,.063);
      if(ya<yb&&!loft){
        const height=ridge-base;
        box(oxide,mid-.42,base+.12,z-.074,mid+.42,base+height*.59,z+.074);
        for(let j=0;j<6;j++){
          const yy=base+.19+j*(height*.59-.22)/6;
          box(iron,mid-.33,yy,z-.092,mid+.33,yy+.054,z+.092);
        }
      }
      if(loft&&ya<yb){
        box(walnut,48.62,15.02,34.97,55.38,15.24,35.19);
        box(walnut,48.62,17.18,34.97,55.38,17.35,35.18);
        for(let i=0;i<5;i++){
          const x=49.456+1.272*i;
          box(brass,x-.018,15.24,35.07,x+.018,17.18,35.105);
        }
        beam(oxide,[52,18.14,35.05],[52,18.14,35.13],.66,.66,12);
        rosette(52,18.14,35.14,.56);
      }
    }
  }
  for(const [x,side] of [[34.2,1],[39.1,0],[44.4,0],[49.45,0],[54.55,0],[59.6,0],[64.9,0],[69.82,-1]]){
    for(const dir of [-1,1]){
      if(side&&side!==dir)continue;
      beam(walnut,[x,13.65,33.94],[x+dir*.91,14.57,33.94],.082,.105);
      beam(cedar,[x,13.47,33.95],[x+dir*.35,14.03,33.95],.06,.053);
    }
    for(const y of [11.61,12.38,13.98,14.21])
      box(walnut,x-.21,y,33.53,x+.21,y+.095,34.02);
    box(oxide,x-.13,12.58,33.922,x+.13,13.86,33.97);
    for(const y of [12.76,13.24,13.72])rosette(x,y,33.977,.117);
    box(walnut,x-.16,11.02,34.25,x+.16,11.43,34.46);
    box(copper,x-.156,11.09,34.461,x+.156,11.15,34.478);
  }
  for(let x=34.5;x<70;x+=1.24){
    box(walnut,x-.088,14.385,30.94,x+.088,14.579,34.26);
    box(cedar,x-.123,14.44,31,x+.123,14.51,34.24);
  }
  for(const y of [11.54,14.53]){
    box(walnut,33.8,y-.176,34.28,70.26,y+.05,34.38);
    box(verdigris,33.76,y+.045,34.27,70.3,y+.09,34.414);
    for(let x=34.25;x<70;x+=.48)
      box(cedar,x-.066,y-.237,34.17,x+.066,y-.143,34.344);
  }
  for(const [a,b] of [[34.64,38.74],[39.48,44.02],[44.78,49.07],[49.83,54.17],[54.93,59.22],[59.98,64.52],[65.28,69.43]]){
    const count=6;
    for(let j=0;j<count;j++){
      const x=a+(j+.5)*(b-a)/count;
      for(const side of [-1,1]){
        beam(walnut,[x,11.735,33.90],[x+side*.32,12.302,33.90],.035,.044);
      }
    }
    box(walnut,a,11.62,33.93,b,11.94,34.27);
    box(verdigris,a-.04,11.90,33.91,b+.04,11.98,34.30);
    box(oxide,a,11.675,34.271,b,11.82,34.28);
    for(let j=0;j<6;j++)rosette(a+(b-a)*(j+.5)/6,11.745,34.29,.063);
    flowers(a,b,11.97,34.16,.39);
  }
  for(const x of [38.25,44.75,49.45,54.55,61,65.75]){
    box(k.stone,x-.18,8.36,34.17,x+.18,8.52,34.47);
    box(walnut,x-.19,10.93,34.16,x+.19,11.12,34.48);
    box(iron,x-.095,9.76,34.39,x+.095,10.33,34.44);
    beam(iron,[x,10.28,34.42],[x,10.28,34.81],.035);
    lathe(iron,x,9.7,34.73,[[0,.055],[.089,.18],[.124,.172]],8);
    lathe(amber,x,9.819,34.73,[[0,.115],[.30,.145]],8);
    lathe(verdigris,x,10.11,34.73,[[0,.213],[.046,.22],[.14,.071],[.177,.043]],8);
    for(const dir of [-1,1])for(const s of [-1,1])
      beam(iron,[x+dir*.087,9.81,34.73+s*.087],[x+dir*.11,10.13,34.73+s*.11],.015);
  }
  // The porch leaves open into the hall. Stay on each leaf on both sides.
  for(const side of [-1,1]){
    const cx=52+side*1.89;
    for(const dir of [-1,1]){
      const x=cx+dir*.10;
      for(const z of [32.61,33.24,33.84])box(walnut,x-.03,8.03,z-.06,x+.03,10.86,z+.06);
      for(const y of [8.16,9.08,10.68]){
        box(walnut,x-.032,y-.065,32.49,x+.032,y+.065,33.936);
        if(y!==9.08){
          box(iron,x-.043,y-.042,33.04,x+.043,y+.042,33.97);
          for(let j=0;j<4;j++)
            beam(brass,[x,y,33.09+j*.24],[x+dir*.056,y,33.09+j*.24],.018,.018,6);
        }
      }
      for(const y of [9.04,9.39])beam(brass,[x,y,32.70],[x+dir*.109,y,32.70],.034,.034,8);
      beam(brass,[x+dir*.109,9.04,32.70],[x+dir*.109,9.39,32.70],.024,.024,10);
    }
  }
  // Fixed windows get a layered reveal. No shutter, divider or planter is
  // drawn across the two traversable window openings or the roof well.
  for(const b of layout.boxes){
    if(b.kind!=='window')continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    const along=X-x>Z-z,l=along?x:z,r=along?X:Z,p=along?(z+Z)/2:(x+X)/2;
    const outer=/west|rear|north/.test(b.id)?-1:1;
    function strip(m,a,b,lo,hi,d,D){
      if(along)box(m,a,lo,p+d,b,hi,p+D);
      else box(m,p+d,lo,a,p+D,hi,b);
    }
    for(const dir of [-1,1]){
      const depth=dir*.193;
      for(const t of [l-.09,r+.09])strip(walnut,t-.077,t+.077,y-.06,Y+.11,depth-.038,depth+.038);
      strip(walnut,l-.22,r+.22,Y+.038,Y+.156,depth-.061,depth+.061);
      strip(verdigris,l-.19,r+.19,y-.068,y-.01,depth-.098,depth+.098);
    }
    if(b.id.startsWith('suite-')||b.id.startsWith('main-')){
      for(const dir of [-1,1]){
        const t=dir<0?l-.335:r+.335;
        strip(walnut,t-.145,t+.145,y,Y,outer*.188-.028,outer*.188+.028);
        for(let i=0;i<13;i++){
          const a=y+(Y-y)*i/13;
          strip(k.fir,t-.124,t+.124,a+.014,a+(Y-y)/13-.008,outer*.226-.017,outer*.226+.017);
        }
        for(const h of [y+.2,Y-.2])strip(iron,t-.145,t+.145,h,h+.056,outer*.244-.018,outer*.244+.018);
      }
    }
  }
}

function switchbackRooms(layout,k,draw) {
  const {box,beam,face,lathe}=draw;
  const {cedar,walnut,brass,iron,oxide,paint,amber}=k;
  // Cut coffer runs at the two stair voids and around the skylight reveal.
  for(const [y,spans] of [[11.28,[[38.16,58.98,14.18,33.81],[62.02,65.84,14.18,33.81]]],
    [14.58,[[34.15,47.95,14.17,30.62],[53.05,69.83,14.17,30.62],[48,53,14.17,19.96],[48,53,25.04,30.62]]]]){
    for(const [x,X,z,Z] of spans){
      const bays=Math.ceil((X-x)/5.3);
      for(let i=0;i<=bays;i++){
        const a=x+(X-x)*i/bays;
        box(walnut,a-.086,y-.165,z,a+.086,y-.008,Z);
        box(cedar,a-.123,y-.086,z,a+.123,y-.036,Z);
        box(brass,a-.017,y-.171,z,a+.017,y-.163,Z);
      }
      for(const t of [z+.05,Z-.05])box(walnut,x,y-.19,t-.077,X,y-.002,t+.077);
    }
  }
  for(const [a,b,top] of [[38.33,58.79,11.05],[62.24,65.7,11.05],[34.24,69.74,14.39]]){
    for(const z of top>12?[17.45,27.78]:[17.55,23.95,29.72]){
      box(walnut,a,top-.042,z-.128,b,top+.023,z+.128);
      for(let x=a+.37;x<b;x+=1.05)box(brass,x-.048,top-.049,z-.09,x+.048,top-.04,z+.09);
    }
  }
  for(const b of layout.boxes){
    if(!b.id.endsWith('-kickplate')||b.min[1]!==8&&b.min[1]!==11.5||!b.id.includes('-wall-')&&!b.id.includes('-bay-'))continue;
    const [x,,z]=b.min,[X,y,Z]=b.max;
    box(walnut,x-.01,y,z-.01,X+.01,y+.059,Z+.01);
    box(brass,x-.013,y+.037,z-.013,X+.013,y+.048,Z+.013);
  }
  // A rim of plaster and stepped wood trim on the inside of the glass well.
  for(const x of [48,53])box(walnut,x-.07,14.38,19.93,x+.07,14.58,25.07);
  for(const z of [20,25])box(walnut,47.93,14.38,z-.07,53.07,14.58,z+.07);
  for(const [x,z,X,Z,y] of [[32,26.1,35.62,31.65,8],[48.2,19.4,53,25.77,11.5],
    [35.4,17.2,40.36,21.87,11.5],[46,14.5,51.35,17.71,8]]){
    face(k.rug,[[x,y+.009,z],[X,y+.009,z],[X,y+.009,Z],[x,y+.009,Z]],[0,1,0],
      .95,[[0,1],[1,1],[1,0],[0,0]]);
  }
  // Pleated drapes hang inside the stone reveals at the ends of the fixed
  // upper panes. Retain the center sightline and the unglazed balcony doors.
  for(const b of layout.boxes){
    if(b.kind!=='window'||!b.id.startsWith('suite-'))continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max,along=X-x>Z-z;
    const a=along?x:z,end=along?X:Z,side=/rear|west/.test(b.id)?1:-1;
    const p=(along?(z+Z):(x+X))*.5+side*.305;
    const point=(u,h,t=0)=>along?[u,h,p+side*t]:[p+side*t,h,u];
    const normal=along?[0,0,side]:[side,0,0];
    beam(brass,point(a-.37,Y+.22),point(end+.37,Y+.22),.025,.025,8);
    for(const dir of [-1,1]){
      const center=dir<0?a-.088:end+.088;
      for(let j=0;j<9;j++){
        const at=(i,v)=>point(center+(i/9-.5)*(.42-.175*v),Y+.2-(Y-y+.45)*v,i%2?.038:-.041);
        face(oxide,[at(j,0),at(j+1,0),at(j+1,1),at(j,1)],normal,j%2?.68:1.24);
        if(j%2)beam(brass,at(j,0),point(center+(j/9-.5)*.42,Y+.235),.023,.023,6);
      }
      beam(brass,point(center-.16,y+.048,.064),point(center+.16,y+.048,.064),.026);
    }
  }
  for(const lamp of layout.manor.lamps){
    if(!lamp.id.includes('pendant'))continue;
    const [x,y,z]=lamp.position;
    lathe(iron,x,y-.29,z,[[0,.286],[.04,.311],[.073,.312],[.252,.147]],12);
    lathe(amber,x,y-.36,z,[[0,.163],[.07,.254]],12);
    lathe(brass,x,y-.33,z,[[0,.243],[.028,.289]],12);
  }
  // Cast-iron grate, split birch, coals and the mantel clock.
  for(const z of [27.52,29.69]){
    box(k.stone,39.06,8.27,z-.12,39.19,9.54,z+.12);
    box(k.trim,39.055,8.29,z-.17,39.26,8.44,z+.17);
    box(walnut,39.059,9.41,z-.147,39.245,9.63,z+.147);
  }
  box(k.stone,39.044,9.445,27.41,39.2,9.56,29.82);
  for(let i=0;i<12;i++){
    const z=27.81+i*.141;
    beam(iron,[39.31,8.31,z],[39.39,8.69,z],.016);
  }
  for(const y of [8.37,8.66])beam(iron,[39.39,y,27.76],[39.39,y,29.44],.029);
  for(const z of [27.84,28.36,28.98])beam(k.bark,[39.239,8.50,z],[39.233,8.33,z+.41],.089,.089,8);
  const disk=(r,x,m)=>beam(m,[x-.04,10.21,28.61],[x,10.21,28.61],r,r,32);
  box(walnut,39.12,9.78,28.12,39.295,9.905,29.10);
  disk(.388,39.241,walnut);disk(.334,39.253,brass);disk(.297,39.265,paint);
  for(let j=0;j<12;j++){
    const at=r=>[39.27,10.21+r*Math.cos(j*Math.PI/6),28.61+r*Math.sin(j*Math.PI/6)];
    beam(iron,at(.24),at(.274),.011);
  }
  for(const [y,z] of [[10.39,28.485],[10.34,28.74]])beam(iron,[39.28,10.21,28.61],[39.28,y,z],.014);
  for(const z of [27.62,29.58]){
    lathe(brass,39.18,9.78,z,[[0,.102],[.052,.102],[.084,.029],[.23,.03],[.266,.066]],10);
    lathe(paint,39.18,10.04,z,[[0,.049],[.21,.046]],8);
    lathe(amber,39.18,10.25,z,[[0,.019],[.075,0]],6);
  }
  // Upholstery seams and a quilted bolster against the headboard.
  for(const x of [36.43,39.055])lathe(walnut,x,11.5,17.62,[[0,.067],[1.2,.067],[1.28,.094],[1.38,.017]],8);
  for(let i=0;i<11;i++){
    const x=36.57+i*.235;
    box(oxide,x-.107,12.11,17.724,x+.107,12.658,17.773);
    for(const y of [12.25,12.55])beam(brass,[x,y,17.771],[x,y,17.79],.017,.017,6);
  }
  for(const side of [-1,1]){
    const x=37.75+side*1.308;
    face(k.rug,[[x,11.79,19.41],[x,12.11,19.41],[x,12.11,20.07],[x,11.79,20.07]],
      [side,0,0],.91,[[0,0],[.21,0],[.21,1],[0,1]]);
  }
  // The writing desk and both low tables have room for a reading light.
  for(const [x,y,z] of [[42.14,12.30,27.25],[50.88,8.49,16.45],[40.65,8.49,18.18]]){
    lathe(brass,x,y,z,[[0,.123],[.034,.128],[.07,.048],[.11,.019],[.344,.019],[.38,.068]],12);
    lathe(k.fir,x,y+.316,z,[[0,.193],[.12,.146],[.152,.06]],16);
    lathe(amber,x,y+.301,z,[[0,.15],[.02,.174]],12);
  }
}

// Small additive flame field behind the logs. Only the exposed firebox is
// shaded, and the animation follows the game's clock (including pause).
function switchbackHearth(T,root) {
  const clock={value:0};
  const material=new T.ShaderMaterial({name:'switchback-hearth',uniforms:{time:clock},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time;
      float hash(vec2 v){
        vec3 f=fract(v.xyx*vec3(.1031,.11369,.13787));
        f+=dot(f,f.yzx+19.19);return fract((f.x+f.y)*f.z);
      }
      float curl(vec2 v){
        vec2 t=fract(v),c=floor(v); t=t*t*(3.-2.*t);
        return mix(mix(hash(c),hash(c+vec2(1,0)),t.x),mix(hash(c+vec2(0,1)),hash(c+1.),t.x),t.y);
      }
      void main(){
        vec2 pos=p*vec2(10.,3.)-vec2(0.,time*1.52);
        pos.x+=curl(pos*.91)*1.5+curl(pos*2.14)*.47;
        float n=curl(pos)*.49+curl(pos*2.47)*.27+curl(pos*5.13)*.16+curl(pos*11.12)*.08;
        float intensity=clamp(2.9*(n-.21-p.y*.69)-pow(abs(p.x*2.-1.),3.)*.79,0.,1.);
        vec3 c=mix(vec3(1.,.041,.006),vec3(2.9,1.09,.22),intensity*intensity);
        gl_FragColor=vec4(c,intensity*smoothstep(.0,.09,p.y));
      }`});
  const mesh=new T.Mesh(new T.PlaneGeometry(1.78,.96),material);
  mesh.position.set(39.165,8.867,28.61);mesh.rotation.y=Math.PI/2;
  mesh.name=material.name;root.add(mesh);
  return clock;
}

export { switchbackHearth, switchbackJoinery, switchbackRooms };
