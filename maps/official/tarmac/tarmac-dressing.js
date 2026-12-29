import { harborProps } from '../../../engine/world.js';

// Retain inventory UVs, normals and material inputs in the static batches.
function tarmacDressing(G,layout,kit,inventory){
  const {T,k,draw,lids,up,cube,quad,pad,panel,lampSites}=kit,{beam,box,polygon}=draw;
  const catalog=new Map(window.portProps.map(p=>[p.id,p])),models=new Map(),finishes=new Map();
  function place(id,x,y,z,w,h,d,yaw=0){
    if(!models.has(id)){
      // The shared catalogue only has a placeholder for the lighting mast.
      // Use the detailed model here without registering any new colliders.
      const obj=id==='light_mast'?harborProps(G).build(id):
        window.buildPortInventoryProp(G,catalog.get(id),'industrial');
      const bounds=new T.Box3().setFromObject(obj),center=bounds.getCenter(new T.Vector3());
      models.set(id,{obj,center,size:bounds.getSize(new T.Vector3()),base:bounds.min.y});
    }
    const {obj,center,size,base}=models.get(id),sx=w/size.x,sy=h/size.y,sz=d/size.z;
    obj.scale.set(sx,sy,sz);obj.rotation.y=yaw;
    obj.position.set(x-center.x*sx*Math.cos(yaw)-center.z*sz*Math.sin(yaw),y-base*sy,z+center.x*sx*Math.sin(yaw)-center.z*sz*Math.cos(yaw));
    draw.model(obj,m=>{
      if(!m.isMeshStandardMaterial)return m;
      if(!finishes.has(m)){
        const local=m===G.mats.get('wood_pallet')?k.wood:m.clone();
        local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'ymx-inventory';
        finishes.set(m,local);
      }
      return finishes.get(m);
    });
    inventory[id]=(inventory[id]||0)+1;
  }
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(kind==='crate'){
      place('crate_wood',x,y,z,w,h,d);
      for(const s of [-1,1]){
        const u=x+.355*s;
        beam(k.dark,[u,y+.018,z-.731],[u,y+h,z-.731],.031,.019);
        beam(k.dark,[u,y+.018,z+.731],[u,y+h,z+.731],.031,.019);
        beam(k.dark,[u,y+h+.006,z-.731],[u,y+h+.006,z+.731],.031,.014);
      }
      // Reinforced corners and freight paperwork on both lifting faces.
      for(const side of [-1,1]){
        panel('brand',x,y+.932,z+.735*side,.93,.157,0,side);
        for(const end of [-1,1]){
          cube(k.metal,x+.669*end,y+.107,z+.726*side,.096,.204,.024,.79);
          cube(k.metal,x+.669*end,y+h-.209,z+.726*side,.096,.182,.024,.79);
          cube(k.brass,x+.355*end,y+.359,z+.746*side,.069,.077,.016);
        }
      }
    }

  }
  function board(id,x,y,z,w,h,nx=0,nz=1){
    cube(k.dark,x,y-.06,z,nx?.13:w+.12,h+.12,nx?w+.12:.13);
    panel(id,x+.07*nx,y,z+.07*nz,w,h,nx,nz);
  }
  for(const [x,z,h] of [[28,43.71,6.04],[12.35,71.59,.56],[17.55,72.41,.56],[38.28,14,5.79],[28.74,72,1.72]]){
    const side=x===38.28?1:x===28.74?-1:0;
    board('flights',x,h,z,3.38,1.98,side,side?0:z===72.41?1:-1);
  }
  for(const [i,x] of [12,18,24,30].entries()){
    board('gate'+i,x,6.65,19.5,3,.88);
    for(const s of [-1,1])lids.beam(k.dark,[x+s,7.58,19.5],[x+s,9.5,19.5],.059);
    lampSites.push({x,y:7.45,z:20.8});
  }
  for(const [x,z,top,chart] of [[20,63.38,2.13,'brand'],[24.5,63.38,2.13,'brand'],[21.3,29.29,.81,'brand']])
    board(chart,x,(z<40?4:0)+top-.4,z,3,.47);
  for(const [x,z,n] of [[37.4,82.31,1],[57.6,82.31,1],[47,6.29,1],[19,59.7,1]]){
    const h=z===6.29?6.79:z===59.7?3.7:2.67;
    board('welcome',x,h,z,6.22,1.04,0,n);
    if(z===59.7)for(const x0 of [x-2,x+2])lids.beam(k.dark,[x0,h+1,z],[x0,5.5,z],.045);
  }
  for(const [x,y,z,nx,nz] of [[86.8,2.26,42.27,0,1],[86.7,2.2,41.73,0,-1],[72.84,.76,29.2,1,0],
    [72.3-.54,.76,29.2,-1,0],[69.4,-2.7,67.69,0,-1],[84.7,-2,65,-1,0],[46,-2.05,33.28,0,1],[65.72,-2.05,70,-1,0],
    [39.3,-2.15,51,1,0],[59.72,-2.15,51,-1,0],[57,-2.15,73.7,0,-1]]){
    board(z===51?(x<50?'belt0':'belt1'):y<0?'sort':'cargo',x,y,z,3.7,.91,nx,nz);
  }
  for(const [x,z] of [[82.35,42.31],[84,41.69],[53.3,82.31],[29.1,82.31]]){
    board('notice',x,1.28,z,.64,.64,0,z===41.69?-1:1);
  }
  // Large panels held by slender rods give long views an intermediate scale.
  for(const [x,y,z,nx,nz,name,reverse,h] of [[49.5,6.66,40,1,0,'Portes A','Fret B',7.6],
    [63,6.66,43,0,-1,'Tri • B','Passerelle',7.6],[24,3.06,70,0,1,'west','Sortie',5.5],
    [47,6.77,14,0,1,'Sûreté','Passerelle',9],[61,-.92,65,-1,0,'Tri • B','Bagages',.3]]){
    board(name,x,y,z,3.04,.74,nx,nz);
    panel(reverse,x-nx*.07,y,z-nz*.07,3.04,.74,-nx,-nz);
    for(const s of [-1,1]){
      const X=x+nz*s,Z=z-nx*s;
      lids.beam(k.dark,[X,y+.77,Z],[X,h,Z],.042);
    }
  }
  board('Passerelle',49.5,-.81,61.47,3.55,.83);
  board('Fret B',52.95,-1.78,61.34,1.65,.45);
  for(const x of [48.5,50.5])lids.beam(k.dark,[x,.02,61.47],[x,.3,61.47],.045);
  for(const x of [14.35,16,17.65,19.3,20.95,22.6]){
    for(const s of [-1,1])beam(k.gold,[x,.015,67.75+s*.28],[x-.38,.015,67.75],.082,.013);
  }
  for(const [x,y,z,id,size] of [[20.1,4,31.9,'A',3.65],[78.1,0,30,'B',4.15],]){
    const points=quad(x,y+.018,z,size,size);
    polygon(k.signs.material,[points[3],points[2],points[1],points[0]],up,1,k.signs.charts[id]);
  }
  for(const [x0,x1,z0,z1,y] of [[14,26,24,36,4],[72,86,22,34,0]]){
    const mid=(x0+x1)/2;
    for(const z of [z0,z1])pad(k.red,mid,y+.009,z,x1-x0,.099);
    for(const x of [x0,x1])pad(k.red,x,y+.009,(z0+z1)/2,.099,z1-z0);
    for(let x=x0+.2;x<x1;x+=.68)beam(k.red,[x,y+.012,z1],[x-.34,y+.012,z1+.35],.082,.015);
  }
  for(const x of [80,85,89])pad(k.gold,x,.008,36, .13,10);
  for(let x=65;x<96;x+=2.45)pad(k.white,x,.014,37.6,1.35,.14);
  for(const z of [15,17.5,20.4])pad(k.gold,70,.009,z,7,.15);
  for(const x of [65.4,68.4])pad(k.gold,x,.008,18, .14,10);
  for(const z of [30,31.5])pad(k.gold,67.1,.008,z,5.9,.11);
  for(let i=0;i<9;i++)beam(k.white,[64.22,.013,36+i*.55],[66,.013,34.22+i*.55],.143,.012);
  for(const [x,y,z,w,d] of [[49.5,-3.5,68,4,12],[58,-3.5,65.4,14,4.2],[73,-3.5,65.4,14,4.2],[80.6,-3.5,65.8,4.7,9.1],
    [80.2,0,46,4.7,7.9],[17.5,0,58,5,4],[25,0,75,4.7,13]]){
    if(w<d)for(const side of [-1,1])pad(k.gold,x+side*w/2,y+.009,z,.066,d);
    else for(const side of [-1,1])pad(k.gold,x,y+.009,z+side*d/2,w,.066);
  }
  for(const x of [43,50]){
    for(let j=0;j<5;j++)pad(k.white,x,.015,87.2+1.66*j,3.8,.67);
    pad(k.gold,x,.017,85.8,3.8,.56);
  }
  for(const z of [86,95.55])pad(k.gold,42.5,.014,z,43,.14);
  for(let x=22;x<64;x+=3.82)if(x<40||x>53)pad(k.white,x,.013,91,2.1,.126);
  pad(k.concrete,42.5,.004,84,43,4);
  for(const x of [11.4,27.7])pad(k.navy,x,4.008,31,.19,26);
  // Pad the outer airport up to the building foundations. Keep a hole for
  // each underground or sloping approach, including its full roof footprint.
  const xs=[...new Set([7,96,...layout.floors.flatMap(f=>[f.x0,f.x1])])].sort((a,b)=>a-b);
  const zs=[...new Set(layout.floors.flatMap(f=>[f.z0,f.z1]))].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=(xs[i-1]+xs[i])/2,z=(zs[j-1]+zs[j])/2;
    if(layout.at(x,z,0))continue;
    pad(z>86?k.asphalt:k.concrete,x,-.056,z,xs[i]-xs[i-1],zs[j]-zs[j-1]);
  }
  for(const x of [36,42,55,62])for(const z of [36.5,43.5]){
    cube(k.concrete,x,-.1,z,.74,3.68,.74);
    cube(k.dark,x,-.1,z,1.12,.55,1.12);cube(k.metal,x,3.16,z,1.19,.36,1.19);
  }
  // Pair the distant mast floodlights with visible low task lighting
  // over the ramp, the gate sill and the curb.
  for(const [x,y,z] of [[75,4.67,21.15],[63.67,3.55,30],[79.5,3.38,41.55]]){
    // The canopy and rolling shutter already carry their own linear LEDs.
    if(x===63.67)beam(k.glow,[x,y+.19,z-.86],[x,y+.19,z+.86],.065);
    lampSites.push({x,y:y-.24,z});
  }
  for(const [x,z] of [[6,42],[98,36],[66,11],[67,88],[14,85],[34,57]]){
    place('light_mast',x,-.08,z,1.18,12,2.5,Math.PI/2);
    lampSites.push({x,y:5,z});
  }
  for(let i=0;i<4;i++)place('jersey_barrier',68+i*2.58,-.055,42.9,2.4,.93,.58);
  for(const x of [8,13,18,68,73,78,83,88,93]){
    cube(k.gold,x,-.06,85.75,.19,.79,.19);
    cube(k.metal,x,.52,85.75,.21,.07,.21);
  }
  for(const [x,z] of [[33,49],[40,27],[71,54],[95,75],[29,52]]){
    place('traffic_cone',x,-.055,z,.49,.81,.49);
  }
  for(const x of [32,34,36])place('pallet_stack',x,-.055,60,1.5,1,1.3);
  for(const [x,z] of [[36,32],[72,58],[68,78],[90,80]])place('container20',x,-.055,z,2.4,2.6,6);
}

export { tarmacDressing };
