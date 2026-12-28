// Each passage has the same section, with a break wherever a lateral
// entrance interrupts the glazing. All lengths and inlays use deck metres.
export function galleries(layout,k,{box,beam,face}){
  for(const {id,x,z,X,Z,material,ya} of layout.slabs){
    if(material!=='tile'||id==='B')continue;
    const eastWest=X-x>Z-z,length=eastWest?X-x:Z-z;
    const p=(u,y,v)=>eastWest?[x+u,ya+y,(z+Z)/2+v]:[(x+X)/2+v,ya+y,z+u];
    const bar=(m,u,y,v,U,Y,V,shade=1)=>box(m,...p(u,y,v),...p(U,Y,V),{shade});
    const inlay=(m,u,v,U,V,shade=1)=>{
      const q=(a,b)=>p(a,.006,b);
      face(m,[q(u,v),q(U,v),q(U,V),q(u,V)],[0,1,0],shade);
    };
    // A pair of timber acoustic fins flank a continuous light trough.
    for(const sign of [-1,1]){
      const band=(mat,v,V,y,Y,shade)=>bar(mat,0,y,sign>0?v:-V,length,Y,sign>0?V:-v,shade);
      band(k.dark,.995,1.65,3.138,3.2);
      for(let j=0;j<6;j++)band(k.wood,1.009+j*.107,1.091+j*.107,3.057,3.14,.75+.075*j);
      band(k.bronze,.954,.991,3.091,3.2);
      band(k.lamp,1.643,1.677,3.131,3.2);
      band(k.iron,1.69,1.75,3.06,3.2);
      band(k.teal,1.76,1.88,3.085,3.2);
    }
    // Transverse joints split the light trough into removable panels.
    const bays=Math.ceil(length/2.5);
    for(let j=0;j<=bays;j++){
      const u=.069+(length-.138)*j/bays;
      bar(k.iron,u-.033,3.167,-.96,u+.033,3.2,.96);
      for(const s of [-1,1]){
        const v=1.74*s;
        bar(k.iron,u-.049,3.018,v-.055,u+.049,3.061,v+.055);
        bar(k.bronze,u-.021,3.009,v-.024,u+.021,3.018,v+.024);
      }
    }
    // Open centre lane. Bronze edging stops at each crossing.
    const sides=id==='bridge'?[[[1.8,15.5],[19.3,28]],[[1.8,14],[18,28]]]:
      id==='west-link'?[[[0,length]],[[4,length]]]:[[[0,length]],[[0,length]]];
    for(const [i,side] of sides.entries()){
      const s=i?1:-1;
      for(const [start,end] of side){
        const a=s*1.28;
        inlay(k.bronze,start,a,end,a+s*.037);
        inlay(k.verdigris,start,a+s*.047,end,a+s*.258,.61);
        inlay(k.bronze,start,a+s*.267,end,a+s*.3);
      }
    }
    if(id==='bridge'){
      // The underside is directly visible from the lower court.
      for(const s of [-1,1]){
        const v=s*1.78;
        bar(k.iron,.1,-.54,v-.094,27.9,-.38,v+.094);
        bar(k.verdigris,.1,-.556,v-.139,27.9,-.49,v+.139);
        bar(k.bronze,.1,-.51,v-.142,27.9,-.484,v+.142);
      }
      for(let i=0;i<=11;i++){
        const u=.25+i*2.5;
        bar(k.iron,u-.054,-.47,-1.7,u+.054,-.38,1.7);
        if(i%2===1){
          bar(k.trim,u-.113,-.54,-.79,u+.113,-.46,.79);
          bar(k.lamp,u-.074,-.56,-.72,u+.074,-.54,.72);
        }
      }
    }
  }
  // Aluminium mullion shoes, cedar handrail and a coloured exterior
  // spandrel. Fit each to its own glass segment, including the short ends.
  for(const {id,min:[x,y,z],max:[X,Y,Z]} of layout.glazing){
    if(Y-y>4)continue;
    const horizontal=X-x>Z-z,length=horizontal?X-x:Z-z;
    const n=Math.ceil(length/1.57);
    const p=(u,v,t)=>[horizontal?x+u:(X+x)*.5+t,y+v,horizontal?(Z+z)*.5+t:z+u];
    const outside=/front|nw|ne|left|west-end/.test(id)?-1:1;
    const band=(m,u,v,t,U,V,T)=>{
      const a=outside>0?t:-T,b=outside>0?T:-t;
      box(m,...p(u,v,a),...p(U,V,b));
    };
    band(k.verdigris,0,.404,.105,length,.594,.126);
    band(k.bronze,0,.394,.11,length,.42,.131);
    band(k.teal,0,2.89,.117,length,3.153,.154);
    band(k.bronze,0,2.87,.119,length,2.912,.178);
    band(k.wood,0,.997,-.19,length,1.051,-.114);
    band(k.bronze,0,.982,-.17,length,1.002,-.117);
    for(let j=0;j<=n;j++){
      const u=j*length/n;
      band(k.iron,u-.038,.948,-.168,u+.038,.988,-.07);
      band(k.silver,u-.068,.675,-.111,u+.068,.779,.11);
      band(k.iron,u-.051,2.84,.09,u+.051,3.17,.177);
      band(k.bronze,u-.022,2.933,.175,u+.022,2.977,.185);
      if(j===0||j===n)continue;
      if(j%2===1){
        beam(k.iron,p(u,2.827,-.082*outside),p(u,3.105,-.43*outside),.033);
        band(k.iron,u-.056,2.74,-.116,u+.056,2.889,-.069);
      }
    }
  }
}
