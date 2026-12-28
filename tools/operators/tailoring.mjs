// Alternate offline treatment. A sleeve or pant leg has a single surface
// through the joint. Fold compression is driven by the bend, and the light
// and contact shadows are shared by the entire dressed figure.
import {Vector3} from '../../vendor/three/three.module.min.js';
import {studyPose} from './motion-study.mjs';
import {landing} from './landing.mjs';
import {add,mix,sub,scale} from './movement.mjs';
import {align,rotate} from './studio.mjs';

const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const clothLeg=new Set(['cold_front','red_cell','jackal_crew','free_rifles']);
const stops={
  trousers:[11,15,16.6,16.2,15,15.6,15.2,13.3,13.9,14.6,14,12.1,11],
  sleeve:[13.8,14.1,13.9,12.6,12.9,12.1,11.7,11,11.8,11.8,11,10.4,9.4],
  rolled:[13.6,14,13.7,12.7,12.8,12.9,9.5,9.2,8.7,8.2,7,6.4,5.6]
};
export function sweep(g,start,hinge,end,kind,upper,lower,flip,lit,cut){
  // A quadratic turn joins the two straight runs. Sampling both sides of
  // the turn keeps the outside of a bent elbow round even in profile.
  const radii=cut?.radii??stops[kind],path=[];
  for(let i=0;i<=12;i++){
    const center=i<=4?mix(start,hinge,i/6):i>=8?mix(hinge,end,(i-6)/6):
      mix(mix(start,hinge,(i+4)/12),mix(hinge,end,(i-4)/12),(i-4)/4);
    path.push(new Vector3(...(cut?.seam?cut.seam(center,hinge,i):center)));
  }
  g.parts.push({paint(pass){
    const {w,h,view,scale:S,z,data}=pass;
    const leg=kind==='trousers',bare=kind==='rolled';
    const a=upper.findLast(t=>t.width>=46&&t.height>=75)||upper[0];
    const b=lower.findLast(t=>t.width>=46&&t.height>=75)||lower[0];
    const axis=path.map(p=>p.clone().applyMatrix4(view));
    // Use two continuous cloth coordinates through the turn. The view can
    // see down one tube, so give the end cap a full diameter of fabric.
    const coords=(i,j)=>{
      const dx=axis[j].x-axis[i].x,dy=axis[i].y-axis[j].y;
      const len=Math.hypot(dx,dy),ex=len>2?dx/len:0,ey=len>2?dy/len:1;
      return {x:w/2+S*axis[i].x,y:h/2-S*axis[i].y,ex,ey,len};
    };
    const U=coords(0,6),V=coords(6,12);
    for(let k=0;k<12;k++){
      const p=axis[k],q=axis[k+1],r=radii[k],dr=radii[k+1]-r;
      const dx=q.x-p.x,dy=p.y-q.y,dz=q.z-p.z;
      const len=Math.hypot(dx,dy)||.0001,size=Math.hypot(len,dz),f=dz/size;
      const ex=dx/len,ey=dy/len;
      const x0=w*.5+S*p.x,y0=h*.5-S*p.y;
      const margin=S*Math.max(r,r+dr);
      const left=Math.floor(x0+Math.min(0,dx*S)-margin),right=Math.ceil(x0+Math.max(0,dx*S)+margin);
      const top=Math.floor(y0+Math.min(0,dy*S)-margin),bottom=Math.ceil(y0+Math.max(0,dy*S)+margin);
      for(let y=top;y<=bottom;y++){
        const v=(y+.5-y0)/S;
        for(let x=left;x<=right;x++){
          const u=(x+.5-x0)/S;
          const along=u*ex+v*ey,across=u*ey-v*ex;
          const r2=(r+dr*.5)**2-across*across;
          const t=clamp((along+f*Math.sqrt(Math.max(0,r2)))/len);
          const R=r+dr*t,nx=(u-t*dx)/R,ny=(v-t*dy)/R;
          const nz2=1-nx*nx-ny*ny;
          if(nz2<=0)continue;
          const nz=Math.sqrt(nz2),zz=p.z+t*dz+nz*R;
          const i=y*w+x;
          if(zz<=z[i])continue;
          // Tangent-space sampling runs from shoulder to cuff / hip to boot.
          // Shift the texels around the curve so a fold never ends at a cut.
          const s=(k+t)/12;
          const uq=(x+.5-U.x)/S,vq=(y+.5-U.y)/S;
          const ur=(x+.5-V.x)/S,vr=(y+.5-V.y)/S;
          const side=flip?-1:1;
          const across1=side*(uq*U.ey-vq*U.ex)/(leg?17:14);
          const across2=side*(ur*V.ey-vr*V.ex)/(leg?15:bare?9:13);
          const ua=.5+Math.max(-1,Math.min(1,across1))*.355;
          const ub=.5+Math.max(-1,Math.min(1,across2))*(bare?.28:.33);
          const uaY=(uq*U.ex+vq*U.ey+14)/(U.len+26),ubY=(ur*V.ex+vr*V.ey+13)/(V.len+25);
          const elbow=smooth((s-(bare?.425:.37))/(bare?.036:.28));
          const va=.095+clamp(uaY+.035*across1)*.73;
          const vb=.10+clamp(ubY-.03*across2)*.73;
          const ia=((va*a.height|0)*a.width+(ua*a.width|0))*4;
          const ib=((vb*b.height|0)*b.width+(ub*b.width|0))*4;
          const lb=b.data[ib+3]<126?0:a.data[ia+3]<126?1:elbow;
          const la=1-lb;
          const cuff=leg?.84:.91;
          const weight=leg?smooth((s-.025)*4):smooth(s*7);
          const tuck=1-.19*(1-weight)-.08*smooth((s-cuff)*10);
          const bend=1-.16*Math.max(0,1-Math.abs(13*(s-.47)+.55*across1));
          const fold=cut?.fold?cut.fold(s,across1,across2,nz,uaY,ubY):1;
          const shade=lit*tuck*bend*(.60+.425*nz-.14*nx-.23*ny)*fold;
          z[i]=zz;
          for(let c=0;c<3;c++)data[i*4+c]=(a.data[ia+c]*la+b.data[ib+c]*lb)*shade;
          data[i*4+3]=255;
        }
      }
    }
  }});
}
function sleeve(g,m,s,shoulder,elbow,back,palette,skin,near){
  const angle=align(sub(back(1),back(0)));
  sweep(g,shoulder,elbow,back(skin?9:17),skin?'rolled':'sleeve',m[8],skin||m[9],s<0,near?1:.88);
  if(!skin)g.group(back(10),angle,()=>{
    g.rod([0,-2,0],[0,3,0],15.2,palette[2]);
    g.rod([0,-1,0],[0,0,0],15.4,palette[3]);
  });
}
function trousers(g,skin,m,pose,dir,cut){
  const d=Math.min(dir,8-dir),plain=clothLeg.has(skin),flip=dir>4;
  for(const {s,knee,socket,ankle,flex} of pose.legs){
    const side=s===(flip?-1:1),lit=dir===0||dir===4||side?1:.8;
    const rot=[flex,7*s,0],local=p=>add(ankle,rotate(p,rot));
    const end=cut?.hemPoint?cut.hemPoint(local,ankle,knee):mix(ankle,knee,cut?.hem??.33);
    // The trouser panel continues up under the belt. Keep the knee pad out
    // of the swatch on tactical uniforms, and add it once at the patella.
    const cloth=plain?m[11]:m[9];
    sweep(g,add(mix(socket,knee,.08),[-2*s,-1,0]),knee,end,'trousers',cloth,cloth,s<0,lit,cut);
    if(!plain&&d<3) {
      const guard=add(knee,[s*2,0,11]);
      g.cloth(add(guard,[0,10,0]),add(guard,[0,-10,0]),d===2?13:20,16,m[11],
        {cap:0,rounded:true,region:[.19,.22,.61,.39],light:lit});
    }
    const profile=d!==0&&d!==4,shoe=profile?14:d===0?13:15;
    const width=profile?(d===2?43:36):26;
    g.cloth(local([0,22,profile?6:4]),local([0,-12,profile?6:4]),width+(cut?.sole??0),
      profile?34:45,m[shoe],{flip:profile?flip:s<0,cap:0,light:lit,coveredBoot:cut?.coveredBoot});
    if(side&&d>0&&d<4){
      const center=add(mix(socket,knee,.45),[(cut?.offset??16)*s,0,0]);
      const axis=cut?.pocket?cut.pocket(socket,knee):scale(sub(knee,socket),.225);
      g.cloth(sub(center,axis),add(center,axis),(d===2?19:14)+(cut?.flap??0),cut?.depth??11,m[12],{flip,cap:.16,rounded:true,light:.91});
    }
  }
}
function finish({w,h,data,z,scale:S}){
  // A soft shadow beneath and behind overlaps gives the sleeve weight
  // against the vest. Limit hard ink to the silhouette and deep creases.
  const d=Math.max(1,Math.round(.7*S)),r=Math.round(3*S),a=Math.round(7*S);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,c=z[i];
    if(c===-Infinity)continue;
    const front=Math.max(z[i-d],z[i+d],z[i-d*w],z[i+d*w]);
    const back=Math.min(z[i-d],z[i+d],z[i-d*w],z[i+d*w]);
    const outer=back===-Infinity;
    const shadow=j=>clamp((z[j]-c-3)*.065);
    const near=shadow(i-r)+shadow(i+r)+shadow(i-w*r)+shadow(i+w*r);
    const cast=y>=a?shadow(i-w*a-r)+shadow(i-w*a)+shadow(i-w*r-a):0;
    const occlusion=.077*near+.069*cast+.15*clamp((front-c-3)*.15);
    const pen=outer?.8:.48*clamp((c-back-3)*.13);
    const light=(1-occlusion)*(1-pen)*(1.10-.16*y/h);
    for(let ch=0;ch<3;ch++){
      const k=i*4+ch;
      data[k]=Math.max(0,(data[k]-8)*light+8);
    }
  }
  return {width:w,height:h,data:Buffer.from(data.buffer)};
}
export const tailoring={pose:studyPose,sleeve,trousers,finish,landing};
