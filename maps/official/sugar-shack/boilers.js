const sides = [-1,1];
const tau = 2*Math.PI;

// A single clock drives the fire seen between the iron bars and the steam
// above the stacks. Both effects advance with gameplay, including pause.
const noise = `
  float hash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yxz+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float field(vec2 p) {
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }`;

function firebox(T, clock) {
  return new T.ShaderMaterial({
    name:'sugar-shack-firebox',uniforms:{time:clock},
    vertexShader:`
      varying vec2 panel;
      varying float offset;
      void main() {
        panel=uv;
        offset=position.x*.72;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 panel;
      varying float offset;
      ${noise}
      void main(){
        vec2 p=panel*vec2(6.,2.8)+vec2(offset,-time*1.85);
        p.x+=field(p*1.744)*1.18+.3*sin(p.y);
        float n=.57*field(p)+.3*field(p*2.43)+.13*field(p*7.7);
        float edge=abs(panel.x-.5)*2.;
        float heat=smoothstep(-.21,.47,n-.57*panel.y-.32*pow(edge,5.));
        vec3 light=mix(vec3(.19,.008,.001),vec3(4.2,.31,.006),heat);
        light+=vec3(1.8,2.25,.31)*pow(heat,6.);
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function steam(T, mouths, clock) {
  const centers=[],offsets=[],phases=[],indices=[];
  for (const [id,origin] of mouths.entries()) {
    for (let i=0; i<18; i++) {
      const j=centers.length/3;
      for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        centers.push(...origin);
        offsets.push(u,v);
        phases.push((i+id*.27)/18,i*7.234+id*10.3);
      }
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(centers,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(offsets,2));
  geometry.setAttribute('phase',new T.Float32BufferAttribute(phases,2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius+=19;
  const climate=window.CZSugarClimate;
  const material=new T.ShaderMaterial({
    name:'sugar-shack-sap-steam',transparent:true,depthWrite:false,
    uniforms:{time:clock,day:{value:climate.daylight},gust:{value:climate.weather==='rainstorm'?1:.35}},
    vertexShader:`
      uniform float time, gust;
      attribute vec2 phase;
      varying vec2 offset,grain;
      varying float opacity;
      void main(){
        float age=fract(phase.x+time*.137);
        float seed=sin(phase.y);
        vec3 p=position;
        p.y+=age*(9.8+.69*seed);
        p.x+=age*(1.2*seed+age*gust*9.);
        p.z+=age*(.76*cos(phase.y)-age*2.6);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.xy+=uv*(.45+age*3.1)*vec2(1.,1.22);
        gl_Position=projectionMatrix*eye;
        opacity=.42*smoothstep(.0,.07,age)*(1.-smoothstep(.09,1.,age));
        offset=uv;
        grain=uv*2.13+vec2(phase.y,phase.y-3.4*age);
      }`,
    fragmentShader:`
      uniform float day,gust;
      varying vec2 offset,grain;
      varying float opacity;
      ${noise}
      void main(){
        float n=.54*field(grain)+.3*field(grain*2.64)+.16*field(grain*6.67);
        float d=dot(offset,offset)-n*.62;
        float alpha=opacity*(1.-smoothstep(-.27,.52,d))*smoothstep(.05,.83,n);
        vec3 vapor=mix(vec3(.08,.12,.18),vec3(1.65,1.78,1.9),day);
        gl_FragColor=vec4(vapor*(1.-.44*gust)*(.78+.44*n),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name=material.name;
  return mesh;
}

// Short turned fittings with a calibrated dial and red needle, facing south.
function dial(k,{beam,face},x,y,z,angle) {
  const cap=(m,lo,hi,r)=>beam(m,[x,y,z+lo],[x,y,z+hi],r,r,16);
  cap(k.iron,0,.068,.137);
  cap(k.brass,.068,.097,.128);
  cap(k.marble,.097,.104,.113);
  const p=(a,r)=>[x+Math.sin(a)*r,y+Math.cos(a)*r,z+.108];
  const pts=[],uv=[],[[u,v],[U],,[,V]]=k.prints.charts.dial;
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    pts.push([x+.111*Math.sin(a),y+.111*Math.cos(a),z+.106]);
    uv.push([(u+U+(U-u)*Math.sin(a))/2,(v+V+(V-v)*Math.cos(a))/2]);
  }
  face(k.prints.material,pts,[0,0,1],1,uv);
  face(k.tomato,[p(angle+.43,.026),p(angle-.43,.026),p(angle,.088)],[0,0,1]);
  cap(k.iron,.103,.115,.012);
}

// Feed from both end tanks, run above the aisle and drop at the rear of
// each hood. A break at 4 m keeps the hangers attached to the roof group.
function sapLines(k,{beam,lathe},stacks,layout){
  const h=3.52,z=21.16;
  const feed=(a,b)=>beam(k.steel,a,b,.069,.069,10);
  const tanks=layout.props.filter(p=>p.kind==='tank'&&p.z<26);
  const start=tanks[0].x,end=tanks[1].x;
  feed([start,h,z],[end,h,z]);
  const couple=(x,y,z)=>lathe(k.brass,x,y,z,[[-.054,.103],[.054,.103]],10);
  for(const p of tanks){
    feed([p.x,h,z],[p.x,h,p.z]);
    feed([p.x,h,p.z],[p.x,p.y+p.h,p.z]);
    for(const v of [p.h+.08,h-.18])couple(p.x,v,p.z);
    for(const a of [z,p.z])lathe(k.iron,p.x,h,a,[[-.099,.104],[.093,.104]],10);
  }
  for(const p of layout.props){
    if(p.kind!=='evaporator')continue;
    const Z=p.z-.57;
    for(const s of sides){
      const x=p.x+.24*p.w*s;
      feed([x,h,z],[x,h,Z]);
      feed([x,h,Z],[x,p.h,Z]);
      for(const v of [h-.12,p.h+.09])couple(x,v,Z);
      for(const direction of sides){
        beam(k.brass,[x+direction*.15,h,z],[x+direction*.23,h,z],.102,.102,10);
      }
      lathe(k.iron,x,h,Z,[[-.086,.098],[.088,.098]],10);
    }
  }
  const roof=layout.roofs.find(r=>r.id==='barn');
  for(let i=1;i<=5;i++){
    const x=roof.x0+.04+(roof.x1-roof.x0-.08)*i/7;
    beam(k.iron,[x,h,z],[x,4,z],.024);
    stacks.beam(k.iron,[x,4,z],[x,roof.h-.19,z],.024);
    beam(k.iron,[x-.045,h,z],[x+.045,h,z],.095,.095,10);
  }
}

function handwheel(k,{beam},x,y,z,r){
  const point=(i,d)=>[x+Math.cos(i*tau/16)*d,y+Math.sin(i*tau/16)*d,z];
  for(let i=0;i<16;i++){
    beam(k.tomato,point(i,r),point(i+1,r),.018);
    if(i%4===0)beam(k.tomato,[x,y,z],point(i,r),.014);
  }
  beam(k.brass,[x,y,z-.078],[x,y,z+.027],.039,.039,8);
}

function nameplate(k,{box,face},id,x,y,z,w,h){
  box(k.iron,x-w/2-.013,y-h/2-.013,z-.061,x+w/2+.013,y+h/2+.013,z);
  const p=(u,v)=>[x+u*w,y+v*h,z+.004];
  face(k.prints.material,[p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5)],[0,0,1],1,k.prints.charts[id]);
}

function drain(k,{beam,box},x,y,z){
  beam(k.steel,[x,y,z-.116],[x,y,z+.017],.081,.081,10);
  beam(k.brass,[x,y,z],[x,y-.251,z],.058,.058,10);
  beam(k.iron,[x,y-.209,z],[x,y-.265,z],.069,.069,10);
  box(k.tomato,x-.142,y+.088,z-.024,x+.142,y+.125,z+.024);
  box(k.iron,x-.015,y+.041,z-.015,x+.015,y+.09,z+.015);
}

export function tank(k,draw,{x,y,z,w,h,d}) {
  const {lathe,beam}=draw,r=Math.min(w,d)/2;
  const ring=(m,profile,sides=28)=>lathe(m,x,y,z,profile.map(([v,t])=>[h*v,t*r]),sides);
  for(const a of [-1,1]) for(const b of [-1,1]) {
    const foot=[x+a*r*.53,y,z+b*r*.53];
    beam(k.iron,foot,[foot[0],y+.19*h,foot[2]],.053);
  }
  ring(k.steel,[[.08,.43],[.139,.84],[.17,.877],[.861,.877],[.89,.851],[.96,.35],[.966,.19]]);
  for(const v of [.182,.846]) ring(k.iron,[[v,.879],[v+.014,.88]]);
  ring(k.steel,[[.51,.885],[.519,.885]]);
  ring(k.iron,[[.958,.24],[.98,.24]],18);
  ring(k.steel,[[.98,.26],[1,.24]],18);
  const q=(t,v,u)=>[x+t*r,y+v*h,z+u*r];
  beam(k.brass,q(-.37,.18,.84),q(-.37,.75,.84),.036,.036,10);
  for(const v of [.18,.75]) beam(k.iron,q(-.37,v,.72),q(-.37,v,.88),.055,.055,10);
  beam(k.steel,q(0,.178,.84),q(0,.178,.98),.061,.061,12);
  beam(k.brass,q(0,.178,.959),q(0,.089,.959),.045,.045,10);
  beam(k.iron,q(0,.19,.945),q(0,.218,.945),.019);
  beam(k.tomato,q(-.118,.218,.945),q(.118,.218,.945),.022);
  dial(k,draw,...q(0,.728,.855),-2.08+.12*Math.sin(x+z));
  // Index marks on the sight glass and the attached batch plaque.
  for(let i=0;i<=10;i++){
    const v=.24+.043*i;
    beam(k.steel,q(-.365,v,.843),q(i%5?-.307:-.274,v,.843),.007);
  }
  nameplate(k,draw,'sap',x+.106,y+h*.374,z+.913,.756,.177);
  for(let i=0;i<8;i++){
    const a=tau*i/8,dx=Math.sin(a),dz=Math.cos(a);
    const at=(r,v)=>[x+dx*r,y+h*v,z+dz*r];
    beam(k.iron,at(.87,.807),at(.87,.878),.042,.042);
    beam(k.brass,at(.894,.83),at(.927,.83),.023,.023,6);
  }
}

function evaporator(k,draw,stacks,p,fire,mouths,lamps) {
  const {box,beam,face,lathe}=draw,{x,y,z,w,d,h}=p;
  const front=z+d/2,back=z-d/2,top=y+h;
  const shell=(mat,lo,hi,pad,shade=1)=>box(mat,x-w/2+pad,y+lo,back+pad,x+w/2-pad,y+hi,front-pad,{shade});
  shell(k.iron,.09,.182,.078);
  shell(k.rust,.18,1.074,.115,.79);
  shell(k.iron,1.067,1.136,.026);
  shell(k.steel,1.131,1.526,.079);
  shell(k.iron,1.52,1.573,.035);
  for (const i of [-1,0,1]) for(const side of sides) {
    const X=x+i*(w/2-.19),Z=z+side*(d/2-.19);
    box(k.iron,X-.083,y,Z-.083,X+.083,y+.18,Z+.083);
  }
  for (const s of sides) {
    const X=x+s*w*.24;
    // Two hoods, sloped shoulders, folded seams and steel flues.
    const roof=(a,b,rise)=>[X+a*(w*.231-.43*rise),
      top-(1-rise)*(h-1.571),z+b*(d*.45-.36*rise)-.105*rise];
    for(const t of sides) {
      face(k.steel,[roof(-1,t,0),roof(1,t,0),roof(1,t,1),roof(-1,t,1)],[0,.5,t]);
      face(k.steel,[roof(t,-1,0),roof(t,1,0),roof(t,1,1),roof(t,-1,1)],[t,.5,0]);
      beam(k.iron,roof(t,-1,1),roof(t,1,1),.019);
      beam(k.iron,roof(-1,t,1),roof(1,t,1),.019);
      for(const u of sides) beam(k.steel,roof(t,u,0),roof(t,u,1),.026);
    }
    face(k.steel,[roof(-1,-1,1),roof(1,-1,1),roof(1,1,1),roof(-1,1,1)]);
    const Z=z-.16;
    lathe(k.steel,X,top,Z,[[0,.337],[.11,.337],[.22,.22],[4-top,.22]],24);
    stacks.lathe(k.steel,X,4,Z,[[0,.22],[5.49,.22]],24);
    for(const v of [3,4,5.5,7.94,9.28]) (v<4?draw:stacks).lathe(k.iron,X,v,Z,[[0,.241],[.058,.241]],20);
    stacks.lathe(k.iron,X,9.49,Z,[[0,.205],[.01,.205]],20);
    mouths.push([X,9.5,Z]);
    dial(k,draw,X,y+1.326,front-.081,.75+.098*Math.cos(X));
    // Inspection hatches sit flush on the sloping hood. The folded
    // outline, two hinges and pull bar stand proud of the sheet metal.
    const plate=(a,v,d)=>{const p=roof(a,1,v);p[2]+=d;return p;};
    face(k.iron,[plate(-.52,.23,.012),plate(.52,.23,.012),plate(.52,.8,.012),plate(-.52,.8,.012)],[0,.5,1]);
    for(const u of sides){
      beam(k.brass,plate(u*.52,.23,.025),plate(u*.52,.8,.023),.014);
      beam(k.steel,plate(u*.31,.725,.029),plate(u*.48,.725,.029),.028,.028,8);
      beam(k.steel,plate(.207*u,.42,.027),plate(.207*u,.42,.116),.019);
    }
    face(k.steel,[plate(-.49,.26,.018),plate(.49,.26,.018),plate(.49,.76,.018),plate(-.49,.76,.018)],[0,.5,1],.7);
    beam(k.brass,plate(-.23,.42,.114),plate(.23,.42,.114),.023,.023,8);
    // Flue damper with a red handwheel and compression bands.
    lathe(k.brass,X,top+.024,Z,[[0,.349],[.052,.349]],18);
    for(const v of [2.535,2.856])lathe(k.brass,X,v,Z,[[0,.237],[.04,.237]],16);
    beam(k.iron,[X,2.714,Z+.179],[X,2.714,Z+.32],.059,.059,10);
    handwheel(k,draw,X,2.714,Z+.375,.166);
    // Cast doors and inset flame grilles. Their front edge stays within
    // the boiler's cover box even where the hand levers cross the grate.
    const slab=(mat,u,v,t,W,H,D)=>box(mat,X+u-W/2,y+v-H/2,front-t-D/2,X+u+W/2,y+v+H/2,front-t+D/2);
    slab(k.black,0,.605,.101,1.54,.838,.048);
    slab(k.iron,0,.633,.064,1.32,.67,.037);
    slab(k.shadow,0,.652,.038,1.18,.544,.023);
    const at=(u,v)=>[X+u,y+v,front-.024];
    face(fire,[at(-.548,.422),at(.548,.422),at(.548,.877),at(-.548,.877)],[0,0,1],1,
      [[0,0],[1,0],[1,1],[0,1]]);
    for(let i=-4;i<=4;i++) slab(k.iron,i*.118,.65,.014,.033,.511,.02);
    for(const u of sides) {
      for(const v of [.399,.886]) slab(k.brass,.708*u,v,.059,.114,.084,.09);
      slab(k.steel,u*.778,.627,.043,.056,.36,.05);
    }
    for(let i=-3;i<=3;i++) slab(k.rust,i*.14,.254,.069,.076,.055,.025);
    const center=X+.6*s;
    beam(k.brass,[center-.29,1.327,front-.031],[center+.29,1.327,front-.031],.019,.019,8);
    for(const d of sides){
      const a=center+d*.248;
      beam(k.iron,[a,1.327,front-.092],[a,1.327,front-.031],.024);
      for(const v of [1.186,1.462])beam(k.iron,[a,v,front-.087],[a,v,front-.062],.021,.021,6);
    }
    lamps.push({x:X,y:y+.718,z:front+.62,color:0xff701e,power:.45});
  }
  nameplate(k,draw,'boil',x,1.32,front-.043,.838,.178);
  drain(k,draw,x,.815,front-.082);
  for(const s of sides) {
    const X=x+s*(w/2-.036);
    beam(k.iron,[X,y+.187,back+.114],[X,y+.187,front-.114],.057);
    for(let i=-4;i<=4;i++) box(k.iron,X-.055,y+.39,z+i*.156-.032,X+.055,y+.903,z+i*.156+.032);
  }
}

export function boilers(G,layout,k,draw,stacks) {
  const T=G.THREE,clock={value:0},fire=firebox(T,clock),lampSites=[],mouths=[];
  sapLines(k,draw,stacks,layout);
  for(const p of layout.props) if(p.kind==='evaporator') evaporator(k,draw,stacks,p,fire,mouths,lampSites);
  return {lampSites,vapor:steam(T,mouths,clock),update(dt){clock.value+=dt;}};
}
