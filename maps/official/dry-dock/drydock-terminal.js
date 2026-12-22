
// The steel yard uses dark frames, safety ochre and weathered sea-green
// panels. Dimensions follow the shutter, stair and skylight brush edges.
function drydockTerminal(detail, layout) {
  const {box,beam,mesh,wall,stats}=detail;
  const iron=0x27363c, teal=0x176071, gold=0xee9f22, pale=0xffe9bf, red=0xb24427;
  function lights(x,y,z,width){
    box(iron,x-width/2,y,z-.15,x+width/2,y+.09,z+.15);
    mesh.box('lamp',x-width/2+.05,y-.042,z-.094,x+width/2-.05,y,z+.094,{castShadow:false});
    for(const dx of [-.44,.44])box(iron,x+width*dx-.018,y-.05,z-.116,x+width*dx+.018,y,z+.116);
  }
  function glazing(w,a,b,y,h,n){
    const pitch=(b-a)/n;
    w.panel(iron,a,y,.002,b,y+h,.09);
    for(let k=0;k<n;k++){
      const x=a+k*pitch,tint=k%5===2?0x42606b:k%3?0x628691:0x456a73;
      w.panel(tint,x+.045,y+.06,.09,x+pitch-.045,y+h-.06,.103);
      w.panel(0x85aabc,x+.045,y+h*.65,.103,x+pitch-.045,y+h-.06,.111);
      w.panel(iron,x+.04,y+h*.61,.11,x+pitch-.04,y+h*.66,.146);
    }
    w.panel(teal,a-.085,y-.088,.006,b+.085,y+.016,.2);
    w.panel(iron,a-.085,y+h,.004,b+.085,y+h+.07,.31);
  }
  // The stair cut-outs in the west and south parapets remain open.
  for(const [z,d,open,close] of [[56,1,83,89.5],[22,-1,75.1,78.9]]) {
    const w=wall('x',z,d);
    for(const [a,b] of [[68.24,open-.26],[close+.26,93.76]]){
      w.panel(teal,a,.37,0,b,1.42,.03);
      w.panel(gold,a,1.42,0,b,1.51,.035);
      w.panel(iron,a,3.43,0,b,3.62,.102);
      for(let s=a+.17;s<b;s+=3.32){
        if([71.8,81.3,91.5].some(u=>Math.abs(u-s)<1.08)||Math.abs(s-77)<2.22&&d<0)continue;
        w.panel(teal,s-.08,3.57,0,s+.08,6.74,.11);
      }
    }
    for(const [a,b] of (d>0?[[69.4,75.6],[75.9,82.78],[89.7,92.57]]:[[69.45,74.75],[79.3,85.75],[86,92.56]]))
      glazing(w,a,b,5.43,1.07,Math.ceil((b-a)/1.07));
    for(const s of [open-.14,close+.14]){
      w.panel(iron,s-.135,0,0,s+.135,3.65,.11);
      w.panel(gold,s-.106,.1,.11,s+.106,1.66,.135);
      for(let k=0;k<4;k++)w.panel(iron,s-.11,.25+k*.36,.135,s+.11,.398+k*.36,.15);
    }
    if(d>0) {
      w.panel(teal,83.22,3.58,.002,89.23,5.33,.021);
      w.panel(iron,83.02,5.26,.02,89.6,5.36,.54);
      w.strip(83.14,89.36,2.73,.23,-.191,'hazard');
      for(const x of [82.38,90.12]){
        w.panel(iron,x-.42,3.72,.007,x+.42,4.16,.067);
        w.panel(teal,x-.49,4.13,.01,x+.49,4.2,.39);
      }
      for(let k=0;k<35;k++){
        const y=(k+.5)*.2,x=82.5-(k+1)*.3;
        box(gold,x+.254,y,56.016,x+.30,y+.006,58.348);
      }
      w.sign('terminal',78.31,4.57,4.04,1.42,.135);
    } else {
      w.strip(75.12,78.88,3.14,.21,.017,'hazard');
      w.sign('bay3',86,2.45,1.54,1.54,.049);
    }
  }
  // A continuous clerestory along the high east wall. Back-painted glazing
  // retains the existing opaque envelope and leaves the stairs free.
  const east=wall('z',93.9,-1),west=wall('z',68.1,1);
  for(const w of [east,west]) {
    for(const z of [23,28.5,34,39.5,45])glazing(w,z,z+5.18,4.59,1.36,5);
    w.panel(iron,22.56,4.17,0,50.42,4.34,.16);
  }
  for(const [x,d] of [[68.5,1],[93.5,-1]]){
    const w=wall('z',x,d);
    for(const [a,b] of (d===1?[[22.6,45.25],[47.51,55.45]]:[[22.6,55.45]])){
      w.panel(teal,a,.36,0,b,1.31,.02);
      w.panel(gold,a,1.31,0,b,1.39,.024);
      for(let z=a+.1;z<b-.16;z+=3.8) {
        w.panel(iron,z-.064,.05,0,z+.064,2.95,.071);
        w.panel(gold,z-.071,.12,.071,z+.071,.91,.088);
      }
    }
  }
  // Shallow lattice trusses sit between glazing frames. No girder crosses
  // the breakable drop square or the access shaft into the dispatch office.
  for(const z of [26.8,35,39.1,47,49.5]){
    const end=z<36?93.9:82.63,start=z===35?79.44:68.1;
    for(const h of [5.94,6.57])box(iron,start,h,z-.103,end,h+.12,z+.103);
    const n=Math.ceil((end-start)/.89);
    for(let k=0;k<n;k++)beam(k%4===0?teal:iron,[start+(end-start)*k/n,6.03+.57*(k%2),z],
      [start+(end-start)*(k+1)/n,6.6-.57*(k%2),z],.071,.068);
    for(const x of [start+.14,end-.14])
      box(iron,x-.035,5.97,z-.035,x+.035,6.7,z+.035);
    stats.trusses++;
  }
  for(const x of [71.6,90.23]){
    box(iron,x-.16,5.66,22.1,x+.16,5.8,51.58);
    box(teal,x-.034,5.8,22.1,x+.034,5.94,51.58);
    for(const z of [23,29,35,41,47,51]){
      box(iron,x-.046,5.91,z-.032,x+.046,6.7,z+.032);
    }
  }
  // Overhead travelling hoist in the solid roof bay south of both skylights.
  for(const z of [47.37,48.63]){
    box(gold,71.08,5.08,z-.106,90.74,5.57,z+.106);
    box(iron,71,5.02,z-.16,90.8,5.09,z+.16);
    box(gold,71,5.56,z-.16,90.8,5.66,z+.16);
    for(let x=71.45;x<90.6;x+=1.22)box(0xad5e21,x,5.09,z-.13,x+.065,5.56,z+.13);
  }
  for(const d of [-1,1])wall('x',48+d*.765,d).sign('hoist',79.67,5.32,1.72,.48,.026);
  box(iron,81.43,4.76,47.13,82.96,5.03,48.87);
  mesh.cylinder('enamel','x',[82.2,4.68,48],.22,1.16,16,{tint:gold});
  for(const dx of [-.26,.26])box(iron,82.18+dx,4.06,47.98,82.22+dx,4.51,48.02);
  box(gold,81.84,3.88,47.85,82.56,4.13,48.15);
  for(let k=0;k<9;k++){
    const x=72.14+1.03*k;
    for(let j=0;j<6;j++){
      const point=t=>[x+1.03*t,5.14-.54*Math.sin(t*Math.PI),48.83];
      beam(iron,point(j/6),point((j+1)/6),.031);
    }
  }
  // Mark the actual floor volume at site A. Break up the paint into dashes,
  // rubbing strips and checker blocks at the shutter and stairs.
  for(const x of [74,87.91])for(let k=0;k<12;k++)box(gold,x,.001,28+k*1.5,x+.09,.006,28.97+k*1.5);
  for(const z of [28,45.91])for(let k=0;k<10;k++)box(gold,74+k*1.4,.001,z,74.96+k*1.4,.006,z+.09);
  for(let k=0;k<7;k++)box(pale,83.36+k*.87,.001,52.71,83.86+k*.87,.005,54.25);
  for(const x of [82.82,89.5])box(gold,x,.001,46.9,x+.095,.006,55.46);
  for(let k=0;k<16;k++)box(gold,91.32,3.1-k*.2,26.258+k*.3,93.48,3.106-k*.2,26.3+k*.3);
  for(const [x0,x1,z0,z1] of [[70.43,91,25.96,26.015],[70.45,70.515,26,46.05],[71.4,79.48,50.01,50.075],[79.435,79.49,50.075,55.49]]){
    box(gold,x0,4.244,z0,x1,4.272,z1);
    box(teal,x0,3.205,z0,x1,3.31,z1);
  }
  const front=wall('x',51.6,-1);
  front.sign('dispatch',74.19,3.61,2.92,.59);
  front.strip(68.65,77.35,3.89,.085,.04);
  const office=wall('x',55.46,-1);
  office.sign('schedule',71.5,4.94,2.76,1.54,.035);
  office.sign('plan',76.14,4.87,1.66,1.13,.045);
  for(const x of [73.83,74.19,74.62])office.art('waybill',x,4.99,.192,.094,.144);
  for(const y of [3.38,5.99])office.panel(teal,68.55,y,.003,77.4,y+.13,.054);
  for(const x of [69,70.5,72,73.5,75,76.5]){
    for(let k=0;k<5;k++)box(0x667370,x-.4,6.42-.084*k,51.75,x+.98,6.469-.084*k,51.845);
  }
  wall('x',50,-1).strip(71.5,79.37,3.083,.121,.055,'hazard');
  for(const x of [69,78.9])for(const y of [.3,.62,.94,1.26])box(gold,x-.155,y,50.34,x+.155,y+.125,50.35);
  for(const [i,z] of [31.3,42.3].entries())east.sign('bay'+(i+1),z,3.53,1.35,1.35,.436);
  wall('x',22.5,1).sign('bay0',86,1.87,1.98,1.98,.028);
  // Folded seams and reflective tape mark the paired roof lights and intake.
  for(const [x,z] of [[73,28],[83,36]]){
    for(const side of [-1,1]) {
      const u=x+3+side*3.14;
      for(let j=0;j<10;j++)box(gold,u-.098,7.15,z+.16+j,u+.098,7.16,z+.68+j);
      for(const t of [z+.15,z+4.91,z+9.84])mesh.cylinder('enamel','y',[u,7.17,t],.051,.048,6,{tint:iron});
    }
  }
  for(const [x,z] of layout.rooftopUnits){
    wall('x',z+.85,1).sign('vent',x,7.67,1.18,.43,.066);
    for(const d of [-1,1])box(gold,x+d*1.21-.036,7.16,z-.867,x+d*1.21+.036,8.1,z+.867);
  }
  wall('x',51.3,-1).sign('vent',78,7.71,2.26,.82);
  for(const x of [73.7,77.3,80.6])mesh.box('lamp',x,8.297,51.67,x+.39,8.31,52.21,{castShadow:false});
  for(const z of [45.275,47.475]) {
    const side=z<46?1:-1;
    for(const h of [.21,1.68])beam(h===.21?gold:teal,[60,-2.5+h,z+side*.021],[68,h,z+side*.021],.035,.12);
    for(let k=0;k<6;k++){
      const x=60.42+k*1.36,y=(x-68)*.3125;
      box(iron,x,y+.01,z-.036,x+.065,y+2.21,z+.036);
    }
  }
  drydockAqueduct(detail,lights);
}

function drydockAqueduct({mesh,box,wall,beam},lights) {
  const iron=0x253138,oxide=0xae4926,teal=0x19565b,brass=0xf0ab38;
  const grade=z=>Math.max(0,z-62)*.125;
  // Match the twenty facets of the original barrel. Ribs return directly
  // into the lining. Their legs land outside both side portal clearances.
  for(const z of [46.57,50,56.12,61.72,68,74,81.68]){
    const arc=(k,d,t)=>{
      const angle=k*Math.PI/20;
      return [14-(5.74-d)*Math.cos(angle),3.68+grade(z+t)+(3.4-d)*Math.sin(angle),z+t];
    };
    for(let k=0;k<20;k++){
      const angle=(k+.5)*Math.PI/20;
      mesh.poly('enamel',[arc(k,.19,-.13),arc(k+1,.19,-.13),arc(k+1,.19,.13),arc(k,.19,.13)],
        [Math.cos(angle),-Math.sin(angle),0],{tint:teal});
      for(const side of [-1,1])for(const [a,b,t,color] of [[-.015,.14,.082,iron],[.14,.19,.13,brass]]){
        const p=(k,d)=>arc(k,d,side*t);
        mesh.poly('enamel',[p(k,a),p(k+1,a),p(k+1,b),p(k,b)],[0,0,side],{tint:color});
        if(a===.14)mesh.poly('enamel',[arc(k,a,side*.082),arc(k+1,a,side*.082),p(k+1,a),p(k,a)],
          [-Math.cos(angle),Math.sin(angle),0],{tint:teal});
      }
    }
    const y=grade(z);
    for(const x of [8.26,19.74]){
      const u=x<14?8:19.55;
      box(teal,u,y-.022,z-.13,u+.45,y+3.69,z+.13);
      for(const h of [.35,1.07,3.48])box(brass,u-.01,y+h,z-.145,u+.46,y+h+.078,z+.145);
    }
  }
  for(const side of [-1,1]){
    const x=14+side*5.13;
    for(const [h,d,r,color] of [[3.87,0,.194,oxide],[4.4,-.07,.114,iron],[4.73,-.21,.081,brass]]) {
      for(const [a,b] of [[46.3,62],[62,82]]){
        const center=(a+b)/2;
        if(a===46.3)mesh.cylinder('enamel','z',[x+d*side,h,center],r,b-a,12,{tint:color});
        else {
          // A circle swept up the slope, with no stair-step at the grade break.
          const point=(k,z)=>[x+d*side+r*Math.cos(k*Math.PI/6),grade(z)+h+r*Math.sin(k*Math.PI/6),z];
          for(let k=0;k<12;k++){
            const theta=(k+.5)*Math.PI/6;
            mesh.poly('enamel',[point(k,a),point(k+1,a),point(k+1,b),point(k,b)],
              [Math.cos(theta),Math.sin(theta),0],{tint:color});
          }
        }
      }
      for(const z of [47,50,56.12,61.72,68,74,81.68]){
        const mid=x+d*side,y=h+grade(z);
        mesh.cylinder('enamel','z',[mid,y,z],r+.044,.109,12,{tint:iron});
        beam(iron,[mid,y,z],[x+side*.53,y,z],.072);
      }
    }
    const w=wall('z',side<0?8:20,-side);
    for(const [a,b] of (side<0?[[46.31,62],[62,81.98]]:[[46.31,55.99],[62,81.98]])){
      for(const [h,thick,tint] of [[1.28,.19,teal],[1.49,.048,brass]]) {
        mesh.poly('enamel',[[a,h],[b,h],[b,h+thick],[a,h+thick]].map(([z,y])=>w.pt(z,y+grade(z),.018)),w.normal,{tint});
      }
    }
    for(const z of (side<0?[53,65]:[65,77]))
      w.sign(z===53?'pump':'bay'+(z===65?2:1),z,grade(z)+2.29,z===53?2.64:1.14,1);
    // Drain covers inset in the screed, with rungs at a fixed physical pitch.
    const u=x-side*.18;
    for(let z=46.5;z<81.5;z+=.5){
      for(const [a,b,h,tint] of [[0,.5,.006,iron],[.025,.09,.01,0x79807c],[.265,.33,.01,0x79807c]]){
        const p=(d,t)=>[u+d,grade(z+t)+h,z+t];
        mesh.poly('enamel',[p(-.21,a),p(.21,a),p(.21,b),p(-.21,b)],[0,1,0],{tint,castShadow:false});
      }
    }
  }
  for(const [z,y] of [[52,3.45],[66,4.05],[78,5.3]]){
    lights(14,y-.09,z,2.1);
    for(const d of [-1,1])beam(iron,[14,y+.86,z],[14+d*.91,y,z],.037);
  }
  // Connector lamps and conduit reference its own slope, independently of
  // the vault over the main run. Crossbars stay flush with the existing roof.
  const floor=x=>-(x-20)*2.5/18;
  for(const z of [56.09,61.91]) {
    for(const [h,r,c] of [[1.16,.14,teal],[1.34,.044,brass],[2.26,.072,oxide]])
      beam(c,[20.34,floor(20.34)+h,z],[37.7,floor(37.7)+h,z],.066,r);
    for(const x of [20.5,26.3,32.1,37.53]){
      const roof=floor(x===37.53?31.9:x-.2)+3.2;
      box(iron,x-.08,floor(x)-.014,z-.093,x+.08,roof,z+.093);
    }
    const w=wall('x',z<59?56:62,z<59?1:-1);
    w.sign(z<59?'pump':'under',29,floor(29)+1.85,1.95,.68);
  }
  for(const x of [20.5,26.3,32.1]){
    const y=floor(x-.2)+3.11;
    box(iron,x-.13,y,56,x+.13,y+.1,62);
  }
  wall('z',20.3,1).sign('west',59,3.61,2.25,.82);
}

export { drydockTerminal };
