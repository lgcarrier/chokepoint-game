
// Details beside the walking routes. All offsets are relative to the wall,
// the actual tread or the original prop envelope, including the stacked crypt.
function basiliqueAtelier(layout,{k,draw,frame,cub,lathe,note,lamp,candles},elevation){
  const {beam,polygon}=draw,{sin,cos,PI}=Math,gold=k.brass;
  const up=[0,1,0];
  function strip(q,l,r,h,H,d,material,repeats=1){
    polygon(material,[q(l,h,d),q(r,h,d),q(r,H,d),q(l,H,d)],q(0,0,1).map((v,i)=>v-q(0,0)[i]),1,
      [[0,0],[repeats,0],[repeats,1],[0,1]]);
  }
  // Candle shelves sit tight to closed masonry, well clear of the gates.
  function votives(q){
    const arc=(j,r,d)=>q(r*cos(j*PI/16),1.64+.87*r*sin(j*PI/16),d);
    const face=[q(-.82,.68,.012),q(.82,.68,.012)];
    for(let j=0;j<=16;j++)face.push(arc(j,.82,.012));
    polygon(k.stoneGreen,face,q(0,0,1).map((v,i)=>v-q(0,0)[i]),.36);
    for(let j=0;j<16;j++){
      beam(k.ochreStone,arc(j,.855,.045),arc(j+1,.855,.045),.13,.12);
      beam(gold,arc(j,.76,.06),arc(j+1,.76,.06),.023);
    }
    for(const s of [-1,1]){
      beam(k.ochreStone,q(s*.848,.68,.04),q(s*.848,1.66,.04),.115);
      beam(k.brass,q(s*.848,1.59,.04),q(s*.848,1.65,.04),.161);
    }
    beam(gold,q(0,1.59,.051),q(0,2.19,.051),.061);
    beam(gold,q(-.19,1.984,.051),q(.19,1.984,.051),.063);
    for(const y of [.71,1.108,1.49]){
      beam(k.marble,q(-.92,y,.052),q(.92,y,.052),.22,.064);
      beam(k.bronze,q(-.91,y-.068,.104),q(.91,y-.068,.104),.103,.079);
      for(let i=-5;i<=5;i++){
        const h=.14+.047*sin(i+63*y),p=q(.136*i,y+.032,.091);
        lathe((i+5)%3?k.wine:k.ochre,...p,[[.044,0],[.048,.022],[.046,h],[.006,h]],8);
        const t=q(.136*i,y+h+.032,.091);
        if(i!==2&&i!==-5)lathe(k.lantern,...t,[[.021,0],[.028,.032],[.002,.094]],5);
      }
    }
    candles.push(q(0,0,.23));note('votive-niche');
  }
  for(const z of [61.69,66.58,69.76])votives(elevation(56.39,0,z,0,-1));
  for(const z of [63.1,68.71])votives(elevation(63.73,0,z,0,1));
  for(const x of [55.46,58.04,62.91])votives(elevation(x,0,54.56));
  for(const x of [47.82,51.22,54.37])votives(elevation(x,0,47.27));
  for(const x of [59.5,62.22])votives(elevation(x,5,33.27));
  for(const {kind,id,a,b,depth} of layout.walls){
    if(kind!=='tunnel'&&kind!=='stair')continue;
    const {len,slab,q}=frame(a,b);
    const edge=depth*.5,inner=/-x0-|-z1-|confessional/.test(id)?1:-1;
    if(kind==='stair'){
      slab(k.stoneGreen,.01,len-.01,.947,1.014,-edge-.034,edge+.034);
      slab(k.ochreStone,.01,len-.01,.864,.945,-edge-.032,edge+.032);
      slab(gold,.015,len-.015,1.143,1.16,-.066,.066);
      for(let i=.44;i<len;i+=2.4)
        slab(k.stoneGreen,i-.022,i+.022,.357,.876,-edge-.024,edge+.024);
      continue;
    }
    const side=(u,v,d)=>q(u,v,inner*(edge+d));
    const mountain=/^(mountain|quarry|bend|mouth|nave-landing)/.test(id);
    strip(side,.06,len-.06,.43,.61,.015,mountain?k.stoneGreen:k.band,Math.round(len/1.04));
    for(const y of [.43,.61,2.56]){
      const m=y===2.56?k.ochreStone:gold;
      beam(m,side(.025,y,.029),side(len-.025,y,.029),y>2?.124:.052,y>2?.12:.035);
    }
    if(a[1]!==b[1]){
      beam(k.bronze,side(.08,.99,.114),side(len-.08,.99,.114),.079);
      beam(gold,side(.08,1.022,.114),side(len-.08,1.022,.114),.049,.016);
      for(let j=0;j<=6;j++){
        const u=.16+j*(len-.32)/6;
        beam(k.iron,side(u,.81,.01),side(u,.81,.117),.049);
        beam(k.iron,side(u,.81,.117),side(u,.97,.117),.047);
        if(j%2===1){
          beam(k.bronze,side(u,2.39,0),side(u,2.39,.225),.052);
          lamp(side(u,2.03,.225));
        }
      }
    }
    if(mountain&&len>=4){
      for(const h of [2.263,2.41])beam(k.bronze,side(0,h,.073),side(len,h,.073),.098);
      for(let u=.4;u<len;u+=2.14)beam(k.iron,side(u,2.17,.08),side(u,2.49,.08),.135,.056);
    }
  }
  // Bronze rims and paired lamp standards mark the two crypt mouths.
  for(const [x,z,w,h] of [[60,72.2,8,3.6],[72.5,72.2,9,3.91]]){
    cub(k.stoneGreen,x,h-.005,z-.29,w+.11,.089,.88);
    cub(k.ochreStone,x,h+.082,z-.29,w+.22,.123,.98);
    for(const s of [-1,1]){
      const u=x+s*(w/2-.22);
      cub(k.ochreStone,u,.35,z,.33,h-.37,.162);
      cub(k.marble,u,h+.2,z-.29,.58,.18,.59);
      lathe(k.bronze,u,h+.38,z-.29,[[.2,0],[.13,.105],[.067,.16],[.055,.32],[.119,.37]],12);
      lamp([u,h+.975,z-.29]);
    }
  }
  // A copper cornice and alternating piers anchor the garden screen.
  cub(k.stoneGreen,47,8.565,6,18.28,.114,.764);
  cub(k.ochreStone,47,8.68,6,18.49,.143,.879);
  for(const x of [38.45,44,50,55.55]){
    cub(k.ochreStone,x,5.37,6.293,.352,3.2,.239);
    cub(k.marble,x,8.319,6.34,.472,.22,.38);
    beam(k.bronze,[x,7.58,6.378],[x,7.58,6.76],.063);lamp([x,7.23,6.76]);
    cub(k.marble,x,8.82,6,.553,.179,.626);
    lathe(k.ochreStone,x,8.997,6,[[.228,0],[.1,.085],[.179,.19],[.15,.29],[.006,.49]],12);
  }
  if(window.CZBasiliqueClimate.winter)return;
  // Cascades of Virginia creeper and miniature flower spikes follow the
  // masonry. Keep each runner attached, including over the ledge.
  let seed=422;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function vine(q,extent,width){
    for(let i=-6;i<=6;i++){
      const x=i*width/12,drop=extent*(.65+.35*random())*(1-Math.abs(i)/8);
      const at=t=>q(x+.09*sin(i+t*6),-drop*t,.052+.053*cos(13*i+t*4));
      const n=Math.max(3,Math.round(drop/.094));
      for(let j=0;j<n;j++){
        const a=at(j/n),b=at((j+1)/n);
        beam(k.wood,a,b,.013);
        for(const s of [-1,1]){
          const r=.069+random()*.084,u=x+.09*sin(i+6*j/n),v=-drop*j/n,z=.152+.047*random();
          const c=random()+i*.058,m=c<.15?k.wine:c<.41?k.tileEdge:c<.8?k.foliage:k.moss;
          polygon(m,[a,q(u+s*r*.68,v+r*.53,z),q(u+s*1.18*r,v-.51*r,z+.06),q(u+s*r*.35,v-.87*r,z)],up,.7+.68*random());
        }
      }
    }
    note('creeper');
  }
  for(const x of [39.56,45.02,50.54,54.36])vine(elevation(x,8.78,6.39),1.68,2.24);
  for(const x of [7.32,15.76,23.55,28.82])vine(elevation(x,10.89,24.29),.82,1.98);
  for(const z of [25.42,30.62,34.94])vine(elevation(11.71,10.89,z,0,-1),.89,1.76);
  for(const x of [56.85,63.14,69.07,75.97])vine(elevation(x,x<67?3.76:4.08,72.37),.73,1.34);
  for(const p of layout.props)if(p.kind==='hedge'){
    const [x,y,z]=p.position;
    for(let i=0;i<111;i++){
      const a=x+2.48*(random()-.5),b=z+1.24*(random()-.5),h=y+.9+.238*random(),r=.035+.04*random();
      for(let j=0;j<3;j++){
        const u=cos(j*PI/3)*r,v=sin(j*PI/3)*r;
        polygon(i%3?k.wine:k.ochre,[[a-u,h,b-v],[a+v,h-r,b-u],[a+u,h,b+v],[a-v,h+r,b+u]],up,1.32);
      }
    }
  }
}

// Local restoration transport cases, kept inside the measured cover boxes.
function basiliqueCase({draw,k,cub,note},x,y,z,w,h,d){
  const {beam,polygon}=draw,W=w*.5,D=d*.5;
  cub(k.wood,x,y,z,w-.09,h-.051,d-.09,.8);
  for(const s of [-1,1])for(const swap of [false,true]){
    const r=swap?D:W,depth=swap?W:D;
    const q=(u,v,t)=>swap?[x+s*(depth+t),y+v,z-s*u]:[x+s*u,y+v,z+s*(depth+t)];
    const normal=swap?[s,0,0]:[0,0,s];
    function plank(m,l,b,r,t,e,shade=1){
      polygon(m,[q(l,b,e),q(r,b,e),q(r,t,e),q(l,t,e)],normal,shade);
    }
    const n=Math.ceil(r*2/.18);
    const age=Math.abs(Math.sin(x*14.2+z*86.4+s+Number(swap)));
    for(let j=0;j<n;j++){
      const u=r*(2*j/n-1);
      const l=u+.005,U=u+2*r/n-.005;
      plank(k.cedar,l,.025,U,h-.023,-.041,.66+.42*Math.sin(x+3.6*j+z)**2);
      plank(k.wood,l,.027,l+.009,h-.024,-.039,.72);
      plank(k.cedar,U-.006,.027,U,h-.024,-.039,1.42);
    }
    for(const a of [-1,1]){
      beam(k.cedar,q(a*(r-.061),.04,-.029),q(a*(r-.061),h-.035,-.029),swap?.117:.054,swap?.054:.117);
      for(const v of [.096,h-.094]){
        plank(k.iron,a*(r-.166),v-.059,a*r,v+.059,-.001);
        plank(k.brass,a*(r-.109),v-.018,a*(r-.074),v+.018,0);
      }
    }
    for(const v of [.097,h-.092])beam(k.wood,q(-r+.119,v,-.025),q(r-.119,v,-.025),.041,.126);
    if(swap||age<.42){
      const a=r-.117;
      polygon(k.wood,[q(-a,.16,-.017),q(-a+.134,.16,-.017),q(a,h-.16,-.017),q(a-.134,h-.16,-.017)],normal,1.19);
    }else{
      const R=Math.min(.22,r*.49);
      polygon(k.seal,[q(-R,h*.54-R*.63,-.032),q(R,h*.54-R*.63,-.032),q(R,h*.54+R*.63,-.032),q(-R,h*.54+R*.63,-.032)],
        normal,1,[[0,0],[1,0],[1,1],[0,1]]);
    }
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    cub(k.iron,x+a*(W-.093),y,z+b*(D-.093),.186,.183,.186);
    cub(k.brass,x+a*(W-.089),y+.073,z+b*(D-.016),.035,.035,.032);
  }
  const n=Math.ceil(w/.21);
  for(let i=0;i<n;i++)cub(k.cedar,x-W+w*(i+.5)/n,y+h-.055,z,w/n-.004,.049,d-.016,.86+.12*(i%2));
  for(const s of [-1,1])cub(k.iron,x+s*(W-.088),y+h-.006,z,.077,.006,d);
  note('cedar-case');
}

export { basiliqueAtelier, basiliqueCase };
