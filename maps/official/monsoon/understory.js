// One opaque leaf chart for the beds by the water. The UV seam along
// the midrib folds with each leaf and the veins arc towards the tip.
function leafChart(T) {
  const n=256,pixels=new Uint8ClampedArray(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=Math.abs((i+.5)/n-.5)*2,v=j/n;
    const vein=2*Math.PI*(v*27-.71*u-1.91*u*u+.04*Math.sin(51*v+7*u));
    const rib=Math.max(0,1-u*(15+44*v));
    const tone=(.40+.77*Math.sqrt(v))*(.96+.053*Math.sin(vein)+.041*Math.sin(vein*3)+.16*u);
    pixels.set([tone*(54+87*v*v+68*rib),tone*(124+52*v+48*rib),tone*(78-23*v+14*rib),255],4*(j*n+i));
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return new T.MeshStandardMaterial({map,name:'monsoon-ginger',vertexColors:true,
    side:T.DoubleSide,roughness:.49});
}

export function understory(T,draw,kit,layout){
  // Independent stream so embellishing a bed never moves a tree or a rock.
  let seed=5915;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const {sin,cos,PI}=Math,leaf=leafChart(T),up=[0,1,0];

  // Two bent halves, shaded at the root. Width and fall increase as
  // the younger upright leaves unfurl into the wider, lower whorl.
  function rosette(x,y,z,w,h,count){
    const phase=random()*PI*2;
    for(let i=0;i<count;i++){
      const a=phase+2.4*i+.4*random(),age=i/count;
      const reach=w*(.35+.63*age)*(.78+.22*random());
      const lift=h*(1-.69*age)*(.76+.24*random());
      const twist=(random()-.5)*.32,breadth=w*(.12+.075*random());
      const shade=.83+random()*.65;
      const p=(t,s=0)=>{
        const u=reach*t*(.54+.46*t),v=breadth*s+twist*w*t*t;
        const bend=lift*t+4*h*t*(1-t)*(.17+.14*age);
        return [x+cos(a)*u-sin(a)*v,y-.019+bend-.28*breadth*Math.abs(s),z+sin(a)*u+cos(a)*v];
      };
      const root=p(0),mid=p(.39),cap=p(.76),tip=p(1);
      for(const side of [-1,1]){
        const u=.5+.5*side,a=p(.39,side),b=p(.76,side*.77);
        draw.face(leaf,[root,mid,a],up,shade,[[.5,0],[.5,.39],[u,.39]]);
        draw.face(leaf,[mid,cap,b,a],up,shade,[[.5,.39],[.5,.76],[u,.76],[u,.39]]);
        draw.face(leaf,[cap,tip,b],up,shade,[[.5,.76],[.5,1],[u,.76]]);
      }
    }
  }

  // Coral torch ginger. Each whorl of cupped bracts is smaller and
  // lighter than the last. Draw the stalk down into the planting bed.
  function torch(x,y,z,h){
    const a=random()*2*PI,dx=.14*cos(a)*h,dz=.14*sin(a)*h;
    draw.beam(kit.leaf,[x,y-.017,z],[x+dx,y+h,z+dz],.012,.012,3);
    for(let j=0;j<10;j++){
      const t=j/10,d=a+2.4*j,r=.117*(1-.66*t)*h;
      const p=(u,v,b)=>[x+dx+r*(u*cos(d)-v*sin(d)),y+h*(1+.17*t+b),z+dz+r*(u*sin(d)+v*cos(d))];
      const m=j<5?kit.tomato:j<9?kit.bloom:kit.lemon;
      const foot=p(0,0,-.064),tip=p(1.24,0,.049),center=p(.84,0,-.027);
      for(const s of [-1,1])draw.face(m,[foot,p(.61,.56*s,.02),tip,center],up,1+.55*t);
    }
  }

  // Stay inside the palm planters, with the underplanting below the
  // sightline over the wall. The central coconut stem remains exposed.
  for(const [x,y,z] of layout.palms){
    const offset=Math.floor(random()*4);
    for(let i=0;i<8;i++){
      const a=i*PI/4,u=x+.63*cos(a),v=z+.63*sin(a);
      rosette(u,y,v,i%2?.57:.47,.32+.29*random(),9);
      if((i+offset)%3===0)torch(u,y,v,.47+.16*random());
    }
  }

  // Root the edge plants at their respective garden grades. Keep the
  // east bridge portal, the infinity lip and all walkable paving clear.
  function bank(x,z,X,Z,y,Y,count){
    for(let i=0;i<count;i++){
      const t=(i+.21+.58*random())/count;
      const u=x+(X-x)*t,v=z+(Z-z)*t,b=y+(Y-y)*t;
      const h=.62+.71*random();
      rosette(u,b,v,.55+.41*random(),h,9);
      if(i%3!==0)torch(u,b,v,h*(.79+.25*random()));
    }
  }
  bank(32.4,35.63,41.35,35.63,1.45,1.45,11);
  bank(52.7,35.63,61.52,35.63,1.45,1.45,10);
  bank(31.62,54.45,31.62,59.9,1.34,1.34,6);
  bank(50.68,60.34,61.83,60.34,1.43,1.43,12);
  bank(32.8,25,42.95,25,2.15,2.15,11);
  bank(51,25,62.93,25,2.15,2.15,13);
  bank(25,55.4,25,75.1,1.34,1.34,17);
  bank(8.36,15,31.85,15,2.33,2.33,20);
  bank(36,60.56,36,75.35,1.34,1.34,13);
  bank(56.91,82,56.91,89,.516,-.096,7);
  // The short stone shelves beside the spill leave the view over the
  // infinity edge clear, with the flowers confined to each end.
  for(const [z,height] of [[16.67,1.95],[17.63,1.95],[18.82,1.95],[20.11,1.95],
    [33.77,2.57],[34.5,2.57],[35.32,2.57]]){
    const h=.71+.38*random();
    rosette(7.38,height,z,.61,h,12);
    torch(7.38,height,z,h);
  }
}
