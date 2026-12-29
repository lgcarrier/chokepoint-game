import {hangingBanner} from './festival.js';
import {nightshiftSedan} from '../../shared/nightshift-art.js';
import {marqueeVan} from '../../shared/marquee-exterior.js';
import {kowloonBoard} from '../kowloon/kowloon-art.js';

// One refrigerated drinks display, lit from behind the product rows.
// The physical coin slot, buttons and pickup door sit in front of the print.
function beveragePrint(T){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=768;
  const c=canvas.getContext('2d');
  c.fillStyle='#c3e1f4';c.fillRect(0,0,1024,768);
  c.fillStyle='#a9cbe1';c.fillRect(1024,0,1024,768);
  const colors=['#1465af','#86a62a','#d53827','#ff9e29','#351214','#0cb5c0','#214ba4','#da4665'];
  const labels=['水','緑茶','太陽','みかん','珈琲','ソーダ','ICE','桃'];
  for(let n=0;n<2;n++)for(let i=0;i<3;i++)for(let j=0;j<9;j++){
    const x=n*1024+j*111+30,y=i*256,a=n?(3*j+5*i+7)%8:(j+2*i)%8;
    c.save();c.translate(x,y);
    const bottle=a<2||a===5;
    c.fillStyle='#7c8b99';c.fillRect(5,51,77,158);
    c.fillStyle=colors[a];c.fillRect(6,58,75,144);
    if(bottle){
      c.fillRect(23,14,42,47);c.fillStyle='#285977';c.fillRect(20,4,48,21);
      c.fillStyle='#f6fbfd';c.fillRect(10,71,67,19);c.fillRect(17,93,53,5);
    }else{
      c.fillStyle='#fffac8';c.beginPath();c.ellipse(43,86,22,18,0,0,6.284);c.fill();
      c.fillStyle=colors[a];c.fillRect(21,84,44,7);
    }
    c.fillStyle='#fff';c.font='bold 33px sans-serif';c.textAlign='center';
    c.fillText(labels[a],44,136,69);
    c.fillRect(14,151,60,4);c.fillRect(23,164,42,2);
    const g=c.createLinearGradient(5,0,81,0);
    for(const [t,color] of [[0,'#0005'],[.26,'#fff8'],[.46,'#fff0'],[1,'#0006']])g.addColorStop(t,color);
    c.fillStyle=g;c.fillRect(4,51,78,158);
    c.fillStyle=i===2&&!n?'#c33419':'#0c58b5';c.fillRect(-8,209,106,38);
    c.fillStyle='#fff';c.font='bold 24px sans-serif';c.fillText('¥1'+(a%3+2)+'0',44,237);
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshBasicMaterial({map,name:'yokocho-vending'});
}

function vehicles({T,draw,kit:k,press,cuboid:c,lamps,glow}){
  const black=k.iron.clone();black.name='yokocho-taxi';black.color.setHex(0x313946);black.roughness=.21;
  const lens=k.red.clone();lens.name='yokocho-tail-lamp';lens.emissive.setHex(0xff2014);lens.emissiveIntensity=1.5;
  const vinyl=(key,pts,n)=>draw.polygon(press.material,pts,n,1,press.uv(key));
  // Sample the same shop lighting volume as the road. Offset the reflected
  // ray for each glass angle, without rendering a second copy of the scene.
  const glass=k.glass.clone();glass.name='yokocho-smoked-glass';glass.color.setHex(0x243142);
  glass.customProgramCacheKey=()=>'yokocho-smoked-glass';
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 incident=normalize(kwWorld-cameraPosition);
      vec3 windowNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 glint=reflect(incident,windowNormal);
      vec4 signs=district(kwWorld+glint*5.4);
      vec4 skyline=district(kwWorld+glint*9.1);
      float edge=pow(1.-abs(dot(windowNormal,incident)),3.);
      reflectedLight.indirectSpecular+=(signs.rgb*(.066+signs.a*.46)+skyline.rgb*.085)*(.77+edge);
    `);
  };
  const kit={...k,carBlue:black,carOlive:black,chalk:k.white,metal:k.chrome,contact:null,van:k.paint,
    frame:k.iron,chassis:k.steel,ink:k.rubber,lamp:k.white,windshield:glass,brass:k.chrome,
    enamel:k.iron,sash:k.steel,wheelBright:k.chrome,
    streetChart(body,index,points,n){vinyl('fleet',points,n);}};
  const mesh={
    face:(m,...args)=>{if(m)draw.polygon(m,...args);},
    box:(m,x,y,z,X,Y,Z)=>draw.box(m,[x,y,z],[X,Y,Z]),
    beam(m,a,b,r,d,n){
      if(!n)return draw.beam(m,a,b,r,d);
      const p=new T.Vector3(...a),axis=new T.Vector3(...b).sub(p);
      const geo=new T.CylinderGeometry(r,d,axis.length(),n),obj=new T.Mesh(geo,m);
      obj.position.copy(p.addScaledVector(axis,.5));
      obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
      draw.model(obj);geo.dispose();
    }
  };
  function plate(x,z,y,side,id){
    c(k.chrome,x,y-.014,z,.023,.206,.382);
    const pt=(u,h)=>[x+side*.016,y+h,z-u*side];
    vinyl('plate'+id,[pt(-.18,0),pt(.18,0),pt(.18,.174),pt(-.18,.174)],[side,0,0]);
  }
  function taxi(prop){
    nightshiftSedan(mesh,kit,prop);
    const [x,,z]=prop.position;
    // Follow the original sedan's A and C pillars. Lines across the rear
    // windscreen are heater traces, with a small chrome reveal at the base.
    for(const s of [-1,1]){
      const side=(dx,y,d)=>[x+dx,y,z+s*d];
      const rail=(a,b,w,m=k.chrome)=>draw.beam(m,side(...a),side(...b),w);
      rail([-1.108,.877,.884],[-.507,1.392,.71],.039);
      rail([-.507,1.392,.71],[.714,1.437,.693],.041);
      rail([.714,1.437,.693],[1.38,.869,.883],.044);
      rail([.108,.865,.889],[.07,1.41,.712],.064,k.iron);
      rail([-1.08,.85,.888],[1.367,.85,.888],.024);
      for(const dx of [-1.041,.113,1.09])rail([dx,.4,.875],[dx,.841,.889],.018,k.rubber);
      for(const dx of [-1.472,1.472]){
        const ring=(r,a,d)=>side(dx+r*Math.cos(a),.358+r*Math.sin(a),d);
        for(let j=0;j<9;j++){
          const a=j*Math.PI*2/9;
          draw.polygon(k.iron,[ring(.062,a,.891),ring(.148,a,.891),ring(.148,a+.48,.891),ring(.062,a+.48,.891)],[0,0,s],.36);
        }
        mesh.beam(k.steel,side(dx,.358,.887),side(dx,.358,.898),.061,.061,10);
      }
      c(k.chrome,x,.378,z+s*.872,2.248,.041,.027);
      const decal=(u,v)=>side(.491+u*s,.525+v,.887);
      vinyl('taxi',[decal(-.247,-.105),decal(.247,-.105),decal(.247,.104),decal(-.247,.104)],[0,0,s]);
      c(k.iron,x-2.232,.492,z+s*.593,.074,.257,.448);
      for(const v of [.522,.602])c(lens,x-2.277,v,z+s*.632,.024,.057,.326);
      c(k.amber,x-2.28,.672,z+s*.632,.018,.028,.329);
      c(k.chrome,x+2.269,.507,z+s*.593,.04,.032,.456);
      glow(x-2.31,.598,z+s*.635,0xff3425,.525);
      lamps.push([x-2.35,.56,z+s*.61,0xff2a17,.64,3.5]);
      plate(x+s*2.25,z,.498,s,x%3);
    }
    const flag=(u,v)=>[x+1.30-.17*v,.952+.142*v,z+.55-.241*u];
    vinyl('meter',[flag(0,0),flag(1,0),flag(1,1),flag(0,1)],[1,1,0]);
    for(let i=1;i<7;i++){
      const t=i/7,X=x-1.114+.598*t,Z=.86-.18*t,Y=.882+.506*t;
      draw.beam(k.iron,[X,Y,z-Z],[X,Y,z+Z],.012);
    }
    c(k.chrome,x-2.246,.737,z,.031,.024,1.461);
    c(k.rubber,x-2.224,.319,z,.143,.129,1.583);
    c(k.chrome,x-2.247,.422,z,.098,.039,1.595);
    for(let i=0;i<5;i++)c(k.chrome,x+2.23,.412+i*.072,z,.03,.019,.85);
    for(const t of [-.47,.19])draw.beam(k.rubber,[x+1.39,.878,z+t-.256],[x+1.194,1.05,z+t+.237],.022);
  }
  return {van:p=>{
    marqueeVan(mesh,kit,p);
    const [x,,z]=p.position;
    c(k.chrome,x+2.327,1.319,z,.026,.023,1.91);
    c(k.iron,x+2.338,1.424,z,.046,.05,1.94);
    c(k.chrome,x+2.513,.83,z,.208,.034,2);
    c(k.chrome,x+2.388,1.153,z,.066,.051,1.33);
    c(k.iron,x+2.388,1.074,z,.036,.154,.163);
    c(k.chrome,x+2.414,1.102,z,.029,.104,.115);
    for(const s of [-1,1]){
      const Z=z+s*.736;
      c(k.amber,x+2.509,1.03,z+s*.945,.039,.134,.071);
      c(k.iron,x+2.532,.697,z+s*.694,.065,.123,.288);
      c(k.chrome,x+2.568,.726,z+s*.694,.019,.056,.193);
      for(const d of [-1,1])c(k.steel,x+2.521,1.011,Z+d*.075,.02,.179,.012);
      c(k.iron,x+2.376,1.34,Z,.052,.114,.047);
      glow(x+2.537,1.102,Z,0xfff1b7,.91);
      lamps.push([x+3.03,.76,Z,0xffdf96,.26,4.93]);
    }
    plate(x+2.654,z,.679,1,1);plate(x-2.684,z,.59,-1,1);
  },taxi};
}

export function fixtures(ctx){
  const {T,draw,kit:k,layout,sign,cuboid:c,place,lamps,glow,shadow,press}=ctx;
  const drinks=beveragePrint(T),cars=vehicles(ctx);
  for(const p of layout.props){
    const {kind,position:[x,y,z],size:[w,h,d]}=p;
    if(kind==='crate'&&y!==.5)place('crate_wood',x,y,z,0,p.size);
    else if(kind==='column'){
      c(k.steel,x,0,z,.28,h,.28);c(k.iron,x,0,z,.38,.35,.38);
      c(k.chrome,x,3.95,z,.36,.45,.36);c(k.amber,x,4.35,z,.4,.09,.4);
    }else if(kind==='van'||kind==='taxi'){
      cars[kind](p);
      if(kind==='taxi'){
        c(k.iron,x,1.39,z,.66,.086,.25);
        c(k.amber,x,1.476,z,.59,.19,.222);
        for(const s of [-1,1]){
          kowloonBoard(draw,k,sign('TAXI','amber'),x,1.572,z+s*.126,0,s,.57,.18);
          c(k.yellow,x,.671,z+s*.867,3.63,.064,.027);
          for(const t of [-1,1])c(k.chrome,x+t*.67,.798,z+.875*s,.195,.034,.022);
          c(k.iron,x+1.08,.88,z+.878*s,.239,.12,.155);
        }
        lamps.push([x+2.4,.62,z,0xffcd89,.79,5]);
      }
    }else if(kind==='vending'){
      const [nx,nz]=p.facing,pt=(u,v,t)=>[x+u*nz+t*nx,y+v,z-u*nx+t*nz];
      const box=(m,u,v,t,W,H,D)=>c(m,...pt(u,v,t),nx?D:W,H,nx?W:D);
      for(const s of [-1,1]){
        const u=.6*s;
        box(k.rubber,u,0,0,1.1,.12,.73);
        box(s<0?k.red:k.steel,u,.12,-.021,1.18,1.87,.826);
        box(k.iron,u,1,.404,1.09,.86,.04);
        const edge=s<0?0:.5;
        draw.polygon(drinks,[pt(u-.51,1.05,.428),pt(u+.51,1.05,.428),pt(u+.51,1.81,.428),pt(u-.51,1.81,.428)],
          [nx,0,nz],1,[[edge,0],[edge+.5,0],[edge+.5,1],[edge,1]]);
        for(let i=-4;i<=4;i++)box(i%2?k.amber:k.cyan,u+i*.107,.96,.43,.067,.024,.022);
        box(k.iron,u,.26,.403,.84,.236,.056);box(k.rubber,u,.31,.44,.72,.14,.022);
        box(k.chrome,u+.28,.63,.42,.36,.27,.044);box(k.iron,u+.3,.69,.449,.25,.16,.014);
        box(k.cyan,u+.29,.75,.458,.185,.028,.01);
        for(let i=0;i<5;i++)box(k.iron,u-.26,.61+.041*i,.401,.44,.018,.027);
        box(s<0?k.white:k.cyan,u,1.85,.417,1.06,.035,.027);
        const side=(d,v)=>pt(1.196*s,v,d*s);
        draw.polygon(press.material,[side(.345,.194),side(-.345,.194),side(-.345,1.923),side(.345,1.923)],
          [s*nz,0,-s*nx],1,press.uv(s<0?'soda0':'soda1'));
        for(const v of [1.287,1.536])box(k.chrome,u,v,.433,1.048,.012,.017);
        for(const dx of [-.541,.541])box(k.chrome,u+dx,.19,.398,.022,1.743,.049);
        box(k.rubber,u-.246,.555,.393,.517,.296,.024);
        box(k.yellow,u+.401,.869,.406,.124,.055,.019);
        box(k.rubber,u+.42,.883,.418,.054,.031,.014);
        box(k.steel,u,.249,.451,.774,.039,.018);
        box(k.chrome,u,.161,.411,1.074,.016,.046);
      }
      lamps.push([...pt(0,1.44,.68),0x8ee8ff,1.25,5]);glow(...pt(0,1.45,.51),0xa5eaff,1.03);
    }else continue;
    shadow(x,y,z,w,d);
  }
}

// Pressed safety glass. The rolled panes have a faint wire lattice and
// collect beads along the ribs in rain. One material spans the entire vault.
function wiredGlass({T,climate}){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#537887';g.fillRect(0,0,512,512);
  g.strokeStyle='#172e4299';g.lineWidth=1.7;
  for(let i=-512;i<=512;i+=64){
    g.beginPath();g.moveTo(i,0);g.lineTo(i+512,512);g.moveTo(i,512);g.lineTo(i+512,0);g.stroke();
  }
  const mist=g.createLinearGradient(0,0,512,0);
  for(const [t,col] of [[0,'#cbdedda6'],[.09,'#95b9cc44'],[.5,'#63adcd09'],[.94,'#95b9cc4a'],[1,'#ebf4e599']])
    mist.addColorStop(t,col);
  g.fillStyle=mist;g.fillRect(0,0,512,512);
  if(climate.weather==='rainstorm'){
    let seed=380;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let j=0;j<1750;j++){
      const x=random()*512,y=random()*512,r=.6+random()**3*3.6;
      g.fillStyle='#19273088';g.beginPath();g.ellipse(x,y,r*1.63,r,0,0,6.284);g.fill();
      g.fillStyle='#effffeaf';g.fillRect(x-r,y,r*1.4,r*.6);
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return new T.MeshStandardMaterial({name:'yokocho-wired-glass',map,roughness:.23,metalness:.19,
    emissive:0x112c44,transparent:true,opacity:.64,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
}

export function glassStreet(ctx){
  const {layout,high,kit:k,lamps,glow}=ctx,{panes,arch}=layout,{beam}=high;
  const glass=wiredGlass(ctx);
  for(const [i,pane] of panes.entries()){
    const u=i%2*.5;
    high.polygon(glass,pane,[0,1,0],1,[[u,0],[u,10],[u+.5,10],[u+.5,0]]);
  }
  const patina=k.iron.clone();patina.name='yokocho-enamel';patina.color.setHex(0x17414b);
  const brass=k.chrome.clone();brass.name='yokocho-bridge-brass';brass.color.setHex(0xf9ad4a);
  for(let i=0;i<=16;i+=2)beam(patina,arch(i,32),arch(i,46),i%4?.052:.1,.085);
  for(let j=0;j<=10;j++){
    const z=32+j*1.4,end=j===0||j===10;
    for(let i=0;i<16;i++){
      const a=arch(i,z),b=arch(i+1,z);
      beam(patina,a,b,end?.22:.094,end?.21:.118);
      if(end){
        const under=([x,y,Z])=>[x,y-.12,Z];
        beam(brass,under(a),under(b),.241,.048);
        if(i>0)beam(brass,[a[0],4.62,z],under(a),.044);
      }
    }
    if(j%2!==0)continue;
    beam(patina,[45,4.57,z],[55,4.57,z],.15,.16);
    for(const s of [-1,1]){
      const x=50+s*3.5;
      beam(patina,[x-.76,4.435,z],[x+.76,4.435,z],.23,.17);
      beam(k.white,[x-.68,4.342,z],[x+.68,4.342,z],.13,.036);
      lamps.push([x,4.18,z,0xffdfa8,.94,7.6]);glow(x,4.32,z,0xffdeb5,1.04);
      if(!end){
        const at=(h,v)=>[50+s*h,v,z];
        beam(k.steel,at(.04,4.63),at(2.5,5.5),.058);
        beam(k.steel,at(2.5,4.63),at(.04,5.95),.058);
      }
    }
  }
  for(const s of [-1,1]){
    const x=50+s*5;
    beam(patina,[x,4.58,32],[x,4.58,46],.34,.36);
    beam(brass,[x,4.38,32],[x,4.38,46],.355,.055);
    beam(k.cyan,[x,4.334,32],[x,4.334,46],.079,.027);
    for(const [i,z] of [32.6,39.5,45.8].entries()){
      const post=(m,y,Y,d)=>beam(m,[x,y,z],[x,Y,z],d);
      post(patina,.35,4.36,.295);
      for(const v of [.41,.54,2.84,3.01,3.88,4.14])post(brass,v,v+.061,.337);
      for(const a of [-1,1])beam(brass,[x-.15*s,.59,z+a*.108],[x-.15*s,2.83,z+a*.108],.018);
      beam(patina,[x,3.65,z],[x-.82*s,4.47,z],.103);
      for(const d of [-1,1])if(z+d>32&&z+d<46)beam(patina,[x,3.48,z],[x,4.45,z+d],.11);
      const Z=z+(i===0?.36:i===2?-.36:0);
      beam(brass,[x,4.07,Z],[x-s*1.04,4.07,Z],.046);
      beam(patina,[x,4.31,Z],[x,3.99,Z],.071);
      hangingBanner(ctx,(u,v,d)=>[x-s*.62+u,4.04+v,Z+d],.73,1.72,(i+Number(s>0))%2);
    }
  }
}
