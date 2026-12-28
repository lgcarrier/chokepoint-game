// Orthographic software renderer for the offline Vintage art bake. All distances
// are native atlas pixels. Positive Z is forward, positive Y is up.
import {Matrix4, Quaternion, Vector3, Euler, BoxGeometry, SphereGeometry, CylinderGeometry, ShapeUtils, Vector2} from '../../vendor/three/three.module.min.js';
import {readFileSync,writeFileSync} from 'node:fs';
import bundle from '../../node_modules/playwright-core/lib/utilsBundle.js';
const {PNG}=bundle;
const rad=Math.PI/180;
const box=new BoxGeometry(),sphere=new SphereGeometry(.5,16,12),rod=new CylinderGeometry(.5,.5,1,12);
const up=new Vector3(0,1,0);
const position=(p)=>new Vector3(...p);
const unit=new Vector3(1,1,1);
export function quaternion(rot=[0,0,0]) {
  if(rot.isQuaternion) return rot;
  return new Quaternion().setFromEuler(new Euler(rot[0]*rad,rot[1]*rad,rot[2]*rad));
}
export function rotate(p,r) {return position(p).applyQuaternion(quaternion(r)).toArray();}
export function align(v) {return new Quaternion().setFromUnitVectors(up,position(v).normalize());}
export function loadPNG(file){return PNG.sync.read(readFileSync(file));}
export function savePNG(file,bitmap){writeFileSync(file,PNG.sync.write(bitmap));}
export function grid(rows){
  const width=rows[0][0].width*rows[0].length,height=rows.length*rows[0][0].height;
  const out=new PNG({width,height});
  rows.forEach((row,i)=>row.forEach((pic,j)=>PNG.bitblt(pic,out,0,0,pic.width,pic.height,pic.width*j,pic.height*i)));
  return out;
}
function prismMesh(points,w) {
  const path=points.map(([a,b])=>new Vector2(a,b));
  const faces=ShapeUtils.triangulateShape(path,[]),p=[],n=[],indices=[];
  for(const side of [-1,1]){
    const base=p.length/3;
    for(const [y,z] of points){p.push(side*w*.5,y,z);n.push(side,0,0);}
    for(const f of faces)for(const j of f)indices.push(base+j);
  }
  const sign=ShapeUtils.isClockWise(path)?-1:1;
  points.forEach(([y,z],i)=>{
    const [a,b]=points[(i+1)%points.length],l=Math.hypot(a-y,b-z)||1,k=p.length/3;
    p.push(-w*.5,y,z,w*.5,y,z,w*.5,a,b,-w*.5,a,b);
    for(let i=0;i<4;i++)n.push(0,sign*(b-z)/l,sign*(y-a)/l);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  });
  return {attributes:{position:{array:p},normal:{array:n}},index:{array:indices}};
}
const prismCache=new Map();
export class Studio {
  constructor(){
    this.parts=[];
    this.transform=new Matrix4();
  }
  group(center,rotation,draw){
    const prev=this.transform;
    this.transform=prev.clone().multiply(new Matrix4().compose(position(center),quaternion(rotation),unit));
    draw(this);
    this.transform=prev;
  }
  mesh(geo,p,s,color,rot){
    const m=new Matrix4().compose(position(p),quaternion(rot),unit).premultiply(this.transform);
    this.parts.push({geo,m,s,color});
  }
  box(p,s,c,q){this.mesh(box,p,s,c,q);}
  oval(p,s,c,q){this.mesh(sphere,p,s,c,q);}
  rod(a,b,d,c){
    const axis=position(b).sub(position(a));
    if(axis.lengthSq()<1e-8)return;
    this.mesh(rod,position(a).lerp(position(b),.5).toArray(),[d,axis.length(),d],c,align(axis.toArray()));
  }
  prism(points,w,color,x=0){
    const key=w+':'+points.join('/');
    if(!prismCache.has(key))prismCache.set(key,prismMesh(points,w));
    this.mesh(prismCache.get(key),[x,0,0],[1,1,1],color);
  }
  cloth(a,b,width,depth,texture,options={}){
    const world=p=>position(p).applyMatrix4(this.transform).toArray();
    this.parts.push({a:world(a),b:world(b),width,depth,texture,options});
  }
  render(options){
    const pass=new Raster(options);
    for(const part of this.parts){
      if(part.paint)part.paint(pass);
      else if(part.texture)pass.fabric(part);
      else pass.draw(part);
    }
    if(options.finish)return options.finish(pass);
    return pass.finish();
  }
}

class Raster {
  constructor({width,height,scale=1,center=[0,0,0],yaw=0,pitch=0,ink=1}){
    this.w=width;this.h=height;this.scale=scale;this.ink=ink;
    const view=new Matrix4().makeRotationX(pitch*rad).multiply(new Matrix4().makeRotationY(-yaw*rad));
    view.multiply(new Matrix4().makeTranslation(-center[0],-center[1],-center[2]));
    this.view=view;
    this.z=new Float32Array(width*height).fill(-Infinity);
    this.data=new Uint8ClampedArray(width*height*4);
    this.v=new Float32Array(4096);
  }
  draw({geo,m,s,color}){
    const a=new Matrix4().multiplyMatrices(this.view,m).elements;
    const {position,normal}=geo.attributes;
    const p=position.array,n=normal.array,idx=geo.index.array;
    const [sx,sy,sz]=s, scale=this.scale;
    const w=this.w,h=this.h,buf=this.z,rgba=this.data;
    if(this.v.length<p.length*2)this.v=new Float32Array(p.length*2);
    const v=this.v;
    const red=color>>16,green=(color>>8)&255,blue=color&255;
    for(let i=0,j=0;i<p.length;i+=3,j+=4){
      const x=p[i]*sx,y=p[i+1]*sy,z=p[i+2]*sz;
      v[j]=w/2+(a[0]*x+a[4]*y+a[8]*z+a[12])*scale;
      v[j+1]=h/2-(a[1]*x+a[5]*y+a[9]*z+a[13])*scale;
      v[j+2]=a[2]*x+a[6]*y+a[10]*z+a[14];
      const nx=n[i]/sx,ny=n[i+1]/sy,nz=n[i+2]/sz;
      const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
      const u=(a[0]*nx+a[4]*ny+a[8]*nz)*inv;
      const t=(a[1]*nx+a[5]*ny+a[9]*nz)*inv;
      const f=(a[2]*nx+a[6]*ny+a[10]*nz)*inv;
      const light=.79*t-.41*u+.46*f;
      v[j+3]=.73+.55*light+.17*Math.max(0,light)**8;
    }
    for(let i=0;i<idx.length;i+=3){
      const A=idx[i]*4,B=idx[i+1]*4,C=idx[i+2]*4;
      const ax=v[A],ay=v[A+1],bx=v[B],by=v[B+1],cx=v[C],cy=v[C+1];
      const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay;
      const det=dx*ey-dy*ex;
      if(Math.abs(det)<.00001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
      const zi=v[A+2],zj=v[B+2]-zi,zk=v[C+2]-zi;
      const li=v[A+3],lj=v[B+3]-li,lk=v[C+3]-li;
      const ab=ey/det,ac=-ex/det,bb=-dy/det,bc=dx/det;
      for(let y=y0;y<=y1;y++){
        let b=ab*(x0+.5-ax)+ac*(y+.5-ay),c=bb*(x0+.5-ax)+bc*(y+.5-ay);
        for(let x=x0;x<=x1;x++,b+=ab,c+=bb){
          if(b<-.000001||c<-.000001||b+c>1.000001)continue;
          const z=zi+zj*b+zk*c,o=y*w+x;
          if(z<=buf[o])continue;
          const shade=li+lj*b+lk*c;
          buf[o]=z;
          rgba[o*4]=red*shade;rgba[o*4+1]=green*shade;rgba[o*4+2]=blue*shade;rgba[o*4+3]=255;
        }
      }
    }
  }
  // Project a textured volume between two 3D joints. Its circular section
  // retains its thickness when the axis points into the camera. Solve depth
  // in the same buffer as the fingers, gear, and other clothing.
  fabric({a,b,width,depth,texture,options}){
    const u=position(a).applyMatrix4(this.view),v=position(b).applyMatrix4(this.view);
    const {w,h,scale,data, z}=this;
    const {flip=false,cap=.25,light=1,sections=false,rounded=false,region=[0,0,1,1],fill=false}=options;
    const covered=options.coveredBoot&&Math.abs(this.view.elements[5])>.5;
    const dx=v.x-u.x,dy=u.y-v.y,dz=v.z-u.z;
    const len=Math.hypot(dx,dy),size=Math.hypot(len,dz)||1;
    const ex=len>1e-5?dx/len:0,ey=len>1e-5?dy/len:1;
    const radius=width*.5,deep=depth*.5;
    const W=radius*scale,H=(len/2+deep*(cap+Math.abs(dz)/size*(1-cap)))*scale;
    const midX=w/2+scale*(u.x+v.x)/2,midY=h/2-scale*(u.y+v.y)/2;
    const cropX=Math.abs(ex)*H+Math.abs(ey)*W,cropY=Math.abs(ey)*H+Math.abs(ex)*W;
    const x0=Math.max(0,Math.floor(midX-cropX)),x1=Math.min(w-1,Math.ceil(midX+cropX));
    const y0=Math.max(0,Math.floor(midY-cropY)),y1=Math.min(h-1,Math.ceil(midY+cropY));
    const mip=texture.findLast(l=>l.width>=W*2&&l.height>=H*2)||texture[0];
    const {width:tw,height:th,data:pixels}=mip;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const ax=x+.5-midX,ay=y+.5-midY;
      const r=(ax*ey-ay*ex)/W,t=(ax*ex+ay*ey)/H;
      if(r<=-1||r>=1||t<=-1||t>=1)continue;
      // The open rim on the leather source is inside the trouser cuff.
      // Omit it even as the heel turns toward the camera at toe-off.
      if(covered&&t<-.52)continue;
      const rim=rounded?Math.max(0,(Math.abs(t)-.65)/.35):0;
      const f=1-r*r-rim*rim;
      if(f<=0)continue;
      const tx=((region[0]+(1+(flip?-r:r))*.5*region[2])*tw)|0;
      const ty=((region[1]+(t+1)*.5*region[3])*th)|0;
      const j=(ty*tw+tx)*4;
      if(pixels[j+3]<108&&!fill)continue;
      const face=Math.sqrt(f);
      const offset=sections?Math.min(.5,Math.max(-.5,(t*H/scale+dz/size*deep*face)/(len||1))):t*.44;
      let dist=(u.z+v.z)/2+dz*offset+deep*face*(sections?len/size:1);
      // Recess just the upper leather under the hem in boot coordinates.
      // This preserves depth ordering of the toes, soles and crossing feet.
      if(covered){
        const h=Math.max(0,Math.min(1,(.23-t)/.75));
        dist-=h*h*(3-2*h)*(deep*face+4);
      }
      const i=y*w+x;
      if(dist<z[i])continue;
      z[i]=dist;
      const shade=(.68+.36*face-.033*r-.018*t)*light;
      data[4*i]=pixels[j]*shade;data[4*i+1]=pixels[j+1]*shade;data[4*i+2]=pixels[j+2]*shade;data[4*i+3]=255;
    }
  }
  finish(){
    const {w,h,z,data,scale,ink}=this;
    const d=Math.max(1,Math.round(.62*scale));
    for(let y=d;y<h-d;y++)for(let x=d;x<w-d;x++){
      const i=y*w+x,c=z[i];
      if(c===-Infinity)continue;
      const front=Math.max(z[i-d],z[i+d],z[i-d*w],z[i+d*w]);
      const back=Math.min(z[i-d],z[i+d],z[i-d*w],z[i+d*w]);
      const pen=Math.min(1,Math.max(0,(c-back-1.6)*.24));
      const occlusion=Math.min(1,Math.max(0,(front-c-1.8)*.25));
      const light=1-ink*(pen*.58+occlusion*.26);
      for(let ch=0;ch<3;ch++)data[i*4+ch]*=light;
    }
    return {width:w,height:h,data:Buffer.from(data.buffer)};
  }
}
