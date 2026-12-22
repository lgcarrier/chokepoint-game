
// Cargo from Chokepoint and market furniture from Village / the Mediterranean
// kit. A quarter-turn rotates the visual model and every solid part together.
function addNocturneStreetCover(props, box) {
  // Local model coordinates use the pivot and dimensions of the catalog asset.
  // The produce cart is authored with the axle at z=0 and its handles forward;
  // its catalog fitter centers the complete assembly, including those handles.
  const models = {
    crate_wood:{size:[1.1,1,.9], native:true},
    crate_stack:{size:[1.2,1.9,1], native:true},
    'village-produce-cart':{size:[1.33,1.02,2.16], design:[-.525,-.014,-.4075,.458273,.653996,.917014]},
    'stone-garden-trough':{size:[2.32,.94,.96], design:[-.505,0,-.325,.505,.385,.325]},
    'carved-stone-bench':{size:[1.85,.51,.6], design:[-.50,0,-.405,.50,.505,.405]},
    'village-cask-cradle':{size:[1.19,1.26,1.45], design:[-.38,.005,-.40,.38,.90,.52]},
  };
  function place(id,asset,x,y,z,quarter=0) {
    const {size,native,design}=models[asset];
    const yaw=quarter*Math.PI/2,cos=Math.round(Math.cos(yaw)),sin=Math.round(Math.sin(yaw));
    props.push({id,asset,kind:'street-cover',size,position:[x,y,z],yaw,nativeSize:!!native});
    let part=0;
    const rods=new Map();
    function world(a,b,c) {
      if(design) {
        a=(a-(design[0]+design[3])/2)*size[0]/(design[3]-design[0]);
        b=(b-design[1])*size[1]/(design[4]-design[1]);
        c=(c-(design[2]+design[5])/2)*size[2]/(design[5]-design[2]);
      }
      return [x+cos*a+sin*c,y+b,z-sin*a+cos*c];
    }
    function solid(x0,y0,z0,x1,y1,z1,material='wood') {
      const a=world(x0,y0,z0),b=world(x1,y1,z1);
      box(id+'-part-'+part++,a.map((v,i)=>Math.min(v,b[i])),a.map((v,i)=>Math.max(v,b[i])),
        material,{render:false,cap:true});
    }
    function rod(from,to,radius,material='wood') {
      const sub=(a,b)=>a.map((v,i)=>v-b[i]);
      const unit=v=>{const length=Math.hypot(...v);return v.map(n=>n/length);};
      const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const along=unit(sub(to,from));
      const u=unit(cross(along,Math.abs(along[1])>.9?[1,0,0]:[0,1,0])),v=cross(along,u);
      const ring=at=>Array.from({length:8},(_,i)=>{
        const angle=i*Math.PI/4;
        return world(...at.map((n,k)=>n+radius*(u[k]*Math.cos(angle)+v[k]*Math.sin(angle))));
      });
      const start=ring(from),end=ring(to);
      if(!rods.has(material))rods.set(material,[]);
      const faces=rods.get(material);
      function add(points) {
        const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
        faces.push({points,normal});
        // Follow the map's cap convention on walkable-facing facets. A spoke
        // or axle is too narrow to support an independent navigation layer.
        if(normal[1]>.65)faces.push({
          points:points.map(([x,y,z])=>[x,y+.035,z]).reverse(),normal:normal.map(n=>-n),
        });
      }
      add(start.slice().reverse());add(end);
      for(let i=0;i<8;i++) {
        const j=(i+1)%8;
        add([start[i],start[j],end[j],end[i]]);
      }
    }
    function crate(cx,base,w,h,d,skids) {
      const x0=cx-w/2,x1=cx+w/2,z0=-d/2,z1=d/2,lo=base+(skids ? .07 : 0),top=base+h,t=.045;
      // A wooden shipping case has six boards. Shots through it encounter
      // board thickness, and the gaps under its skids remain open.
      solid(x0,lo,z0,x1,lo+t,z1);
      solid(x0,top-t,z0,x1,top,z1);
      solid(x0,lo,z0,x0+t,top,z1);solid(x1-t,lo,z0,x1,top,z1);
      solid(x0,lo,z0,x1,top,z0+t);solid(x0,lo,z1-t,x1,top,z1);
      if(skids)for(const offset of [-w/2+.13,0,w/2-.13])
        solid(cx+offset-.045,base,z0+.01,cx+offset+.045,lo,z1-.01);
    }
    switch(asset) {
      case 'crate_wood': crate(0,0,1.1,1,.9,true); break;
      case 'crate_stack':
        crate(0,0,1.2,.95,1,true);
        crate(-.045,.95,.86,.6,.72,false);crate(-.045,1.55,.55,.35,.45,false);
        break;
      case 'stone-garden-trough':
        solid(-.5,0,-.315,.5,.13,.315,'limestone');
        for(const sign of [-1,1]){
          solid(-.5,.055,sign*.29-.0325,.5,.385,sign*.29+.0325,'limestone');
          solid(sign*.47-.035,.055,-.28,sign*.47+.035,.385,.28,'limestone');
        }
        break;
      case 'carved-stone-bench':
        for(const side of [-1,1])solid(side*.34-.07,0,-.335,side*.34+.07,.41,.335,'limestone');
        solid(-.5,.415,-.405,.5,.505,.405,'limestone');
        break;
      case 'village-cask-cradle': {
        // The barrel lies along Z. Narrow the top, bottom and end faces to
        // preserve the round silhouette instead of wrapping it in a solid box.
        for(const [z0,z1,r] of [[-.4,-.25,.305],[-.25,.25,.357],[.25,.4,.305]]) {
          for(let band=0;band<7;band++) {
            const y0=r*(2*band/7-1),y1=y0+2*r/7;
            const w=Math.sqrt(r*r-((y1+y0)*.5)**2);
            solid(-w,.53+y0,z0,w,.53+y1,z1);
          }
        }
        for(const sz of [-1,1]){
          solid(-.38,.005,sz*.29-.06,.38,.095,sz*.29+.06);
          for(const sx of [-1,1])solid(sx*.23-.065,.08,sz*.29-.06,sx*.23+.065,.28,sz*.29+.06);
        }
        break;
      }
      case 'village-produce-cart':
        for(let i=0;i<6;i++){
          const z=.74*((i+.5)/6-.5),half=.74/6*.435;
          solid(-.365,.4625,z-half,.365,.4975,z+half);
        }
        // Two dozen oranges fill the bed. Their silhouette sits between the
        // slats and the rails; the wheel hubs and handles remain separate.
        solid(-.30,.514,-.249,.30,.604,.249);
        for(const side of [-1,1]) {
          solid(side*.35-.0175,.48,-.405,side*.35+.0175,.62,.405);
          solid(-.37,.48,side*.39-.0175,.37,.62,side*.39+.0175);
          solid(side*.24-.02,.005,-.31,side*.24+.02,.41,-.27);
          // Model-space cylinders match the face-on wheel rim as well as
          // the spokes seen side-on. The space below the bed stays open.
          const at=(angle,r)=>[side*.43,.315+r*Math.cos(angle),r*Math.sin(angle)];
          for(let i=0;i<24;i++)rod(at(i*Math.PI/12,.30),at((i+1)*Math.PI/12,.30),.029,'iron');
          for(let i=0;i<10;i++)rod(at(0,0),at(i*Math.PI/5,.28),.014);
          rod([side*.43,.315,0],[side*.43-.095,.315,0],.048);
          rod([side*.30,.44,.26],[side*.30,.63,.91],.025);
        }
        break;
    }
    for(const [material,coverFaces] of rods) {
      const vertices=coverFaces.flatMap(f=>f.points);
      const min=[0,1,2].map(axis=>Math.min(...vertices.map(p=>p[axis])));
      const max=[0,1,2].map(axis=>Math.max(...vertices.map(p=>p[axis])));
      box(id+'-part-'+part++,min,max,material,{render:false,coverFaces});
    }
  }

  // The bridge spillways face a low cart and the public watering trough.
  // Keep both corners of the bridge itself clear for grouped escorts.
  place('west-delivery-cart','village-produce-cart',26.5,0,84.5,1);
  place('west-delivery-case','crate_wood',25.25,0,83.48);
  place('east-watering-trough','stone-garden-trough',69.8,0,86.0);
  place('east-watering-seat','carved-stone-bench',72.6,0,86.45);

  // A merchant loading the wine shop has left three staggered shoulder lines
  // along Grande Rue. The winery's uphill goods sit on a level loading plinth.
  place('rue-shipping-stack','crate_stack',17.65,0,72.85,1);
  place('rue-shipping-case','crate_wood',17.42,0,71.72,1);
  place('rue-cellar-cask','village-cask-cradle',18.85,0,49.10,1);
  place('rue-cellar-cask-mate','village-cask-cradle',18.82,0,50.47,1);
  box('rue-winery-plinth',[18.75,1.35,30.4],[21.3,1.80,31.87],'limestone',{cap:true});
  place('rue-winery-stack','crate_stack',19.48,1.80,31.16);
  place('rue-winery-case','crate_wood',20.62,1.80,31.17);

  // The harvest crew unloads on the sides of the terrace landings. Leave
  // the rising stair flights and the entire width of the olive arch open.
  place('olive-harvest-stack','crate_stack',74.63,0,74.45,1);
  place('olive-harvest-cart','village-produce-cart',74.30,0,72.98,1);
  place('olive-terrace-trough','stone-garden-trough',79.80,1.5,57.28);
  place('olive-terrace-seat','carved-stone-bench',81.82,1.5,56.34,1);
  place('olive-grove-case','crate_wood',73.85,3.5,29.25,1);
  place('olive-grove-case-upper','crate_wood',73.85,4.5,29.25,1);
  place('olive-grove-cask','village-cask-cradle',74.14,3.5,30.64,1);

  // A short windbreak beside the back garden, and a delivery parked just
  // outside the market. Neither lies inside the extraction or plant volumes.
  place('garden-potting-trough','stone-garden-trough',61.15,4,11.8);
  place('garden-potting-seat','carved-stone-bench',63.70,4,11.62);
  place('market-receiving-stack','crate_stack',61.15,0,68.75);
  place('market-receiving-case','crate_wood',62.40,0,68.78);
}

export { addNocturneStreetCover };
