// A volcanic footing below the lowest vault seals the gaps at retaining
// walls. Parcels above it stay outside the actual stairs, gates and landings.
// A raised parcel has a separate bottom so its foundation cannot block
// either of the vaulted passages beneath the vines.
export function terraceGardens(T,k,near,perimeter,{stone,spur,scrub,tree}) {
  const {box,beam,face}=near;
  const shape=perimeter.map(([x,z])=>new T.Vector2(x,z));
  for(const tri of T.ShapeUtils.triangulateShape(shape,[]))
    face(stone,tri.map(i=>[shape[i].x,-3.18,shape[i].y]),[0,1,0]);
  let seed=97314;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function bed(x,z,X,Z,y,bottom=-3.26) {
    // Bed ends sit inside the retaining courses, away from their inner faces.
    box(stone,x+.055,bottom,z+.055,X-.055,y,Z-.055,{top:k.gravel,shade:.74+.19*random()});
  }
  for(const parcel of [
    [28,14,30,17,4.78],[30,16,34,17,4.14],[28,29,34,29.4,4.52],[34,32,36,40,2.47],
    [28,36,34,38,4.23],[23,38,34,40,4.21],[40,35,46,40,2.78],[50,32,56,40,2.74],
    [66,20,70,28,3.39],[66,32,70,38,3.41],[62,32,66,39,2.46],[62,39,64,40,2.45],
    [66,38,76,39,3.05],[73,39,76,52,2.98],[64,52,76,54,2.82],
    [13,38,13.5,49,2.31],[13,49,23,56,2.57],[23,51,34,56,2.42],[34,54,37,56,2.13],
    [20,56,37,63,2.07],[20,63,20.4,76,-.26],[31,63,37,72,1.61],[31,72,43,76,.84],
    [20,76,32,80,-.23],[32,76,40,76.5,-.2],[34,80,40,84,-.29],
    [45.4,76,46,84,-.21],[50,76,50.6,84,-.21],
    [59,54,76,58,2.58],[53,58,76,62,2.43],[53,62,76,66,2.21],
    [53,70,76,73,1.97],[53,73,76,76,1.61],[66,76,76,80,1.14],[66,80,76,84,.52]
  ])bed(...parcel);

  // Express the long grade as stepped dry-stone plots. Low basket-like
  // grapevines sit between the trellis lines on the exposed terraces.
  function vineyard(x,z,X,Z,y,rows) {
    const depth=(Z-z)/rows;
    for(let j=0;j<rows;j++) {
      const center=z+(j+.5)*depth;
      for(const h of [.45,.85])beam(k.iron,[x,y+h,center],[X,y+h,center],.015);
      const n=Math.ceil((X-x)/3.4);
      for(let i=0;i<=n;i++){
        const u=x+(X-x)*i/n;
        beam(k.wood,[u,y-.024,center],[u+.066,y+1.22,center],.055);
      }
      for(let u=x+.8;u<X-.58;u+=1.11+.34*random()) {
        const h=.8+.36*random();
        beam(k.wood,[u,y,center],[u-.092,y+.46,center],.047);
        scrub([u,y+.27,center+.16*random()-.08],h);
      }
    }
    // Only the narrow, exposed course along the edge needs individual
    // stones; one material batch serves all of the terraces.
    for(let u=x-.36;u<X+.24;){
      const end=Math.min(X+.32,u+.53+.61*random());
      box(k.darkStone,u,y-.29,Z-.19,end-.018,y+.13+.035*random(),Z+.012,{shade:.66+.32*random()});
      u=end;
    }
  }
  vineyard(24.4,51,32.6,56,2.42,2);
  vineyard(23.3,56,34.75,62.93,2.07,3);
  vineyard(60.8,54,73.81,58,2.58,2);
  vineyard(54.76,58.7,73.36,62,2.43,1);
  vineyard(54.77,62,73.16,65.68,2.21,2);
  vineyard(54.6,70.3,73.16,73,1.97,1);
  vineyard(54.37,73,73.16,75.89,1.61,1);
  vineyard(67.37,76.2,73.16,79.8,1.14,1);

  // The broad roof above Lower Mid reads as a working sun terrace. Keep
  // every planting below the sightline back to the harbor arches.
  for(const [x,z,X,Z,y] of [[43.45,55,44.64,68,3],[51.35,59,52.61,67,3],
    [43.45,70,52.61,71.17,3],[54,67.88,74.7,69.31,2.92]]) {
    box(k.limestone,x,y,z,X,y+.36,Z);
    box(k.gravel,x+.12,y+.36,z+.12,X-.12,y+.39,Z-.12);
    const count=Math.floor(Math.max(X-x,Z-z)/1.21);
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count;
      scrub([x+(X-x)*(X-x>Z-z?t:.5),y+.39,z+(Z-z)*(X-x>Z-z?.5:t)],.51+.28*random());
    }
  }
  // Cap each tunnel run above its own ceiling, keeping the volcanic
  // shoulders close to the exit while avoiding the staircase below.
  for(const [z,Z,base] of [[38.5,41.5,9.05],[41.5,45,7.55],[45,48.5,6.05],[48.5,52,4.55],[52,90,3.32]]) {
    for(let v=z+1.1;v<Z;v+=1.88)for(let i=0;i<5;i++){
      const x=77.15+i*2.03+.36*random(),r=1.32+random(),h=.41+.69*random()+.57*Math.cos(.3*v+i);
      const p=spur(near,x,base+h,v,r,h+.37,r*1.16);
      if(h>.8&&random()<.33)scrub(p,.77+.56*random());
    }
  }
  for(const [x,z,y,w,d,h] of [
    [16.9,52.6,2.57,3.05,3.4,2.06],[20.6,52,2.57,2.19,2.64,2.89],
    [21.64,57.71,2.07,1.2,1.6,2.34],[33.41,67.6,1.61,2.12,2.86,1.67],
    [25.91,38.98,4.21,1.94,.92,1.2],[63.74,35.74,2.46,1.24,2.68,1.42],
    [74.53,47.83,2.98,1.16,4.22,1.47],[37.61,82.1,-.29,1.8,1.66,.71],
    [29.04,78.1,-.23,2.21,1.43,.84],[23.85,78.4,-.23,2.52,1.49,.47]
  ]) {
    const p=spur(near,x,y+h,z,w,h+.31,d,11);
    scrub(p,.97);
    for(let i=0;i<9;i++){
      const a=i*2.4,r=.36+.53*random(),lift=h*(.13+.46*random());
      const q=spur(near,x+.8*w*Math.cos(a),y+lift,z+.8*d*Math.sin(a),r,lift+.32,r);
      if(i%3===0)scrub(q,.51+.47*random());
    }
  }
  for(const [x,y,z,h] of [[22,2.07,61,5.8],[34.3,1.61,64.26,6.1],[36.74,.84,74.36,4.72],
    [75.01,2.58,55.37,6.4],[74.93,2.21,64.22,5.34],[74.88,1.61,74.53,6.2],[71.62,.52,81.66,5.5]])
    tree(x,y,z,1.34,h,1.36);
}
