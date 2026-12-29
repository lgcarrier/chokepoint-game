// Project one fitted rig into the same native 384×256 coordinates as the
// whole-body bake. Positive depth faces the viewer. Resolve overlaps in
// depth so an outstretched arm never inherits a head or stomach multiplier.
import {rows,bodies,arms,panels} from './operator-data.js';
import {operatorTilt} from '../sprites/operator-pose.js';

const indices=atob(rows),body=atob(bodies),grip=atob(arms),masks=atob(panels);
const cache=new Map();
const pixels=256/2.25, centre=(.92-.5)*2.25;
const word=i=>indices.charCodeAt(i)+256*indices.charCodeAt(i+1);
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);

function project(row,view){
  const core=word(row*4),hands=word(row*4+2);
  if(core===65535)return;
  let i=core*63,j=hands*12;
  const sway=body.charCodeAt(i++)-128,rise=body.charCodeAt(i++)-128,low=!!body.charCodeAt(i++);
  const pole=view>=8,d=pole?4:Math.min(view,8-view);
  const cos=Math.cos(view*Math.PI/4),sin=Math.sin(view*Math.PI/4),dx=Math.round(sway*cos);
  function point(data=body){
    const k=data===body?i:j;
    if(data===body)i+=3;else j+=3;
    const x=data.charCodeAt(k)-128,y=data.charCodeAt(k+1)-24,z=data.charCodeAt(k+2)-128;
    if(pole)return [192+(view===8?-1:1)*(x+sway),128-z,view===8?y:-y];
    return [192+dx+x*cos-z*sin,236-y-rise,z*cos+x*sin];
  }
  const hip=point(),collar=point(),belt=point(),neck=point(),crown=point(),chin=point();
  const pieces=[],samples=[];
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  // Panels use the bake's foreshortening. Sleeves and trousers are swept
  // between joints with round ends and independent radii on each side.
  function add(part,a,b,radius,depth,round,tip,mask=-1){
    const [x,y,z]=a,u=b[0]-x,v=b[1]-y,w=b[2]-z;
    const length=Math.hypot(u,v),ex=length?u/length:0,ey=length?v/length:1;
    const half=(length+depth*Math.abs(w)/(Math.hypot(length,w)||1))/2;
    const cx=x+u/2,cy=y+v/2;
    const rx=depth?Math.abs(ex)*half+Math.abs(ey)*radius:Math.abs(u)/2+radius;
    const ry=depth?Math.abs(ey)*half+Math.abs(ex)*radius:Math.abs(v)/2+radius;
    const l=cx-rx,r=cx+rx,t=cy-ry,bm=cy+ry;
    left=Math.min(left,l);right=Math.max(right,r);top=Math.min(top,t);bottom=Math.max(bottom,bm);
    pieces.push({part,l,r,t,b:bm,x,y,z,u,v,w,ex,ey,length,cx,cy,radius,depth,half,round,tip,mask,flip:view>4&&!pole});
  }
  const limb=(part,a,b,r,tip)=>add(part,a,b,r,0,0,tip);
  const panel=(part,a,b,width,depth,round,mask)=>add(part,a,b,width/2,depth,round,0,mask);
  panel('head',crown,chin,d%2?49:46,54,pole?.35:0,pole?-1:d);
  panel('chest',mix(crown,chin,.64),neck,34,33,.42);
  panel('vest',collar,belt,d===2?56:d%2?67:63,52,.32);
  const vertical=(p,h)=>pole?[p[0],p[1],p[2]+(view===8?h:-h)]:[p[0],p[1]-h,p[2]];
  panel('stomach',vertical(hip,12),vertical(hip,-16),49,33,.54);
  samples.push(mix(collar,belt,.35),mix(crown,chin,.48),mix(crown,chin,.12));
  for(const s of [-1,1]){
    const socket=point(),knee=point(),hem=point(),boot=point(),sole=point();
    const shoulder=point(),seam=point(),elbow=point(grip),palm=point(grip);
    const root=(view===2&&s===1)||(view===6&&s===-1)?seam:shoulder;
    const joint=mix(knee,mix(socket,hem,.5),.06);
    limb('leg',socket,joint,16,15.5);
    limb('leg',joint,hem,15.5,13);
    panel('leg',boot,sole,d===2?48:d%2?41:31,d===0||d===4?45:34,pole?.35:0,
      pole?-1:d===0?5:d===4?7:6);
    const bend=mix(elbow,mix(root,palm,.5),.15);
    limb('chest',root,bend,15,12);
    limb('chest',bend,palm,11,8);
    samples.push(root,elbow,palm,knee,mix(knee,hem,.7),mix(boot,sole,.72));
  }
  // Real points on opposite contours are useful for detecting a partial peek.
  for(const p of [mix(crown,chin,.5),mix(collar,belt,.44)]){
    for(const sign of [-1,1])samples.push([p[0]+sign*17,p[1]]);
  }
  return {low,left,right,top,bottom,pieces,samples};
}

export function operatorShape(row,view){
  if(!Number.isInteger(row)||row<0||row*4>=indices.length||!Number.isInteger(view)||view<0||view>9)return;
  const key=row*10+view;
  let shape=cache.get(key);
  if(!shape){
    shape=project(row,view);
    if(cache.size>=256)cache.delete(cache.keys().next().value);
    if(shape)cache.set(key,shape);
  }
  return shape;
}

function partAt(shape,x,y){
  if(!shape||x<shape.left||x>shape.right||y<shape.top||y>shape.bottom)return;
  let best=-Infinity,part;
  for(const p of shape.pieces){
    if(x<p.l||x>p.r||y<p.t||y>p.b)continue;
    let z,group=p.part;
    if(p.depth){
      const dx=x-p.cx,dy=y-p.cy;
      const a=(dx*p.ex+dy*p.ey)/p.half,b=(dx*p.ey-dy*p.ex)/p.radius;
      if(p.mask>=0){
        if(Math.abs(a)>=1||Math.abs(b)>=1||(p.mask>=5&&a<-.52))continue;
        const col=Math.floor(24*(1+(p.flip?-b:b))),row=Math.floor(24*(1+a));
        if(!(masks.charCodeAt((p.mask*48+row)*6+(col>>3))&(1<<(col&7))))continue;
      }
      const rim=p.round?Math.max(0,(Math.abs(a)-1+p.round)/p.round):0;
      const face=1-b*b-rim*rim;
      if(face<=0)continue;
      z=p.z+p.w*(.5+.44*a)+p.depth*.5*Math.sqrt(face);
      // The lowest fifth of the head panel paints the throat, hood
      // binding and collar. Track that seam as the head tilts.
      if(group==='head'&&p.mask>=0&&a>.60)group='chest';
      if(group==='vest')group=a>(shape.low?.18:.33)?'stomach':'chest';
    }else{
      const a=x-p.x,b=y-p.y;
      const t=p.length?Math.max(0,Math.min(1,(a*p.ex+b*p.ey)/p.length)):Number(p.w>0);
      const radius=p.radius+(p.tip-p.radius)*t;
      const face=radius*radius-(a-p.u*t)**2-(b-p.v*t)**2;
      if(face<=0)continue;
      z=p.z+t*p.w+Math.sqrt(face);
    }
    if(z>best){best=z;part=group;}
  }
  return part;
}
export function operatorPart(row,view,x,y){
  return partAt(operatorShape(row,view),x,y);
}

// Playing seats show the level page, leaning it just enough beyond 69°
// to stay readable. A spectator's optional pole page or the state of a
// client's texture cache must not affect the result of a shot.
function tiltAt(shape,range,eyeHeight){
  return operatorTilt(Math.atan2(eyeHeight-(shape.low?.63:.92),range));
}

// u,v are horizontal components along screen-right and into the sprite.
// Even beyond a wall exit, the original firing eye sets both axes and tilt.
export function operatorContact(shape,range,eyeHeight,offset,flat,dy,u,v,y){
  const tilt=tiltAt(shape,range,eyeHeight);
  const c=Math.cos(tilt),s=Math.sin(tilt),speed=v*c-y*s;
  if(speed<=1e-8)return;
  const t=(flat*c-(dy+centre)*s)/speed;
  if(t<0)return;
  const x=192+(offset+u*t)*pixels;
  const h=(v*t-flat)*s+(y*t-dy-centre)*c;
  const part=partAt(shape,x,128-h*pixels);
  if(!part)return;
  // Keep front contact for cover, range falloff and co-located actors.
  // Never extend a band sideways or into another hit group on a steep ray.
  const depth=part==='head'?.18:part==='leg'?.23:part==='stomach'?.25:.29;
  return {part,dist:Math.max(0,t-depth)};
}

// Only search the contour when no joint is visible. Reuse these points
// across observers. A blocked target costs at most five extra sight rays.
function contourSamples(shape){
  const points=[];
  const chestBottom=128+(centre-(shape.low?.64:1.02))*pixels;
  for(const p of shape.pieces){
    if(p.part!=='head')continue;
    // The tilted crown can be off centre. Probe the actual painted mask.
    crown: for(let y=p.t+2;y<p.cy;y+=2)for(const dx of [0,-8,8]){
      const x=p.x+dx;
      if(partAt(shape,x,y)==='head'){points.push([x,y]);break crown;}
    }
  }
  for(const sign of [-1,1]){
    let shoulder,outer;
    function probe(x,y,sleeve){
      const arm=sleeve&&y<chestBottom&&(!shoulder||sign*(x-shoulder[0])>0);
      const edge=!outer||sign*(x-outer[0])>0;
      if(!(arm||edge)||!partAt(shape,x,y))return;
      const point=[x,y];
      if(arm)shoulder=point;
      if(edge)outer=point;
    }
    for(const p of shape.pieces){
      if(!p.depth){
        const sleeve=p.part==='chest';
        probe(p.x+sign*(p.radius-2),p.y,sleeve);
        probe(p.x+p.u+sign*(p.tip-2),p.y+p.v,sleeve);
        if(sleeve&&p.v){
          // A lowered hand may be behind cover while the sleeve is clear.
          const t=(chestBottom-2-p.y)/p.v;
          if(t>0&&t<1)probe(p.x+p.u*t+sign*(p.radius+(p.tip-p.radius)*t-2),chestBottom-2,true);
        }
      }else if(p.part==='leg'||p.part==='vest'){
        // Follow the tilt of the vest and of the leather below the cuff.
        const across=sign*Math.sign(p.ey)*(p.radius-2);
        for(const a of [-.35,.35,.68]){
          const along=a*p.half;
          probe(p.cx+p.ex*along+p.ey*across,p.cy+p.ey*along-p.ex*across,p.part==='vest');
        }
      }
    }
    if(shoulder)points.push(shoulder);
    if(outer&&outer!==shoulder)points.push(outer);
  }
  return points;
}

export function operatorVisiblePoint(shape,range,eyeHeight,exposed){
  const tilt=tiltAt(shape,range,eyeHeight),c=Math.cos(tilt),s=Math.sin(tilt);
  for(let pass=0;pass<2;pass++){
    const samples=pass?(shape.contour??=contourSamples(shape)):shape.samples;
    for(const [x,y] of samples){
      const up=(128-y)/pixels;
      if(exposed(centre+up*c,(192-x)/pixels,up*s))return true;
    }
  }
  return false;
}
