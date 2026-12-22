
// Static masonry and sculpture share material batches. Source brush coordinates,
// prop pivots, and the gameplay collision all use metres with +Y up.
function createChasmMesher(T, kit) {
  const batches=new Map(), a=new T.Vector3(), b=new T.Vector3(), n=new T.Vector3();
  function batch(material) {
    if (!material) throw new Error('Missing a Chasm finish');
    if (!batches.has(material)) batches.set(material,{p:[],n:[],u:[],c:[]});
    return batches.get(material);
  }
  function face(material, corners, hint=[0,1,0], shade=1, overrideUV) {
    const dest=batch(material);
    a.fromArray(corners[1]).sub(b.fromArray(corners[0]));
    b.fromArray(corners[2]).sub(n.fromArray(corners[0]));
    n.crossVectors(a,b).normalize();
    if (!n.lengthSq()) return;
    const reverse=n.x*hint[0]+n.y*hint[1]+n.z*hint[2]<0;
    if (reverse) n.negate();
    for (let j=1;j<corners.length-1;j++) for (const index of reverse?[0,j+1,j]:[0,j,j+1]) {
      const [x,y,z]=corners[index];
      let uv=overrideUV?.[index];
      if (!uv) uv=Math.abs(n.y)>.56?[x,z]:Math.abs(n.x)>Math.abs(n.z)?[z,y]:[x,y];
      dest.p.push(x,y,z); dest.n.push(n.x,n.y,n.z); dest.u.push(...uv); dest.c.push(shade,shade,shade);
    }
  }
  function box(mat,x0,y0,z0,x1,y1,z1,opts={}) {
    const v=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];
    const s=opts.shade||1;
    face(opts.top||mat,[v[4],v[5],v[6],v[7]],[0,1,0],s,opts.topUV);
    face(mat,[v[0],v[1],v[2],v[3]],[0,-1,0],s*.79);
    face(mat,[v[0],v[1],v[5],v[4]],[0,0,-1],s);
    face(mat,[v[3],v[2],v[6],v[7]],[0,0,1],s);
    face(mat,[v[0],v[3],v[7],v[4]],[-1,0,0],s);
    face(mat,[v[1],v[2],v[6],v[5]],[1,0,0],s);
  }
  function beam(mat,start,end,r,d=r,sides=4) {
    const p=new T.Vector3(...start),q=new T.Vector3(...end),dir=q.clone().sub(p).normalize();
    const right=new T.Vector3(0,1,0);
    if(Math.abs(dir.y)>.97)right.set(1,0,0);
    right.cross(dir).normalize();
    const up=new T.Vector3().crossVectors(dir,right).normalize();
    const ring=(point)=>Array.from({length:sides},(_,j)=>{
      const theta=(j+.5)*2*Math.PI/sides, k=sides===4?Math.SQRT2:1;
      return point.clone().addScaledVector(right,r*k*Math.cos(theta)).addScaledVector(up,d*k*Math.sin(theta)).toArray();
    });
    const lo=ring(p),hi=ring(q);
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides,mid=right.clone().multiplyScalar(Math.cos((j+1)*2*Math.PI/sides)).addScaledVector(up,Math.sin((j+1)*2*Math.PI/sides));
      face(mat,[lo[j],lo[k],hi[k],hi[j]],mid.toArray());
    }
    face(mat,lo,dir.clone().negate().toArray()); face(mat,hi,dir.toArray());
  }
  function lathe(mat,x,y,z,profile,sides=20,phase=0) {
    let previous;
    for(const [relY,radius] of profile) {
      const ring=Array.from({length:sides},(_,j)=>{
        const a=j*Math.PI*2/sides+phase;return [x+radius*Math.cos(a),y+relY,z+radius*Math.sin(a)];
      });
      if(previous){
        for(let j=0;j<sides;j++){
          const k=(j+1)%sides,theta=(j+.5)*2*Math.PI/sides+phase;
          const ny=previous.radius-radius;
          face(mat,[previous.ring[j],previous.ring[k],ring[k],ring[j]],
            [Math.cos(theta)*(relY-previous.y),ny,Math.sin(theta)*(relY-previous.y)]);
        }
      } else if(radius>0)face(mat,ring,[0,-1,0]);
      previous={ring,radius,y:relY};
    }
    if(previous?.radius>0) face(mat,previous.ring,[0,1,0]);
  }
  function model(group) {
    group.updateMatrixWorld(true);
    const p=new T.Vector3(),normal=new T.Vector3(),colour=new T.Color(),nm=new T.Matrix3();
    group.traverse(mesh=>{
      if(!mesh.isMesh||Array.isArray(mesh.material))return;
      const dest=batch(mesh.material),geo=mesh.geometry,attrs=geo.attributes,indices=geo.index?.array;
      nm.getNormalMatrix(mesh.matrixWorld);
      for(let i=0;i<(indices?.length||attrs.position.count);i++){
        const j=indices?indices[i]:i;
        p.fromBufferAttribute(attrs.position,j).applyMatrix4(mesh.matrixWorld);
        normal.fromBufferAttribute(attrs.normal,j).applyMatrix3(nm).normalize();
        dest.p.push(p.x,p.y,p.z);dest.n.push(normal.x,normal.y,normal.z);
        dest.u.push(attrs.uv?.getX(j)||0,attrs.uv?.getY(j)||0);
        if(attrs.color)colour.fromBufferAttribute(attrs.color,j);else colour.setRGB(1,1,1);
        dest.c.push(colour.r,colour.g,colour.b);
      }
    });
  }
  function build(root) {
    let triangles=0;
    for(const [material,data] of batches){
      const geo=new T.BufferGeometry();
      for(const [name,values,width] of [['position',data.p,3],['normal',data.n,3],['uv',data.u,2],['color',data.c,3]])
        geo.setAttribute(name,new T.Float32BufferAttribute(values,width));
      geo.computeBoundingSphere(); const obj=new T.Mesh(geo,material);
      obj.castShadow=true; obj.receiveShadow=true; obj.name='chasm-'+(material.name||'catalogue');
      root.add(obj); triangles+=data.p.length/9;
    }
    return {staticDraws:batches.size,triangles};
  }
  return {face,box,beam,lathe,model,build};
}

function buildChasmArt(G,layout,kit,draw) {
  const {box,face,beam,lathe}=draw;
  const mats={snowStone:kit.snowStone,paving:kit.paving,stoneWall:kit.stone,cliff:kit.rock,
    ice:kit.ice,snowIce:kit.snowStone,cedar:kit.timber,wood:kit.timber,
    jade:kit.jade,roof:kit.roof,darkWood:kit.timber,bronze:kit.bronze,snow:kit.snow};
  const trim=(x,y,z,w,h,d,m)=>box(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2);
  // Slice each ground polygon against the exposed wall faces. The same cut
  // follows a sloping bank, an individual tread or either level of a gallery.
  const wallFaces=[];
  function registerWall(min,max) {
    for(const axis of [0,2])for(const sign of [-1,1]){
      const along=2-axis, plane=(sign<0?min:max)[axis]+sign*.008;
      const normal=[0,0,0];normal[axis]=sign;
      wallFaces.push({axis,along,plane,normal,start:min[along],end:max[along],bottom:min[1],top:max[1]});
    }
  }
  function iceAtGround(points) {
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const p of points)for(let i=0;i<3;i++){
      min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);
    }
    for(const {axis,along,plane,normal,start,end,bottom,top} of wallFaces){
      if(plane<min[axis]||plane>=max[axis]||start>=max[along]||end<=min[along]||
        bottom>=max[1]+.35||top<=min[1])continue;
      const ends=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        if((a[axis]>plane)===(b[axis]>plane))continue;
        const t=(plane-a[axis])/(b[axis]-a[axis]);
        ends.push([a[along]+t*(b[along]-a[along]),a[1]+t*(b[1]-a[1])]);
      }
      if(ends.length!==2)continue;
      const [a,b]=ends.sort((p,q)=>p[0]-q[0]);
      const lo=Math.max(start,a[0]),hi=Math.min(end,b[0]);
      if(hi-lo<.001)continue;
      const grade=s=>a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0]);
      const corner=(s,h)=>axis===0?[plane,h,s]:[s,h,plane];
      // Clip at changes in wall height, including where a stair meets the
      // top of a retaining wall or a plinth meets the masonry above it.
      const cuts=[lo,hi];
      if(a[1]!==b[1])for(const height of [bottom-.35,bottom,top-.35,top]){
        const s=a[0]+(height-a[1])*(b[0]-a[0])/(b[1]-a[1]);
        if(s>lo&&s<hi)cuts.push(s);
      }
      cuts.sort((p,q)=>p-q);
      for(let i=1;i<cuts.length;i++){
        const l=cuts[i-1],r=cuts[i],mid=grade((l+r)/2);
        if(mid>=top||mid+.35<=bottom||r-l<.001)continue;
        const bandAt=s=>[corner(s,Math.max(bottom,grade(s))),corner(s,Math.min(top,grade(s)+.35))];
        const [ll,ul]=bandAt(l),[lr,ur]=bandAt(r);
        // Put the higher end of a taper first so the mesher gets a valid normal.
        const corners=ul[1]-ll[1]>ur[1]-lr[1]?[ll,ul,ur,lr]:[lr,ur,ul,ll];
        face(kit.plinth,corners,normal,1,corners.map(p=>[p[along],p[1]-grade(p[along])]));
      }
    }
  }
  const flatGround=(x,y,z,ex,ez)=>iceAtGround([[x,y,z],[x,y,ez],[ex,y,ez],[ex,y,z]]);
  const floors=layout.boxes.filter(b=>b.render!==false&&
    ['snowStone','ice','paving','wood','snowIce'].includes(b.material));
  for(const b of [...floors,...layout.boxes.filter(b=>b.render!==false&&['stoneWall','cliff'].includes(b.material))])
    registerWall(b.min,b.max);
  function wallDetails(brush) {
    const [x,y,z]=brush.min,[ex,ey,ez]=brush.max;
    if (ey-y<2.4) return;
    const along=ex-x>=ez-z,length=along?ex-x:ez-z,depth=along?ez-z:ex-x;
    if(length<2.9||depth>4.4)return;
    box(kit.ashlar,x-.11,ey-.28,z-.11,ex+.11,ey-.08,ez+.11);
    // Compact drifts stop and resume at irregular coping joints. A damaged
    // edge shows bare masonry, and occasional thin overhangs catch the sun.
    let step=0;
    for(let off=0;off<length-.08;){
      const unit=1.18+.39*Math.cos((x+z)*1.17+step*3.3);
      const span=Math.min(length-off,unit);
      if((step+Math.round(x+z))%6!==1){
        const lip=.09+.055*Math.sin(step*1.3+z),height=.055+.05*Math.cos(step*1.8+x);
        if(along)box(kit.snow,x+off,ey-.067,z-lip,x+off+span-.025,ey+height,ez+lip);
        else box(kit.snow,x-lip,ey-.067,z+off,ex+lip,ey+height,z+off+span-.025);
      }
      off+=span;step++;
    }
    box(kit.ashlar,x-.045,y,z-.045,ex+.045,Math.min(ey-.35,y+.57),ez+.045);
    registerWall([x-.045,y,z-.045],[ex+.045,Math.min(ey-.35,y+.57),ez+.045]);
    // Hand-cut capstones, keyed between the longer courses beneath the coping.
    const count=Math.ceil(length/2);
    for(let j=0;j<count;j++) {
      const la=(along?x:z)+j*length/count,lb=la+length/count-.035;
      if(along)box(kit.ashlar,la,ey-.45,z-.04,lb,ey-.28,ez+.04);
      else box(kit.ashlar,x-.04,ey-.45,la,ex+.04,ey-.28,lb);
    }
    if(brush.id==='north-screen'||brush.id==='south-screen'){
      // Blind gates with sealed timber shutters. Both yards see the same
      // engaged bays, so the solid sight screen has an architectural purpose.
      const bay=(ex-x)/3,head=ey-.64,sill=y+.54;
      for(const [front,sign] of [[z,-1],[ez,1]]){
        for(let i=0;i<3;i++){
          const cx=x+(i+.5)*bay, half=bay*.35;
          const zz=front+.035*sign;
          trim(cx,sill,zz,half*2,head-sill,.09,kit.timber);
          for(const dx of [-half,half])trim(cx+dx,sill-.09,zz+.035*sign,.18,head-sill+.22,.18,kit.ashlar);
          trim(cx,head-.08,zz+.09*sign,half*2+.38,.21,.30,kit.ashlar);
          trim(cx,sill-.11,zz+.09*sign,half*2+.35,.18,.31,kit.ashlar);
          trim(cx,(head+sill)/2,zz+.06*sign,half*2,.10,.05,kit.charcoal);
        }
        for(let i=0;i<=3;i++){
          const xx=x+i*bay;
          trim(xx,y+.09,front,.34,ey-y-.3,.38,kit.stone);
          trim(xx,ey-.51,front,.50,.28,.49,kit.ashlar);
        }
      }
    }
  }
  for(const brush of layout.boxes) {
    if(brush.render===false)continue;
    const [x,y,z]=brush.min,[ex,ey,ez]=brush.max,key=brush.material,m=mats[key];
    if(!m)throw new Error('Chasm box has an unknown material '+key);
    // Floors are patches of snow over paving. The exposed edges show the
    // mass underfoot instead of enlarged paving or ice projected vertically.
    let side=m,top=m;
    if(brush.id.startsWith('sanctuary-roof-'))side=top=kit.timber;
    if(['snowStone','paving','ice','snowIce','snow'].includes(key)&&ey-y>.42)side=kit.rock;
    if(brush.id==='stupa-terrace')side=kit.stone;
    if(key==='stoneWall')top=kit.snow;
    box(side,x,y,z,ex,ey,ez,{top});
    if(key==='stoneWall')wallDetails(brush);
  }
  for(const b of floors)flatGround(b.min[0],b.max[1],b.min[2],b.max[0],b.max[2]);
  for(const {points,normal,material} of layout.yardTerrace){
    face(material==='snow'?kit.snow:kit.ashlar,points,normal,material==='snow'?.98:.57);
    if(material==='stone'){
      // Exposed coping separates the white benches even at thumbnail scale.
      const [, ,right,left]=points;
      face(kit.paving,[left,right,[right[0],right[1]+.012,right[2]+.22],
        [left[0],left[1]+.012,left[2]+.22]],[0,1,0],.61);
    }
  }
  for(const ramp of layout.ramps) {
    const m=mats[ramp.material];
    if(!m)throw new Error('Chasm ramp has an unknown material '+ramp.material);
    for(const poly of ramp.polys||[]) {
      const slope=poly.normal[1]>.3;
      const soffit=ramp.id==='pillar-ramp'||ramp.id==='bridge-to-cloister';
      face(slope?m:soffit?kit.timber:ramp.stairs?kit.stone:kit.rock,poly.points,poly.normal);
      if(slope&&!ramp.stairs)iceAtGround(poly.points);
    }
    if(!ramp.stairs)continue;
    const [x,,z]=ramp.min,[ex,,ez]=ramp.max,alongX=ramp.axis==='x';
    const count=Math.max(1,Math.ceil(Math.abs(ramp.yb-ramp.ya)/.21));
    const rise=ramp.yb-ramp.ya;
    for(let j=0;j<count;j++){
      const t0=j/count,t1=(j+1)/count,high=ramp.ya+rise*(rise>0?t1:t0)+.008;
      const x0=alongX?x+(ex-x)*t0:x,x1=alongX?x+(ex-x)*t1:ex;
      const z0=alongX?z:z+(ez-z)*t0,z1=alongX?ez:z+(ez-z)*t1;
      const southFlight=ramp.id==='bridge-south-stairs'||ramp.id==='south-ice-stairs';
      box(southFlight?kit.ashlar:m,x0,high-Math.abs(rise/count)-.035,z0,x1,high,z1,
        {top:southFlight||j%4===1?kit.paving:m,shade:southFlight?.82:1});
      if(!alongX){
        const nosing=southFlight?.18:.095,nose=rise>0?z0:z1-nosing;
        box(kit.ashlar,x0,high-.06,nose,x1,high+.009,nose+nosing,{shade:southFlight?.42:.84});
        const driftWidth=.24+.32*(1+Math.sin(j*1.37+x0));
        for(const edge of [x0,x1-driftWidth])box(kit.snow,edge,high+.004,z0+.07,edge+driftWidth,high+.017,z1-.07);
      }
      flatGround(x0,high,z0,x1,z1);
    }
  }

  const inventory=new Map((window.portProps||[]).map(entry=>[entry.id,entry]));
  const templates=new Map(),props={};
  function place(id,x,y,z,angle=0,scale=[1,1,1],snow=true) {
    const cache=id+(snow?'/snow':'/dry');
    if(!templates.has(cache)) {
      const entry=inventory.get(id);
      if(!entry)throw new Error('Missing Chasm catalogue prop '+id);
      templates.set(cache,window.buildPortInventoryProp(G,entry,snow?'snow':'industrial'));
    }
    const obj=templates.get(cache);
    obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.fromArray(scale);
    draw.model(obj); props[id]=(props[id]||0)+1;
  }
  function stupa(x,y,z,w,h,d) {
    // Tibetan chörten profile: square throne, rising terraces, white-necked
    // vase, harmika, thirteen diminishing umbrella rings and a finial.
    trim(x,y,z,w,h*.055,d,kit.ashlar);
    trim(x,y+h*.055,z,w*.985,h*.025,d*.985,kit.engraving);
    for (const [v,sw,hh] of [[.08,.95,.05],[.13,.89,.045],[.175,.84,.095],[.27,.74,.048]])
      trim(x,y+h*v,z,w*sw,h*hh,d*sw,kit.jade);
    for(const s of [-1,1]){
      trim(x,y+h*.115,z+s*d*.465,w*.63,h*.028,.04,kit.gold);
      trim(x,y+h*.205,z+s*d*.421,w*.64,h*.045,.025,kit.engraving);
      trim(x+s*w*.465,y+h*.115,z,.04,h*.028,d*.63,kit.gold);
    }
    lathe(kit.jade,x,y,z,[[.318*h,w*.32],[.34*h,w*.374],[.37*h,w*.386],[.40*h,w*.381],
      [.45*h,w*.348],[.51*h,w*.276],[.545*h,w*.209],[.57*h,w*.165]],32);
    trim(x,y+h*.565,z,w*.32,h*.068,d*.32,kit.jade);
    trim(x,y+h*.631,z,w*.36,h*.026,d*.36,kit.gold);
    lathe(kit.jade,x,y,z,[[h*.65,w*.152],[h*.91,w*.05]],20);
    for(let j=0;j<13;j++){
      const yy=h*(.666+j*.018),r=w*(.157-j*.0087);
      lathe(j===12?kit.gold:kit.jade,x,y,z,[[yy,r],[yy+h*.011,r],[yy+h*.017,r*.84]],20);
    }
    lathe(kit.gold,x,y,z,[[h*.9,w*.044],[h*.936,w*.084],[h*.951,w*.062],[h*.965,w*.027],[h*.981,w*.036],[h,w*.005]],20);
  }
  function bell(x,y,z,w,h) {
    const rad=w/2;
    lathe(kit.bronze,x,y,z,[[.02,rad*.98],[.08*h,rad],[.12*h,rad*.9],[.33*h,rad*.71],
      [.63*h,rad*.62],[.78*h,rad*.54],[.85*h,rad*.39],[.88*h,rad*.22]],32);
    for(const [v,r] of [[.095,.97],[.17,.86],[.52,.66],[.71,.61]])lathe(kit.gold,x,y,z,
      [[v*h,r*rad],[(v+.012)*h,(r+.014)*rad],[(v+.023)*h,(r-.01)*rad]],32);
    lathe(kit.bronze,x,y,z,[[.88*h,rad*.15],[.95*h,rad*.14],[1*h,rad*.10]],14);
    for (const dx of [-.22,.22])beam(kit.charcoal,[x+dx,y+h-.12,z],[x,y+h+.12,z],.035,.035,6);
    for(let j=0;j<20;j++){
      const a=j*2*Math.PI/20;
      const dx=Math.cos(a)*rad*.668,dz=Math.sin(a)*rad*.668;
      lathe(kit.gold,x+dx,y+.57*h,z+dz,[[0,.055],[.045,.07],[.082,.035]],6);
    }
  }
  function column(x,y,z,w,h,d,stone=false) {
    const m=stone?kit.ashlar:kit.jade;
    for(const [bottom,top,scale] of [[0,.09,1],[.09,.155,.91],[.155,.82,.76],[.82,.89,.86],[.89,.96,1],[.96,1,.9]])
      trim(x,y+h*bottom,z,w*scale,h*(top-bottom),d*scale,m);
    if(!stone) for(const level of [.17,.77])trim(x,y+h*level,z,w*.78,h*.053,d*.78,kit.engraving);
    if(!stone) for(const level of [.175,.23,.77,.81])trim(x,y+h*level,z,w*.79,h*.014,d*.79,kit.gold);
    trim(x,y+h-.008,z,w*.91,.055,d*.91,kit.snow);
  }
  function boulder(x,y,z,w,h,d,seed) {
    const count=24,rings=[];
    // Individual fracture planes lean in different directions. The cap
    // follows the windward crown instead of ringing every rock in white.
    const lee=seed*1.89;
    for(const [band,relY,r] of [[0,-.015,.81],[1,.23,1],[2,.5,.94],[3,.74,.87],[4,.852,.782],[5,.914,.625],[6,.978,.29]]){
      const ring=[];
      for(let i=0;i<count;i++){
        const theta=i*2*Math.PI/count+.095*Math.sin(lee+band*.7+i*.61);
        const bevel=.94+.14*Math.cos(i*1.6+lee)+.055*Math.cos(i*2.3+band*.56);
        const shoulder=band>0&&band<6?.073*Math.sin(theta+lee)+.052*Math.cos(i*1.5+seed)+.018*Math.cos(i*3.3+band):0;
        ring.push([x+w*(.5*r*Math.cos(theta)*bevel+.05*relY*Math.sin(lee)),
          y+h*(relY+shoulder),z+d*(.5*r*Math.sin(theta)*bevel+.06*relY*Math.cos(lee))]);
      }
      if(band)for(let j=0;j<count;j++){
        const k=(j+1)%count,low=rings[band-1],shade=.74+.14*Math.sin(seed+j*2.12+band);
        const winter=band===6;
        const mat=winter?kit.snow:kit.cliffRock;
        const normal=[ring[j][0]-x,band>=4?h*.53:.1,ring[j][2]-z];
        face(mat,[low[j],low[k],ring[k]],normal,winter?.97:shade);
        face(mat,[low[j],ring[k],ring[j]],normal,winter?.95:shade+.06);
      }
      rings.push(ring);
    }
    face(kit.snow,rings[6],[0,1,0]);
  }
  let index=0;
  for(const landmark of layout.landmarks) {
    const {kind,position:[x,y,z],size:[w,h,d]}=landmark;
    if(kind==='stupa')stupa(x,y,z,w,h,d);
    else if(kind==='bell')bell(x,y,z,w,h);
    else if(kind==='pillar'||kind==='bridgePier')column(x,y,z,w,h,d,kind==='bridgePier');
    else if(kind==='boulder'){
      index++;
      boulder(x,y,z,w,h,d,index);
      // Fallen pieces nest at the foot of the larger rock within its cover
      // footprint, giving its base several overlapping fracture silhouettes.
      boulder(x+.30*w,y,z+.20*d,w*.36,h*.34,d*.42,index+21);
    }
    else if(kind==='doorLeaf'){
      trim(x,y,z,w,h,d,kit.timber);
      for(const t of [.16,.48,.83])trim(x,y+h*t,z,w+.035,h*.055,d+.035,kit.charcoal);
      for(const dx of [-1,1])trim(x+dx*w*.38,y,z,.06,h,d+.05,kit.timber);
    }
  }
  const bridge=layout.boxes.find(b=>b.material==='wood'&&b.min[2]<=35&&b.max[2]>=73);
  if(bridge) {
    const [x,,z]=bridge.min,[ex,y,ez]=bridge.max;
    const count=Math.ceil((ez-z)/.29);
    for(const xx of [x+.32,ex-.32])beam(kit.timber,[xx,y-.29,z],[xx,y-.29,ez],.13,.20);
    for(const pier of layout.landmarks.filter(p=>p.kind==='bridgePier')){
      const at=pier.position[2];
      box(kit.ashlar,x+.12,y-.72,at-.60,ex-.12,y-.28,at+.60);
      box(kit.timber,x-.15,y-.35,at-.39,ex+.15,y-.19,at+.39);
    }
    for(let j=0;j<count;j++) {
      const a=z+j*(ez-z)/count,b=z+(j+1)*(ez-z)/count;
      // The donor texture has six boards across each 1.4 m tile. Cut one
      // board out of its atlas and run its long grain across the bridge.
      const grain=.9+.08*Math.cos(j*2.17),offset=(j%6+.09)*1.4/6;
      const v=(j*1.73)%4.2;
      const left=x-.07-.11*Math.sin(j*3.14+.47*j),right=ex+.09+.10*Math.cos(j*2.16);
      box(kit.bridgeWood,left,y+.005,a+.009,right,y+.066,b-.009,{shade:grain,
        topUV:[[offset,v],[offset,v+3.9],[offset+.19,v+3.9],[offset+.19,v]]});
      for(const x0 of [x+.26,ex-.26])trim(x0,y+.055,(a+b)/2,.07,.025,.12,kit.charcoal);
    }
  }
  // Main handrails dip between upright posts. Thin suspenders terminate at
  // the deck and repeat closely enough to read at eye level.
  for(const {a,b} of layout.rails||[]) {
    const dx=b[0]-a[0],dz=b[2]-a[2],steps=Math.max(1,Math.round(Math.hypot(dx,dz)/2));
    for(let j=0;j<=steps;j++) {
      const t=j/steps,x=a[0]+dx*t,z=a[2]+dz*t,y=a[1]+(b[1]-a[1])*t;
      const main=2.63-1.58*Math.sin(Math.PI*t);
      if(j===0||j===steps){
        trim(x,y,z,.28,main+.10,.28,kit.timber);
        for(const band of [.18,main-.12])trim(x,y+band,z,.31,.10,.31,kit.charcoal);
      }else beam(kit.rope,[x,y,z],[x,y+main,z],.045,.045,6);
      if(j){
        const prev=(j-1)/steps,prevY=a[1]+(b[1]-a[1])*prev;
        for(const fraction of [.52,1]) beam(kit.rope,
          [a[0]+dx*prev,prevY+(2.63-1.58*Math.sin(Math.PI*prev))*fraction,a[2]+dz*prev],
          [x,y+main*fraction,z],fraction===1?.09:.038,undefined,6);
      }
    }
  }
  // Each flag hangs from its own section of cord. The sewn edge stays fixed
  // while the hem lifts, twists and ripples with the wind across the yard.
  const T=G.THREE, clothPositions=[],clothColors=[],clothVertices=[],clothIndex=[];
  const clothWind={value:new T.Vector2()}, clothTime={value:0};
  function flags(start,end,count) {
    const colours=[kit.flagBlue,kit.paper,kit.red,kit.flagGreen,kit.flagYellow];
    const p=t=>[start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t-.7*Math.sin(t*Math.PI),
      start[2]+(end[2]-start[2])*t];
    for(let j=0;j<count;j++) {
      const l=p(j/count),r=p((j+1)/count);
      beam(kit.rope,l,r,.025,.025,5);
      const base=clothPositions.length/3,color=colours[j%5].color;
      for(let row=0;row<=2;row++)for(let col=0;col<=4;col++){
        const u=col/4,v=row/2,point=p((j+.10+.78*u)/count);
        const drop=v*(.49+.04*Math.sin(j+u*7)+.025*Math.cos(3*j-u*13));
        clothPositions.push(point[0],point[1]-drop,point[2]);
        clothColors.push(color.r,color.g,color.b);
        clothVertices.push(drop,u,v,j*1.71+start[2]);
        if(row&&col){
          const i=base+row*5+col;
          clothIndex.push(i-6,i-5,i,i-6,i,i-1);
        }
      }
    }
  }
  // The ties clear the player and converge just beneath the upper gilt band.
  for(const [x,z,h] of [[7.86,28.45,2.48],[7.84,45.63,2.48],[31.76,48.16,2.48]]){
    beam(kit.timber,[x,h-.42,z],[x,4.95,z],.052,.052,6);
    lathe(kit.gold,x,4.91,z,[[0,.078],[.11,.078],[.205,.01]],8);
    flags([19.5,5.5,36],[x,4.87,z],Math.round(Math.hypot(x-19.5,z-36)/.78));
  }
  flags([35.5,6.42,40],[41.8,6.38,46],12);
  flags([7.84,4.89,45.63],[21.1,4.49,48.1],17);
  flags([68.07,7.94,47.7],[79.49,7.19,46.2],14);
  const flagGeometry=new T.BufferGeometry();
  flagGeometry.setIndex(clothIndex);
  flagGeometry.setAttribute('position',new T.Float32BufferAttribute(clothPositions,3));
  flagGeometry.setAttribute('color',new T.Float32BufferAttribute(clothColors,3));
  flagGeometry.setAttribute('hang',new T.Float32BufferAttribute(clothVertices,4));
  const clothUV=[];
  for(let i=0;i<clothVertices.length;i+=4)clothUV.push(clothVertices[i+1],clothVertices[i+2]);
  flagGeometry.setAttribute('uv',new T.Float32BufferAttribute(clothUV,2));
  flagGeometry.computeVertexNormals();
  const flagMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98,flatShading:true});
  flagMaterial.name='prayer-cloth';
  flagMaterial.onBeforeCompile=shader=>{
    shader.uniforms.printInk={value:kit.border.map};
    shader.vertexShader='varying vec2 clothUV;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nclothUV=uv;');
    shader.fragmentShader='varying vec2 clothUV;uniform sampler2D printInk;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
        vec3 ink=texture2D(printInk,clothUV).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,ink,.39);
        diffuseColor.rgb*=.94+.06*cos(clothUV.x*52.);`);
    shader.uniforms.clothWind=clothWind;
    shader.uniforms.clothTime=clothTime;
    shader.vertexShader='attribute vec4 hang;uniform vec2 clothWind;uniform float clothTime;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float lift=length(clothWind);
        vec2 heading=clothWind/max(.001,lift);
        float wave=sin(clothTime*(4.+2.8*lift)+hang.w-4.2*hang.y-3.4*hang.z);
        vec2 bend=heading*lift*(.90+.065*wave)
          +vec2(-heading.y,heading.x)*(.075+.14*lift)*wave*hang.z;
        transformed.xz+=hang.x*bend;
        transformed.y+=hang.x*(1.-sqrt(max(.02,1.-dot(bend,bend))));`);
  };
  const flagMesh=new T.Mesh(flagGeometry,flagMaterial);
  flagMesh.name='chasm-prayer-flags'; flagMesh.receiveShadow=true;

  // Thin wind-packed drifts gather at masonry joints. The profile tapers
  // into the walking surface, leaving the worn routes between the yards bare.
  function windrow(x,z,dx,dz,y,length,width,height){
    const count=Math.ceil(length/1.3);
    let previous;
    for(let i=0;i<=count;i++){
      const t=i/count,along=t*length,xx=x+dx*along,zz=z+dz*along;
      const taper=.03+.97*Math.pow(Math.sin(Math.PI*t),.52);
      const reach=width*taper*(.81+.12*Math.sin(along*.8)+.12*Math.cos(along*1.46));
      const h=height*taper*(.84+.16*Math.sin(along*.89));
      const row=[[xx,y+h,zz],[xx-dz*reach*.47,y+h*.68,zz+dx*reach*.47],
        [xx-dz*reach,y+.012,zz+dx*reach]];
      if(previous)for(let j=1;j<3;j++)
        face(kit.snow,[previous[j-1],row[j-1],row[j],previous[j]],[0,1,0],1);
      previous=row;
    }
  }
  windrow(34.3,5.03,1,0,0,30.8,1.7,.42);
  windrow(65.97,6.1,0,1,0,10.7,1.1,.29);
  windrow(34.04,17.4,0,-1,0,9.8,1.1,.34);
  windrow(8.05,44.8,0,-1,0,15.7,1.35,.37);
  windrow(66,84.4,0,1,1.5,7.2,1.24,.36);
  windrow(38.4,94.86,-1,0,2.86,4.1,.69,.21);
  windrow(65.7,94.86,-1,0,2.86,6.2,.68,.22);
  if(bridge){
    const [x,,z]=bridge.min,[ex,y,ez]=bridge.max;
    windrow(ex-.10,z+2.2,0,1,y+.067,12.8,.43,.11);
    windrow(ex-.10,ez-17.6,0,1,y+.067,14.9,.56,.14);
    windrow(x+.08,z+23.3,0,-1,y+.067,6.8,.26,.075);
  }
  for(const [left,right] of [[46.25,53.75],[57.25,62.75]]){
    for(let x=left;x<right;x+=.72)
      box(kit.ashlar,x,1.5,82.02,Math.min(x+.70,right),1.526,82.54,{shade:.69});
  }
  // Cap the terrace front in individually jointed blocks, stopping where
  // the broad flight begins. Matching crest stones turn around each door jamb.
  for(let x=8;x<26.5;x+=1.5)
    box(kit.ashlar,x,2.19,27.70,Math.min(x+1.47,26.5),2.42,28.09);
  for(const x of [15.43,20.57]){
    for(let j=0;j<6;j++)box(kit.ashlar,x-.34,j*.56,47.28,x+.34,j*.56+.53,48.92,{shade:.86+.06*(j%2)});
    box(kit.stone,x-.48,3.19,47.19,x+.48,3.47,49.02,{top:kit.snow});
  }
  for(const [id,x,y,z,yaw,s,snow] of [
    ['riverbank-bridge-anchor',47.42,3,35.4,.26,.98,true],
    ['riverbank-bridge-anchor',52.53,3,72.8,2.83,1,true],
    ['riverbank-column-foot',11,2.4,24.1,.04,1.35,true],
    ['riverbank-lintel',11.4,0,44.35,.22,1,true],
    ['riverbank-incense-cup',19.48,0,32.65,-.33,.92,false],
    ['riverbank-spare-deck',35.4,1.5,43.1,.24,.9,true]
  ]) place(id,x,y,z,yaw,[s,s,s],snow);
  // Staggered overlapping slate courses join into one weathered roof.
  function slates(x0,x1,z0,z1,y0,y1,snowiness){
    const width=x1-x0,height=x=>y0+(y1-y0)*(x-x0)/width;
    const corners=(a,b,c,d,lift)=>[[a,height(a)+lift,c],[b,height(b)+lift,c],
      [b,height(b)+lift,d],[a,height(a)+lift,d]];
    // Snow and slate share a cut edge on the same course. Distant winter
    // roofs stay stable in the depth buffer, including the long card lens.
    const offset=(Math.round(x0*2)%2)*.38;
    const snowDepth=z=>snowiness+.28*Math.sin(x0*.41+z*.22)+.16*Math.cos(z*.30-x0*.66);
    for(let z=z0-offset;z<z1;z+=.76){
      const a=Math.max(z,z0),b=Math.min(z+.76,z1);
      if(b-a<=.006)continue;
      const noise=Math.sin(x0*17.7+z*35.27);
      const s=Math.max(0,Math.min(1,(snowDepth((a+b)/2)-.46)*3.6));
      const split=a+(b-a)*s,top=.05+.018*noise;
      if(split<b-.0001)face(kit.roof,corners(x0,x1,split,b,top),[0,1,0],.8+.14*noise);
      if(split>a+.0001)face(kit.snow,corners(x0,x1,a,split,top),[0,1,0],.84+.05*noise);
      if(b<z1-.01)face(kit.roof,[[x0,height(x0)-.02,b],[x1,height(x1)-.02,b],
        [x1,height(x1)+top,b],[x0,height(x0)+top,b]],[0,0,1],.64);
    }
  }
  const cloisterRoof=layout.boxes.find(b=>b.id==='cloister-roof');
  const [cx,,cz]=cloisterRoof.min,[ex,cy,ez]=cloisterRoof.max;
  const mid=(cx+ex)/2,cloisterHeight=x=>cy+.09+.96*(1-Math.abs(x-mid)/(mid-cx+.27));
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const a=mid+side*i*(mid-cx+.27)/7,b=mid+side*(i+1)*(mid-cx+.27)/7;
    slates(Math.min(a,b),Math.max(a,b),cz-.25,ez+.25,cloisterHeight(Math.min(a,b)),cloisterHeight(Math.max(a,b)),.64);
  }
  beam(kit.ashlar,[mid,cy+1.11,cz-.28],[mid,cy+1.11,ez+.28],.13,.12);
  // The jagged slate boundary and broken timbers are the actual roof geometry.
  for(const {points:p,material} of layout.roofFaces){
    if(material==='slate'){
      // A continuous boarding layer uses the same limits as the sloped
      // collision panels. Keep every hole along the actual broken perimeter.
      face(kit.timber,p,[0,-1,0],.68);
      for(const [a,b] of [[0,1],[2,3],[3,0]]){
        const down=([x,y,z])=>[x,y-.12,z];
        face(kit.paint,[p[a],p[b],down(p[b]),down(p[a])],
          [p[b][2]-p[a][2],0,p[a][0]-p[b][0]],.79);
      }
      slates(p[0][0],p[2][0],p[0][2],p[1][2],p[0][1],p[2][1],.23);
      face(kit.timber,[p[1],p[2],p[2].map((v,i)=>i===1?v-.17:v),p[1].map((v,i)=>i===1?v-.17:v)],[0,0,1],.73);
    }else{
      const low=p.map(([x,y,z])=>[x,y-.26,z]);
      face(kit.timber,p,[0,1,0]);face(kit.timber,low,[0,-1,0],.66);
      for(let k=0;k<4;k++){
        const j=(k+1)%4;face(kit.timber,[p[k],p[j],low[j],low[k]],
          [p[j][2]-p[k][2],0,p[k][0]-p[j][0]],.78);
      }
    }
  }
  const roofHeight=x=>8.16+5.6*(1-Math.abs(x-81)/13);
  // The rear gable survives. A torn timber truss silhouettes the collapse.
  // Closed ashlar below the rear ridge gives the torn rafters a dark
  // silhouette. Recess the timber lining on the sanctuary-facing side.
  for(const x of [68,94]){
    beam(kit.timber,[x,8.11,21.87],[81,13.83,21.87],.22,.2);
    beam(kit.timber,[x,8.12,29.58],[81,13.81,29.58],.17,.16);
    beam(kit.timber,[x,7.97,29.58],[81,7.97,29.58],.17,.14);
  }
  for(const x of [73.5,77.5,81,84.5,89]){
    beam(kit.timber,[x,8.01,22.45],[x,roofHeight(x)-.11,22.45],.11,.12);
  }
  // Only the western king-post and one diagonal brace survive on the torn bay.
  beam(kit.timber,[77.1,8.05,29.58],[77.1,roofHeight(77.1),29.58],.12,.13);
  beam(kit.timber,[81,8.06,29.58],[77.1,roofHeight(77.1)-.3,29.58],.12,.12);
  beam(kit.timber,[81,13.84,21.55],[81,13.84,30.0],.22,.19);
  // Carved fascia distinguishes the elevated gallery from the stone room below.
  for(const [a,b] of [[77.62,87.94],[93.07,93.9]]){
    box(kit.timber,a,2.7,26.96,b,3.02,27.05);
    box(kit.engraving,a,2.76,27.05,b,2.91,27.08);
    for(let x=a+.35;x<b;x+=1.28)trim(x,2.73,27.095,.11,.22,.055,kit.bronze);
  }
  box(kit.timber,77.57,2.68,22.2,77.64,3.03,27.05);
  for(const z of [22.7,25.95])
    beam(kit.timber,[77.96,2.27,z],[77.96,2.72,z+(z<23?.66:-.66)],.10,.12);
  // Stone capitals and stepped haunches leave a deep rectangular opening in
  // each bay. The main piers and lintels also define their collision.
  for(const [x,y,z] of layout.cloisterLanterns){
    beam(kit.bronze,[x,y+.31,z],[x,5.70,z],.026,.026,6);
    lathe(kit.bronze,x,y,z,[[-.32,.09],[-.27,.24],[-.23,.25]],8);
    lathe(kit.lamplight,x,y,z,[[-.23,.21],[.18,.22]],8);
    lathe(kit.bronze,x,y,z,[[.17,.28],[.22,.28],[.34,.09]],8);
    for(const dx of [-.15,.15])for(const dz of [-.15,.15])
      beam(kit.bronze,[x+dx,y-.24,z+dz],[x+dx,y+.21,z+dz],.013,.013);
  }
  for(const b of layout.boxes.filter(b=>b.id.startsWith('cloister-post-'))){
    const x=(b.min[0]+b.max[0])/2,z=(b.min[2]+b.max[2])/2;
    trim(x,1.52,z,1.09,.29,1.40,kit.ashlar);
    trim(x,5.23,z,1.08,.2,1.45,kit.ashlar);
    trim(x,5.43,z,1.11,.25,1.73,kit.ashlar);
  }
  for(const b of layout.boxes.filter(b=>b.id.startsWith('cloister-rear-'))){
    const [x,y,z]=b.min,[xx,yy,zz]=b.max;
    face(kit.shade,[[xx+.018,y,z],[xx+.018,y,zz],[xx+.018,yy,zz],[xx+.018,yy,z]],[1,0,0],.49);
    for(let stop=z+.85;stop<zz-.30;stop+=1.75)
      box(kit.timber,xx+.02,y,stop-.035,xx+.07,yy,stop+.035,{shade:.53});
  }
  for(const b of layout.boxes.filter(b=>b.id.startsWith('turn-')&&b.id.includes('-crown'))){
    const [x,y,z]=b.min,[xx,yy,zz]=b.max;
    box(kit.engraving,x-.06,y+.13,z-.08,xx+.06,y+.39,zz+.08);
    box(kit.ashlar,x-.24,yy-.11,z-.19,xx+.24,yy+.12,zz+.19);
    box(kit.snow,x-.20,yy+.12,z-.17,xx+.23,yy+.20,zz+.16);
    for(const end of [x+.64,xx-.64])trim(end,y-.35,(z+zz)/2,1.49,.35,zz-z+.14,kit.ashlar);
  }
  function siteMarker(letter,x,y,z,scale) {
    // Paint is inlaid into the courtyard surface, visible from all approaches.
    const mat=kit.red,strokes=letter==='A'?
      [[[-.63,.7],[0,-.72]],[[0,-.72],[.63,.7]],[[-.38,.2],[.38,.2]]]:
      [[[-.52,-.7],[-.52,.7]],[[-.52,-.7],[.25,-.7]],[[.25,-.7],[.54,-.38]],[[.54,-.38],[.23,-.01]],
       [[-.52,-.01],[.23,-.01]],[[.23,-.01],[.6,.32]],[[.6,.32],[.29,.7]],[[.29,.7],[-.52,.7]]];
    for(const [a,b] of strokes)beam(mat,[x+a[0]*scale,y,z+a[1]*scale],[x+b[0]*scale,y,z+b[1]*scale],.1*scale,.008);
  }
  siteMarker('A',24.6,.035,36,1.5);siteMarker('B',78.3,.035,36.3,1.5);
  // The ridge ends a few metres outside the route walls. A signed distance
  // contour follows the courtyards' individual terraces, cutting the eastern
  // and western voids away from the islet as seen in the overhead view.
  const supports=[...floors,...layout.ramps];
  const outcropBounds=[...supports.map(b=>[b.min[0],b.min[2],b.max[0],b.max[2]]),
    [29,3,70,15],[33,14,67,29],[24,43,42,84],[30,73,56,83],[64,42,81,50],[33,38,43,60]];
  const plateau=new Map();
  function groundVertex(x,z){
    const key=x+','+z;
    if(plateau.has(key))return plateau.get(key);
    let distance=100;
    for(const [x0,z0,x1,z1] of outcropBounds)
      distance=Math.min(distance,Math.hypot(Math.max(0,x0-x,x-x1),Math.max(0,z0-z,z-z1)));
    const yaw=.54*Math.sin(x*.48+z*.18)+.31*Math.cos(z*.39-x*.14);
    const margin=2.1+yaw+.8*Math.abs(Math.sin(x*.32-z*.23));
    const gorgeDistance=Math.min(Math.hypot(Math.max(40-x,0,x-66),Math.max(30-z,0,z-80)),
      Math.hypot(Math.max(62-x,0,x-87),Math.max(64-z,0,z-76)));
    const shoulder=Math.max(0,Math.min(1,(gorgeDistance-1.3)/8));
    const texture=Math.sin(x*.52+z*.19)*.16+Math.sin(z*.37-x*.24)*.28+Math.sin(x*.8-z*.69)*.09;
    let h=-5.74+6.55*shoulder+texture*(.25+shoulder);
    for(const obj of supports) {
      if(x<obj.min[0]-1.4||x>obj.max[0]+1.4||z<obj.min[2]-1.4||z>obj.max[2]+1.4)continue;
      let y=obj.max[1];
      if(obj.axis){const axis=obj.axis==='x'?0:2;
        const t=Math.max(0,Math.min(1,((axis===0?x:z)-obj.min[axis])/(obj.max[axis]-obj.min[axis])));
        y=obj.ya+(obj.yb-obj.ya)*t;
      }
      h=Math.min(h,y-.56);
    }
    const point={x,z,y:h,field:margin-distance};
    plateau.set(key,point);return point;
  }
  function cliffEdge(a,b,inside){
    const length=Math.hypot(a.x-b.x,a.z-b.z);
    if(length<.024)return;
    const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
    let nx=b.z-a.z,nz=a.x-b.x;
    if(nx*(inside.x-mx)+nz*(inside.z-mz)>0){nx=-nx;nz=-nz;}
    nx/=length;nz/=length;
    function profile(p){
      // Sample the contour's outward normal, retaining continuity as adjacent
      // cells meet at the same crossing and reveal the deep bedding planes.
      const ex=groundVertex(p.x-.22,p.z).field-groundVertex(p.x+.22,p.z).field;
      const ez=groundVertex(p.x,p.z-.22).field-groundVertex(p.x,p.z+.22).field;
      const dl=Math.hypot(ex,ez),ux=dl>.001?ex/dl:nx,uz=dl>.001?ez/dl:nz;
      const fold=Math.sin(p.x*.32+p.z*.2)+.48*Math.cos(p.z*.49-p.x*.21);
      const fracture=Math.abs(Math.sin(p.x*.21-p.z*.32));
      const toe=-13.4+1.2*Math.sin(p.z*.23)+1.02*Math.sin(p.x*.33);
      // Dipping shelves expose broad triangular scarps between faults.
      const depth=p.y-toe,ledge=.30+.13*fold;
      const shelf=Math.max(0,Math.min(1,fold*1.2+.32));
      const tiers=[[0,0],[-.2-.15*fracture,.23],[-depth*ledge,-.44+fold*.63],
        [-depth*(ledge+.075),-.4+fold*.63+shelf*(.97+.35*fracture)],[-depth*(.65+.074*fold),-.52+fracture*.85],
        [-depth*(.78+.054*fold),-.46+fracture*.84-.71*(1-shelf)],[toe-p.y,-.62+.93*fracture]];
      return tiers.map(([dy,offset])=>[p.x+offset*ux,p.y+dy,p.z+offset*uz]);
    }
    const l=profile(a),r=profile(b);
    for(let j=1;j<l.length;j++){
      const tint=.75+.20*Math.cos(j*1.71+a.x*.33+b.z*.37);
      const mat=j===1?kit.snow:kit.cliffRock;
      face(mat,[l[j-1],r[j-1],r[j]],[nx,.02,nz],tint);
      face(mat,[l[j-1],r[j],l[j]],[nx,.02,nz],tint+.045);
    }
    // Joint-bounded spurs cut vertically through the tilted beds. Only
    // place one at a crossing of the fracture field, never at every cell.
    const station=p=>(p.x*.82+p.z*.61+2.1*Math.sin(p.z*.18))/5.7;
    if(Math.floor(station(a))!==Math.floor(station(b)) && !(mx>83&&mz>64&&mz<76)){
      const seed=station(a),width=1.1+.98*Math.abs(Math.sin(seed*3.17));
      const shoulder=.65+.8*Math.abs(Math.cos(seed*2.3)),baseY=(a.y+b.y)*.5;
      const apex=baseY-.6-Math.abs(Math.sin(seed*1.57))*2.45;
      const spur=(side,out,y)=>[mx-nz*side+nx*out,y,mz+nx*side+nz*out];
      const crown=spur(.13*width,.64*shoulder,apex),nose=spur(-.29*width,2*shoulder,apex-4.05);
      const west=spur(-width,.02,apex-1.35),east=spur(width,.06,apex-2.15);
      // Broad buried feet return into the bluff and leave no dangling tips.
      const baseYRock=Math.max(-11.5,apex-5.85);
      const lowWest=spur(-width*.73,-.48,baseYRock),lowEast=spur(width*.64,-.36,baseYRock+.24);
      face(kit.cliffRock,[crown,west,nose],[nx,.38,nz],.83);
      face(kit.cliffRock,[crown,nose,east],[nx,.22,nz],.93);
      face(kit.cliffRock,[west,nose,lowWest],[nx,0,nz],.69);
      face(kit.cliffRock,[nose,east,lowEast,lowWest],[nx,0,nz],.81);
    }
    // Icicles hang under the broken cornice. Thin tapered facets catch light
    // individually even when grouped in a single draw for the whole island.
    if(length>.63 && Math.sin(mx*1.54+mz*.67)>.08) {
      for(const t of [.21,.64]){
        const x=a.x*(1-t)+b.x*t+nx*.19,z=a.z*(1-t)+b.z*t+nz*.19;
        const y=a.y*(1-t)+b.y*t-.14,h=.36+.73*(.5+.5*Math.sin(x*5.7+z*1.8));
        const rad=.063+.047*Math.cos(mx*1.37+t);
        lathe(kit.icicle,x,y-h,z,[[0,.006],[h*.7,rad*.65],[h,rad]],5);
      }
    }
  }
  function triangle(points){
    const surface=[],edges=[];
    for(let i=0;i<3;i++) {
      const a=points[i],b=points[(i+1)%3];
      if(a.field>=0)surface.push(a);
      if((a.field>=0)===(b.field>=0))continue;
      const t=a.field/(a.field-b.field);
      const crossing={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
      surface.push(crossing);edges.push(crossing);
    }
    if(surface.length<3)return;
    const corners=surface.map(p=>[p.x,p.y,p.z]);
    // The continuous mantle covers the sloping banks. The schist breaks
    // through in outcrops rather than alternating triangular terrain tiles.
    face(kit.snow,corners,[0,1,0],.91+.05*Math.cos(points[0].x*.14+points[0].z*.18));
    iceAtGround(corners);
    if(edges.length===2)cliffEdge(edges[0],edges[1],points.find(p=>p.field>=0));
  }
  const grid=1.55;
  for(let z=-8;z<108;z+=grid)for(let x=-8;x<108;x+=grid){
    const a=groundVertex(x,z),b=groundVertex(x+grid,z),c=groundVertex(x+grid,z+grid),d=groundVertex(x,z+grid);
    triangle([a,b,d]);triangle([d,b,c]);
  }
  // Snow-filled hollow outside the alley wall and below the cloister. Sink
  // the broken beds into the bank, leaving the adjacent stair mouths clear.
  for(const [x,z,w,h,d] of [[30.0,51.2,4.1,1.8,3.8],[31.2,54.4,4.7,2.2,4.6],
    [29.5,56.9,3.8,1.5,2.7],[32.1,61.4,3.1,2.1,4.4],[34.8,66.7,5.6,2.4,4.7],
    [35.5,70.0,4.2,1.7,3.4],[31.1,75.0,5.1,2.1,3.8],[29.1,77.1,3.5,1.4,2.7]]){
    const bed=groundVertex(x,z);
    boulder(x,bed.y-h*.43,z,w,h,d,x+z);
  }
  // The glacier edge has an irregular snow shoulder behind its collision
  // face. Keeping the inner toe flush leaves the ice route clear.
  for(const bank of layout.boxes.filter(b=>b.bankSide&&!b.bankSide.lip)){
    const {horizontal,side}=bank.bankSide, along=horizontal?0:2, across=2-along;
    const start=bank.min[along],end=bank.max[along],inside=side===1?bank.min[across]:bank.max[across];
    const top=bank.max[1],base=bank.min[1],segments=Math.ceil((end-start)/1.65);
    const point=(s,h,offset)=>horizontal?[s,h,inside+side*offset]:[inside+side*offset,h,s];
    let previous;
    for(let j=0;j<=segments;j++){
      const s=start+(end-start)*j/segments,noise=Math.sin(s*1.1+inside*.33),fold=Math.cos(s*.64+inside*.21);
      const h=top+.32+.29*noise,width=1.9+.62*fold;
      const section=[point(s,base,.06),point(s,top-1.35,.04),point(s,h-.85,-.12),point(s,h-.35,-.14-.12*fold),
        point(s,h,.04),point(s,h+.18,width*.65),point(s,h-.14,width),point(s,base,width+.72)];
      if(previous)for(let k=1;k<section.length;k++){
        const up=k>=5&&k<=6,sign=k===7?side:-side;
        const normal=up?[0,1,0]:horizontal?[0,0,sign]:[sign,0,0];
        face(up?kit.snow:kit.rock,[previous[k-1],section[k-1],section[k]],normal,.89+.08*fold);
        face(up?kit.snow:kit.rock,[previous[k-1],section[k],previous[k]],normal,.90);
      }
      previous=section;
    }
  }
  // A double retaining terrace threads through the eastern arch abutment
  // and curls up against the sanctuary. Its north side meets the physical
  // ramp curb; the shelves spread over the unwalkable side of the bank.
  for(const f of layout.ascentTerrace){
    face(kit[f.finish],f.points,f.normal,f.shade);
  }
  for(const [x,y,z,w,h,d] of [[71.9,-4.65,61.6,3.8,2.45,2.7],[69.9,-4.6,79.3,7.8,3.1,4.6],
    [82.5,-5.2,76.9,7.6,2.95,4.6]])boulder(x,y,z,w,h,d,x*.21+z);
  // A broad frozen sheet drapes over the rock lip. The middle is smooth;
  // facets grow deeper only near its broken, blue-green lower edge.
  let last;
  for(let i=0;i<=44;i++){
    const z=64.55+i*.246,fold=.22*Math.sin(z*.94)+.14*Math.cos(z*2.64);
    const y=-3.11+.095*Math.cos(z*1.2),toe=-13.1+.84*Math.cos(z*1.9)+1.25*Math.cos(z*.73);
    const section=[[84.98,y-.06,z],[85.65,y,z],[87.78+fold,-4.65,z],[88.64+fold,-6.48,z],
      [88.32+fold,-9.55+.24*Math.sin(z*3),z],[87.88+.76*fold,toe,z]];
    if(last)for(let k=1;k<section.length;k++){
      const mat=k===1&&Math.cos(z*2.3)>.82?kit.snow:kit.ice;
      face(mat,[last[k-1],section[k-1],section[k],last[k]],k<3?[0,1,0]:[1,0,0],.84+.11*fold);
    }
    last=section;
  }
  // The stream crosses an oblique saddle in the glacial moraine. Wedge
  // stones form a complete intrados and the haunches widen into the banks.
  const arch=layout.outletArch;
  function archProfile(z){
    const offset=z-arch.center,r=Math.min(1,Math.abs(offset)/arch.span);
    const inner=arch.spring+arch.rise*Math.sqrt(1-r*r);
    const crown=arch.crown-.02*offset*offset+.15*Math.cos(.53*offset);
    const width=arch.depth+1.7*r*r;
    const x=arch.front+arch.skew*offset+.12*Math.sin(z*1.71);
    return {front:[x,inner,z],back:[x-width,inner,z],rim:[x+.17,crown,z],
      top:[x-width-.16,crown+.12,z]};
  }
  let prevArch=archProfile(60);
  for(let step=1;step<=80;step++){
    const z=60+step*.25,p=archProfile(z),q=prevArch;
    face(kit.rock,[q.front,p.front,p.rim,q.rim],[1,.02,-arch.skew],.66);
    face(kit.rock,[q.back,q.top,p.top,p.back],[-1,.02,arch.skew],.69);
    face(kit.ashlar,[q.front,q.back,p.back,p.front],[0,-1,0],.43);
    face(kit.snow,[q.rim,p.rim,p.top,q.top],[0,1,0],.91);
    prevArch=p;
  }
  for(let i=0;i<25;i++){
    const a=i*Math.PI/25+.004,b=(i+1)*Math.PI/25-.004;
    const pt=(t,outer)=>{
      const z=arch.center+(arch.span+(outer?.87:0))*Math.cos(t),p=archProfile(z);
      return [p.front[0]+.23,arch.spring+(arch.rise+(outer?1.1:0))*Math.sin(t),z];
    };
    face(kit.ashlar,[pt(a,false),pt(a,true),pt(b,true),pt(b,false)],[1,0,-arch.skew],.62+.17*Math.cos(i*2.3));
  }
  for(const [x,y,z,w,h,d] of [[76.8,-4.65,60.8,8,5.6,5.1],[78.1,-3.5,61.15,7.5,4.5,4.6],
    [67.4,-4.6,78.8,7.1,5.5,4.4],[65.8,-3.2,80.1,7.4,4.4,5.7]]){
    boulder(x,y,z,w,h,d,z);
  }
  // Stone voussoirs wrap the natural opening between the glacier and its
  // sheltered route. Their intrados follows the stepped collision arch.
  for(const [x,z,w,d,h] of [[55.53,52.6,1.42,3.4,4.25],[55.51,55.2,1.53,2.45,4.32],
    [64.56,51.7,1.54,2.7,4.4],[64.55,54.7,1.67,3.5,4.3]])
    boulder(x,-4.5,z,w,h,d,z);
  for(const [x,z,w,d,h] of [[56.2,52.8,3.1,3.6,.94],[58.5,54.3,3.4,3.1,.60],
    [61.7,53.2,3.7,3.2,.58],[64.2,54,2.4,3.8,.96]])
    boulder(x,-.76,z,w,h,d,x);
  for(const z of [50.94,56.06]){
    const cx=60,cy=-3.14,rx=4.16,ry=1.79,n=17;
    for(let j=0;j<n;j++){
      const a=j*Math.PI/n+.012,b=(j+1)*Math.PI/n-.012;
      const pt=(t,rad,dy)=>[cx+(rx+rad)*Math.cos(t),cy+(ry+dy)*Math.sin(t),z];
      face(kit.ashlar,[pt(a,0,0),pt(a,.51,.46),pt(b,.51,.46),pt(b,0,0)],[0,0,z<53?-1:1],.88+.11*Math.cos(j*2));
    }
  }
  // A few close-up accents give the west door an ironbound timber profile.
  trim(18,3.4,48.28,4.85,.2,.91,kit.red);
  trim(18,3.64,48.28,5.13,.24,1.09,kit.timber);
  trim(18,3.87,48.28,5.29,.12,1.17,kit.snow);
  return {catalogue:props,flagMesh,updateFlags(wind){
    const speed=Math.hypot(wind.x,wind.z);
    clothWind.value.set(wind.x,wind.z).multiplyScalar(1/Math.hypot(4,speed));
    clothTime.value=wind.time;
  }};
}

export { buildChasmArt, createChasmMesher };
