
// Each entrance starts at the existing ice-vault survey. An eroded granite
// face grows out from that ring, leaving the same navigable opening inside.
function decorateWhiteoutCaveMouths(layout) {
  if(layout.mouths)return layout.mouths;
  const {faces,groundAt}=layout, rock='canyonGranite';
  const diagnostics={portals:3,boulders:0,icicles:0,triangles:0,junctionFaces:0,shots:{}};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function random(a,b=0){
    const n=Math.sin(a*81.917+b*15.787+9.31)*15375.718;
    return n-Math.floor(n);
  }
  function face(id,points,material,hint,shade=1,sectionShell=false,surface='stone'){
    // One triangle has its own fracture normal. Giving the collision and
    // renderer identical triangles avoids projecting across warped quads.
    for(let i=2;i<points.length;i++){
      const a=points[0],b=points[i-1],c=points[i],u=b.map((n,k)=>n-a[k]),v=c.map((n,k)=>n-a[k]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
      if(len<.0001)continue;
      const reverse=n.reduce((s,q,k)=>s+q*hint[k],0)<0;
      faces.push({id:'mouth-'+id,points:reverse?[a,c,b]:[a,b,c],normal:n.map(q=>q*(reverse?-1:1)/len),
        material,shade,surface,noNav:true,sectionShell});
      diagnostics.triangles++;
    }
  }
  const existing=faces.filter(f=>f.id.endsWith('-portal')||f.id.endsWith('-lining'));
  const approaches=[];
  for(const route of layout.connections){
    const path=[layout.anchors[route.from],...route.via,layout.anchors[route.to]];
    for(let i=1;i<path.length;i++)approaches.push([path[i-1],path[i]]);
  }
  function approachDistance(x,z){
    let best=Infinity;
    for(const [a,b] of approaches){
      const dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz;
      const t=len?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/len)):0;
      best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[2]-dz*t));
    }
    return best;
  }
  function ring(branch,axis,value){
    const unique=new Map();
    for(const f of existing)if(f.id===branch+'-lining')for(const p of f.points){
      if(p[axis]===value)unique.set(p.join(','),p);
    }
    const tangentAxis=axis===0?2:0;
    return Array.from(unique.values()).sort((a,b)=>a[tangentAxis]-b[tangentAxis]);
  }
  function junction(){
    // Seven metres of west wall was cut away for the side gallery. Its cut
    // edge and the approaching tunnel rim have different arclengths and do
    // not touch. Stitch both borders all the way from sill to crown to sill.
    const north=ring('main',2,58),south=ring('main',2,66),side=ring('side',0,81.5);
    function join(a,b,c,d,hint){
      face('junction-return',[a,b,c,d],'caveWall',hint,.86,true,'ice');
      diagnostics.junctionFaces+=2;
    }
    for(let j=0;j<3;j++){
      join(north[j],north[j+1],side[j+1],side[j],[.3,-.12,1]);
      join(south[j],south[j+1],side[7-j],side[8-j],[.3,-.12,-1]);
    }
    const top=[north[3],...([60,62,64].map(z=>ring('main',2,z)[0])),south[3]];
    const arch=[side[3],mix(side[3],side[4],.5),side[4],mix(side[4],side[5],.5),side[5]];
    for(let j=0;j<4;j++)join(top[j],top[j+1],arch[j+1],arch[j],[.1,-1,0]);
  }
  junction();

  for(const [index,name,branch,axis,station,sign] of [[0,'north','main',2,35.5,-1],
    [1,'south','main',2,77.4,1],[2,'side','side',0,69,-1]]){
    const main=axis===2,section=main?layout.caveSection(station):layout.sideSection(station);
    const width=main?4.05:3.20,seed=79+index*431,center=main?section.x:section.z;
    const fromLocal=(u,h,out)=>main?[center+u,section.y+h,station+sign*out]:[station+sign*out,section.y+h,center+u];
    const direction=(u,h,out)=>main?[u,h,sign*out]:[sign*out,h,u];
    function grade(u,out){
      const [x,,z]=fromLocal(u,0,out);return groundAt(x,z)-section.y;
    }
    const collar=existing.filter(f=>f.id===branch+'-portal'&&f.points[0][axis]===station);
    // Sample the original outer strip in the same order as its inner arch.
    // Several inner wedges share a single outer point at the haunch.
    function contact(q,depth){
      const j=Math.min(7,Math.floor(q)),t=q-j,f=collar[j],p=f.points;
      return mix(mix(p[0],p[1],t),mix(p.length===4?p[3]:p[2],p[2],t),depth);
    }
    function lip(q,d){
      const p=contact(q,d),u=p[main?0:2]-center,h=p[1]-section.y;
      const stop=Math.sin(d*Math.PI),edge=Math.max(0,Math.min(1,q,8-q));
      const bed=h*.88+u*.23+.24*Math.sin(u*.84+index*1.8);
      const fold=Math.sin(bed*2.76)+.32*Math.cos(u*1.27+h*.39);
      const terrace=Math.max(-1,Math.min(1,fold*2.9));
      const split=Math.abs(Math.sin(1.25*u-.79*h+index));
      const relief=(.25+(.78+.50*terrace+.45*split)*stop+.20*Math.sin(q*2.3+index))*(1-d)*edge;
      p[axis]+=sign*relief;
      p[1]+=stop*(.082*Math.sin(u*1.4+h*1.7)+.043*Math.sin(u*3.11))*(1-d)*edge;
      return p;
    }
    const arcSteps=48,layers=11,grid=Array.from({length:arcSteps+1},(_,i)=>
      Array.from({length:layers+1},(_,j)=>lip(8*i/arcSteps,j/layers)));
    for(let i=0;i<arcSteps;i++)for(let j=0;j<layers;j++){
      const q=8*(i+.5)/arcSteps,d=(j+.5)/layers;
      const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],e=grid[i][j+1];
      const shade=.90+.12*random(Math.floor(q*1.5),Math.floor(d*4)+seed);
      const shell=q>2.18&&q<6.55 || (main&&q>=6.55);
      face('bedrock-'+name,[a,b,c,e],rock,direction(0,0,1),shade,shell);
      if(j===0){
        // A recessed return band meets the original bore even where the
        // weathered lip projects a metre out from the mountainside.
        const backA=contact(8*i/arcSteps,0),backB=contact(8*(i+1)/arcSteps,0);
        face('intrados-'+name,[a,b,backB,backA],rock,
          direction(q<4?1:-1,-(1-Math.abs(q-4)/4),-.18),.69+.12*random(i,seed),shell);
      }
    }
    // Horizontal fracture shelves break out of the collar at different
    // heights. Their rear edges disappear into the mountain and their toes
    // taper over intact stone, like thin beds left behind by erosion.
    for(const flank of [-1,1])for(let k=0;k<3;k++){
      const q=flank<0?1.18+.46*k:6.86-.42*k,origin=lip(q,.35+.06*k);
      const u=origin[main?0:2]-center,v=origin[1]-section.y;
      const forward=(origin[axis]-station)*sign,half=1.16+.34*k+.32*random(seed,k+flank*2);
      const reach=.34+.42*random(k,seed+flank),t=.18+.09*random(k+15,seed),phase=random(seed,k)*6;
      const cut=[-.99,-.72,-.25,.07,.41,.81,1.0],top=[],bottom=[],back=[];
      for(const [j,f] of cut.entries()){
        const du=f*half,U=flank*Math.max(width-.20,Math.abs(u+du));
        const rise=.24*du+.065*Math.sin(f*4+phase)+.09*random(seed+j,k);
        const tip=Math.max(.04,Math.sin(j*Math.PI/(cut.length-1)));
        const out=forward+.04+reach*tip*(.7+.35*random(k+seed,j));
        top.push(fromLocal(U,v+rise,out));
        bottom.push(fromLocal(U,v+rise-(.04+t*tip),out-.13-.085*tip));
        back.push(fromLocal(U,v+rise+.09,forward-.72));
      }
      for(let j=1;j<top.length;j++){
        const hint=direction(0,.06,1),shell=q>2.1&&q<6.6||main&&flank>0;
        face('shelf-front-'+name,[bottom[j-1],bottom[j],top[j],top[j-1]],rock,hint,.76,shell);
        face('shelf-shoulder-'+name,[top[j-1],top[j],back[j],back[j-1]],rock,[0,1,0],.94,shell);
        face('shelf-undercut-'+name,[bottom[j-1],bottom[j],back[j],back[j-1]],rock,[0,-1,0],.61,shell);
      }
    }
    for(const side of [-1,1]){
      const baseQ=side<0?0:8,upperQ=baseQ-side;
      const foot=contact(baseQ,0),upper=contact(upperQ,0);
      const qAt=h=>baseQ-side*(section.y+h-foot[1])/(upper[1]-foot[1]);
      const kick=(h,proud)=>{
        const p=proud?lip(qAt(h),0):contact(qAt(h),0);
        p[main?0:2]-=side*.015;return p;
      };
      face('sill-'+name,[kick(0,false),kick(0,true),kick(.35,true),kick(.35,false)],'darkIce',
        direction(-side,0,0),.89,main&&side>0,null);
    }
    // Blue melt seams taper along selected bedding planes and survive from
    // player height. Keeping the ribbons on the same sampled cliff prevents
    // fractures from floating in front of the fractured granite silhouette.
    for(let k=0;k<6;k++){
      const start=[.18,1.32,2.64,4.2,5.3,6.8][k]+.1*random(seed,k);
      const length=.44+.59*random(k,seed+4),base=.12+.40*random(k,seed+8);
      let last=null;
      for(let j=0;j<=12;j++){
        const t=j/12,q=start+t*length,d=base+.055*Math.sin(k+.48*j)-.14*t;
        const widthD=.006+.014*Math.sin(Math.PI*t)*(.5+random(seed,j));
        const cross=[lip(q,d),lip(q,Math.min(.94,d+widthD))];
        for(const v of cross)v[axis]+=.025*sign;
        if(last)face('frozen-seam-'+name,[last[0],cross[0],cross[1],last[1]],'darkIce',direction(0,0,1),.70+.22*t,q>2.18,null);
        last=cross;
      }
    }
    // Each rock is cut from the same dipping bed. The irregular lower ring
    // actually sinks into the sampled snow. Broken corners, long planar fresh
    // faces and rock shoulders remain apparent beneath the thin snow mantle.
    function slab(u,out,w,d,height,angle,snowCover,key){
      const [cx,,cz]=fromLocal(u,0,out);
      // Switchbacks and the village rotation graze opposite sides of these
      // fans. Reserve a full walking lane and the stone's projected radius.
      if(approachDistance(cx,cz)<2.20+Math.hypot(w,d))return;
      const base=grade(u,out),n=7+(key%3),cs=Math.cos(angle),sn=Math.sin(angle),rings=[[],[],[],[]];
      const tilt=.16+.15*random(key,seed),tip=.06+.13*random(seed,key+1);
      const world=[], shade=.78+.18*random(key,19),solid=height>=.30?'stone':null;
      for(let j=0;j<n;j++){
        const a=2*Math.PI*(j+.36*random(j,key))/n;
        const r=.82+.22*random(key,j+2);
        // Powering the cross section gives fractured slabs broad planar faces
        // and clipped corners instead of regular polygonal boulder rings.
        const aa=Math.cos(a),bb=Math.sin(a);
        const dx=Math.sign(aa)*Math.pow(Math.abs(aa),.70)*w*r;
        const dz=Math.sign(bb)*Math.pow(Math.abs(bb),.73)*d*r;
        const U=dx*cs-dz*sn,O=dx*sn+dz*cs;
        const at=(du,h,doff)=>fromLocal(u+du,h,out+doff);
        const crown=base+height+U*tilt+O*tip;
        world.push([U,O]);
        rings[0].push(at(U*.88,Math.min(base,grade(u+U*.88,out+O*.88))-.16,O*.88));
        rings[1].push(at(U*1.01,Math.min(crown-.07,base+height*(.22+.12*random(j,key+7))),O*1.01));
        rings[2].push(at(U*.90-.07,Math.max(base+.11,crown-height*(.18+.09*random(j,21+key))),O*.95-.03));
        rings[3].push(at(U*.64-.12,crown,O*.77+.08));
      }
      for(let j=0;j<n;j++){
        const k=(j+1)%n,[U,O]=world[j],hint=direction(U,.05,O);
        for(let band=0;band<3;band++)
          face('talus-'+name,[rings[band][j],rings[band][k],rings[band+1][k],rings[band+1][j]],
            rock,hint,shade+.13*random(j,key+band),false,solid);
      }
      const crownCenter=fromLocal(u-.12,base+height+.08,out+.08);
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        face('talus-crown-'+name,[rings[3][j],rings[3][k],crownCenter],rock,[0,1,0],shade+.09,false,solid);
      }
      if(snowCover&&w>.69){
        // A shallow drift banks against the downhill toe. Its feather edge
        // sinks into the ground while the windward crest remains bare rock.
        const fan=[],ripple=key*.81;
        for(let j=0;j<=8;j++){
          const a=.36+(j/8)*2.06+.09*Math.sin(ripple);
          const U=u+w*.98*Math.cos(a),O=out+d*.81*Math.sin(a);
          const reach=(.11+.39*Math.sin(Math.PI*j/8))*(.88+.14*Math.sin(ripple+j));
          const outsideU=U+reach*Math.cos(a),outsideO=O+reach*Math.sin(a);
          fan.push([fromLocal(U,grade(U,O)+.04+.20*Math.sin(Math.PI*j/8),O),
            fromLocal(outsideU,grade(outsideU,outsideO)-.016,outsideO)]);
        }
        for(let j=1;j<fan.length;j++)face('wind-drift-'+name,[fan[j-1][0],fan[j][0],fan[j][1],fan[j-1][1]],
          'snow',[0,1,0],.97,false,null);
      }
      diagnostics.boulders++;
    }
    for(const left of [-1,1]){
      const flank=(offset,out,w,d,h,angle,cover,k)=>slab(left*(width+offset),out,w,d,h,angle,cover,k+seed);
      flank(1.26,.38,1.62,1.20,1.20+.47*random(seed,left),left*.27,true,1);
      flank(2.57,.52,2.12,1.47,1.46+.52*random(seed,left+6),-left*.32,true,2);
      flank(2.96,2.47,1.16,.86,.81,left*.46,true,3);
      flank(1.36,2.23,1.11,.63,.74,-left*.28,true,4);
      flank(.40,2.62,.67,.39,.34,left*.20,true,5);
      flank(.76,-.72,1.21,1.36,1.54,left*.22,false,6);
      flank(.41,-2.93,.64,.99,.78,-left*.18,false,7);
      // An asymmetric, graded fan of angular chips flanks each approach.
      // Only pieces above ankle height need a separate collision silhouette.
      for(let j=0;j<13;j++){
        const r=.16+.47*random(seed+left,j),out=1.75+4.52*random(j+3,seed);
        const side=.38+2.81*random(seed+13*left,j+1);
        flank(side,out,r,r*(.39+.55*random(j,seed+9)),r*(.44+.70*random(j,seed+left*43)),j*.67,j%3===0,31+j);
      }
    }
    function tooth(q,d,h,r,key){
      const a=lip(q,d),inside=contact(q,0),lean=(random(seed,key+7)-.5)*h*.21;
      // Suspended teeth grow at the outer lip of a melt fracture. The crown
      // is buried several centimetres in the rock, independent of direction.
      a[1]=Math.max(a[1],inside[1])+.025;
      const n=5+key%3,upper=[],shaft=[],bottom=[];
      for(let j=0;j<n;j++){
        const t=(j+.21*random(key,j))*2*Math.PI/n,baseRadius=r*(.80+.28*random(j,key+4));
        const dx=baseRadius*Math.cos(t),dz=baseRadius*Math.sin(t);
        upper.push([a[0]+dx,a[1]+.035,a[2]+dz]);
        shaft.push([a[0]+dx*.78,a[1]-h*.28,a[2]+dz*.73]);
        bottom.push([a[0]+dx*.19+lean,a[1]-h*.83,a[2]+dz*.22]);
      }
      const tip=[a[0]+lean*1.35,a[1]-h,a[2]-.031*h];
      for(let j=0;j<n;j++){
        const k=(j+1)%n,t=(j+.5)*2*Math.PI/n,hint=[Math.cos(t),-.04,Math.sin(t)];
        const material=j===key%n?'darkIce':'icicle',shade=.65+.27*random(j,key);
        face('ice-drip-'+name,[upper[j],upper[k],shaft[k],shaft[j]],material,hint,shade,true,null);
        face('ice-drip-'+name,[shaft[j],shaft[k],bottom[k],bottom[j]],material,hint,shade,true,null);
        face('ice-tip-'+name,[bottom[j],bottom[k],tip],material,hint,shade,true,null);
      }
      diagnostics.icicles++;
    }
    for(const [k,angle] of [2.18,2.79,4.30,5.10,5.74].entries()){
      const centerQ=angle+.095*Math.sin(seed+k*7),n=3+Math.floor(3*random(k,seed));
      for(let j=0;j<n;j++){
        const q=centerQ+(j-(n-1)/2)*.058,d=.065+.035*random(seed,j+k);
        tooth(q,d,(j===1?.85:.23)+.31*random(j,k+seed),j===1?.105:.055,seed+k*13+j);
      }
    }
    const outside=main?(name==='north'?8.5:4.7):8.7,at=fromLocal(name==='south'?-4.85:-.26,0,outside),
      aim=fromLocal(.05,2.2,-.63);
    diagnostics.shots['mouth_'+name]=[at[0],groundAt(at[0],at[2])+1.64,at[2],...aim];
  }
  layout.mouths=diagnostics;
  return diagnostics;
}

export { decorateWhiteoutCaveMouths };
