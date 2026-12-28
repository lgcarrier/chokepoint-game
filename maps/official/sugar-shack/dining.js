const sides=[-1,1];

// The cable follows the tie beams across the hall and leaves with the roof
// in cutaway mode. Each flag has a centre crease and a slightly twisted tip.
export function garlands(k,{face,beam,lathe},layout){
  const {x0,x1,z0,z1,h}=layout.roofs.find(r=>r.id==='hall');
  const tie=i=>x0+.04+(x1-x0-.08)*i/7;
  const supports=[x0+.31,tie(2),tie(5),x1-.31];
  for(const z of [z0+3.55,(z0+z1)*.5+1,z1-3.45]){
    // At the west entrance leave the room sign clear of the first swag.
    for(let i=z<23?1:0;i<3;i++){
      const x=supports[i],w=supports[i+1]-x;
      const count=Math.round(w/1.27);
      const point=t=>[x+t*w,h-.66-2.34*t*(1-t),z];
      if(i>0)beam(k.iron,point(0),[x,h-.26,z],.019);
      for(let j=0;j<count;j++){
        const [u,y]=point((j+.5)/count);
        beam(k.iron,point(j/count),[u,y,z],.013);
        beam(k.iron,[u,y,z],point((j+1)/count),.013);
        beam(k.iron,[u,y,z],[u,y-.11,z],.035);
        lathe(k.lantern,u,y-.22,z,[[0,.028],[.061,.075],[.127,.034]],7);
        for(const s of sides){
          const t=(j+.5+s*.247)/count;
          const [a,b]=point(t),depth=.11*Math.sin(a*11);
          const end=[a+.033*Math.cos(a),b-.51,z+depth],mid=[a,b,z+.018];
          const flag=(j+(s>0?1:0))%2?k.marble:s===1?k.cloth:k.enamel;
          for(const d of sides)face(flag,[mid,point(t+d*.183/count),end],[0,0,1],
            d<0?.87:1,[[.25,0],[.25+d*.165,0],[.25,.39]]);
        }
      }
    }
  }
}

// Frame each print against the partition's own face. The two long screens
// carry chalk menus on their east side, flanked by painted quilt squares.
export function gallery(k,{face,beam,box},layout){
  const {material,charts}=k.prints;
  for(const {building,min,max} of layout.walls){
    if(building!=='partition')continue;
    const long=max[2]-min[2]>4,half=(long?max[2]-min[2]:max[0]-min[0])/2;
    const x=(min[0]+max[0])/2,z=(min[2]+max[2])/2;
    for(const s of sides){
      const nx=long?s:0,nz=long?0:s;
      const sideDepth=(long?max[0]-min[0]:max[2]-min[2])/2;
      const p=(u,y,d)=>[x+u*nz+nx*(sideDepth+d),y,z-u*nx+nz*(sideDepth+d)];
      const slat=(m,u,v,d,width,height,depth)=>{
        const [a,,b]=p(u,v,d),dx=long?depth:width/2,dz=long?width/2:depth;
        box(m,a-dx,v,b-dz,a+dx,v+height,b+dz);
      };
      const frame=(id,mid,w,h)=>{
        const u=mid-w/2,v=1.1-h/2;
        slat(k.darkWood,mid,v-.059,.046,w+.124,h+.118,.047);
        face(material,[p(u,v,.097),p(u+w,v,.097),p(u+w,v+h,.097),p(u,v+h,.097)],[nx,0,nz],1,charts[id]);
        for(const sign of sides){
          slat(k.wood,mid,1.082+sign*(h/2+.021),.095,w+.108,.036,.021);
          slat(k.wood,mid+sign*(w/2+.022),v,.095,.04,h,.021);
        }
      };
      for(const v of [.35,1.76])slat(k.enamel,0,v,.031,2*half,.082,.033);
      for(const a of sides){
        const u=a*(half-.15);
        slat(k.wood,u,.35,.038,.125,1.5,.039);
        for(const v of [.397,1.799])beam(k.brass,p(u,v,.076),p(u,v,.093),.026,.026,6);
      }
      if(long&&s===1){
        for(const a of sides)frame('quilt',a*1.842,.88,.88);
      }else if(!long&&s===-1){
        for(const a of sides)frame('quilt',a*.887,.84,.84);
      }else{
        frame(long&&x>72?'day':'dusk',0,3.15,1.05);
        if(long)for(const a of sides){
          beam(k.wood,p(a*1.66,.435,.051),p(a*2.77,1.75,.051),.03,.035);
          beam(k.wood,p(a*1.66,1.75,.041),p(a*2.77,.435,.041),.027,.031);
        }
      }
    }
  }
}

// The checked fabric curves over both long edges in the same UV chart.
// Keep exposed lumber on the ends of the shorter runners.
function linen(k,{face},x,y,z,width){
  const strip=(t,h,v)=>[[x-width,y+h,z+t],[x+width,y+h,z+t],v];
  const rows=[strip(-.45,-.223,-.225),strip(-.446,-.012,-.014),strip(-.43,0,0),
    strip(.43,0,.86),strip(.446,-.012,.874),strip(.45,-.223,1.085)];
  for(let i=1;i<rows.length;i++){
    const [a,b,u]=rows[i-1],[c,d,v]=rows[i];
    face(k.cloth,[a,b,d,c],[0,1,Math.sign(i-3)],1,[[0,u],[2*width,u],[2*width,v],[0,v]]);
  }
}

function coffee(k,{lathe,beam},x,y,z,sign){
  lathe(k.marble,x,y,z,[[0,.048],[.116,.063]],10);
  lathe(k.enamel,x,y,z,[[.109,.064],[.12,.064],[.12,.052]],10);
  lathe(k.darkWood,x,y,z,[[.118,.05],[.121,.05]],10);
  const p=(a,b)=>[x+a*sign,y+b,z];
  beam(k.marble,p(.05,.028),p(.097,.034),.009);
  beam(k.marble,p(.097,.03),p(.097,.086),.009);
  beam(k.marble,p(.097,.084),p(.053,.091),.009);
}

export function placeSettings(k,draw,{x,y,z,h}){
  const {box,lathe,face}=draw,top=y+h+.008,variant=Math.floor(x+z)%3;
  linen(k,draw,x,top,z,[.315,1.43,.418][variant]);
  for(const s of sides){
    for(const a of sides){
      const X=x+a*.955,Z=z+s*.238,Y=variant===1?top:y+h;
      lathe(k.marble,X,Y,Z,[[0,.092],[.032,.146],[.039,.144],[.016,.097]],12);
      // Turn each mug handle away from the adjacent cutlery.
      if(a===s||variant===1)coffee(k,draw,X-a*.262,Y,Z-s*.128,-a);
      const fork=X-s*.184;
      box(k.steel,fork-.009,Y,Z-.108,fork+.009,Y+.01,Z+.108);
      box(k.steel,X+s*.177,Y,Z-.095,X+s*.192,Y+.008,Z+.095);
      if((x+z+a+s)%4===0){
        lathe(k.wood,X,Y+.017,Z,[[0,.097],[.035,.115],[.048,.114]],11);
        lathe(k.syrup,X,Y+.065,Z,[[0,.105],[.005,.103]],11);
        box(k.lemon,X-.023,Y+.07,Z-.03,X+.027,Y+.08,Z+.028);
      }
    }
  }
  lathe(k.syrup,x,top,z,[[0,.08],[.153,.08],[.207,.034],[.254,.034]],12);
  lathe(k.tomato,x,top+.249,z,[[0,.042],[.039,.042]],10);
  const {material,charts}=k.prints;
  // Wrap a pair of labels around the bottle, one facing each bench.
  for(const side of sides)for(let i=0;i<6;i++){
    const at=(j,v)=>{
      const a=Math.PI*(j-3)/6;
      return [x+side*.081*Math.sin(a),top+v,z+side*.081*Math.cos(a)];
    };
    const [lo,hi,,upper]=charts.syrup;
    const uv=(j,p)=>[lo[0]+(hi[0]-lo[0])*j/6,p[1]];
    face(material,[at(i,.04),at(i+1,.04),at(i+1,.135),at(i,.135)],[0,0,side],1,
      [uv(i,lo),uv(i+1,lo),uv(i+1,upper),uv(i,upper)]);
  }
}
