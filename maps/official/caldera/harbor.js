const {PI,sin,cos}=Math;

// A net dries across the gunwale side of the landing. Cut diamond openings
// through the hanging mesh, letting the water show between the knotted lines.
function dryingRack(k,{face,beam,lathe},x,y,z,w){
  const post=i=>[x,y+1.79,z+i*w];
  for(const i of [0,1]){
    beam(k.wood,[x,y,z+i*w],post(i),.066);
    beam(k.wood,[x,y+.74,z+i*w],[x,y+.06,z+i*w+.46*(1-2*i)],.034);
    for(const h of [1.43,1.7])lathe(k.iron,x,y+h,z+i*w,[[0,.091],[.06,.091]],8);
  }
  const p=(u,v)=>[x+.098+v*(.23+.08*sin(u*17)),y+1.58-u*(1-u)-v*(1.16+.08*cos(u*13)),z+u*w];
  const m=20,n=8;
  const cord=(a,b)=>{
    const edge=([x,y,z],s)=>[x,y+s*.013,z];
    face(k.iron,[edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)],[1,0,0],.84);
  };
  for(let i=0;i<m;i++){
    const a=i/m,b=(i+1)/m;
    for(const t of [0,1])beam(k.wood,p(a,t),p(b,t),t?.014:.026);
    if(i%2===1){
      const [X,Y,Z]=p(a,0);
      lathe(i%3?k.tomato:k.plaster,X,Y,Z,[[-.085,.04],[0,.088],[.085,.04]],7);
    }
    for(let j=0;j<n;j++){
      cord(p(a,j/n),p(b,(j+1)/n));
      cord(p(b,j/n),p(a,(j+1)/n));
    }
  }
  for(const i of [0,1])beam(k.wood,[x,y+1.58,z+i*w],p(i,0),.026);
}

// A weathered timber derrick still carries its hook and block. The catch
// boxes sit beneath the boom, inboard of the moorings and ladder.
function derrick(k,{beam,lathe,box},x,y,z){
  const p=(u,v,d=0)=>[x-u,y+v,z+d];
  const post=p(0,3.63),head=p(2.34,2.84);
  beam(k.wood,p(0,0),post,.12);
  beam(k.wood,p(0,1.42),head,.084);
  beam(k.wood,p(0,.44),p(1.47,2.31),.073);
  for(const h of [0,.37,1.24,3.42])lathe(k.iron,x,y+h,z,[[0,.18],[.135,.18]],10);
  for(const s of [-1,1]){
    beam(k.iron,p(0,1.19,s*.12),p(0,0,s*.66),.051);
    beam(k.iron,post,p(2.28,2.81,s*.075),.025);
    beam(k.iron,p(2.26,2.81,s*.075),p(2.26,1.31,s*.075),.019);
  }
  beam(k.iron,p(2.26,2.82,-.149),p(2.26,2.82,.149),.123,.123,10);
  beam(k.brass,p(2.26,1.31,-.094),p(2.26,1.31,.094),.137,.137,10);
  beam(k.iron,p(2.26,1.21),p(2.26,1.04),.028);
  let previous=p(2.26,1.04);
  for(let i=1;i<=7;i++){
    const a=i*PI/5,end=p(2.36-.10*cos(a),1.04-.10*sin(a));
    beam(k.iron,previous,end,.027);
    previous=end;
  }
  // Clinker-slatted boxes, with vent gaps, bottom boards and hand rails.
  for(const [u,v,d,m] of [[-.58,0,-.74,k.shutter],[-.58,.408,-.74,k.wood],[-.26,0,-1.43,k.wood]]){
    const [a,b,c]=p(u,v,d);
    box(m,a-.49,b,c-.284,a+.49,b+.049,c+.284,{shade:.44});
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const X=a+s*.421,Z=c+t*.221;
        box(k.wood,X-.034,b,Z-.034,X+.034,b+.408,Z+.034);
      }
      for(let i=0;i<3;i++){
        const Y=b+.055+i*.116,X=a+s*.473,Z=c+s*.271;
        box(m,a-.459,Y,Z-.014,a+.459,Y+.099,Z+.014);
        box(m,X-.017,Y,c-.284,X+.017,Y+.099,c+.284);
      }
    }
  }
}

function lifeRing(k,{beam,box},x,y,z){
  box(k.wood,x-.066,y,z-.067,x+.066,y+1.66,z+.067);
  box(k.iron,x-.135,y+1.48,z-.132,x+.135,y+1.565,z+.132);
  const p=(i,r)=>[x+.161,y+1.19+r*sin(i*PI/12),z+r*cos(i*PI/12)];
  for(let i=0;i<24;i++){
    beam(i%6<2?k.plaster:k.tomato,p(i,.35),p(i+1,.35),.087,.087,7);
  }
}

// Outside the parapet, two masonry fingers step down to the tide. The
// launches in sea.js ride just clear of the ladders and timber fenders.
export function buildHarbor(k,mesh) {
  const {box,beam,lathe}=mesh;
  const piers=[[34,96,66,97.25]];
  const quay=k.limestone, trim=k.darkStone, deck=k.cobble;
  box(trim,34,-5,96,66,-.39,97.25,{top:deck});
  function curb(x,z,w,d,y,s) {
    box(trim,x,y-.22,z,x+w,y,z+d,{shade:s});
    box(quay,x+.027,y,z+.027,x+w-.027,y+.045,z+d-.027,{shade:s});
  }
  for(let i=0;i<30;i++)curb(34+i*32/30,96.78,32/30,.47,-.39,.81+.13*Math.cos(i*17));
  for(const [x,end] of [[39,109.5],[57,111.5]]) {
    const start=97.25,landing=start+3.29,h=-2.85;
    piers.push([x-1.26,start,x+1.26,end]);
    for(let j=0;j<10;j++){
      const y=-.39+(h+.39)*j/10,z=start+.329*j;
      box(quay,x-1.26,-5,z,x+1.26,y,z+.329,{shade:.88});
      box(deck,x-1.27,y-.079,z,x+1.27,y+.009,z+.36);
    }
    box(trim,x-1.26,-5,landing,x+1.26,h,end,{top:deck});
    if(x===39){
      derrick(k,mesh,x-.68,h,end-3.02);
      dryingRack(k,mesh,x+1.11,h+.045,landing+1.13,3.35);
      lifeRing(k,mesh,x+1.1,h+.045,end-1.34);
    }else{
      dryingRack(k,mesh,x+1.11,h+.045,landing+3.58,4.19);
      lifeRing(k,mesh,x-.79,h,landing+1.64);
    }
    for(const s of [-1,1]){
      const n=Math.round(end-landing),d=(end-landing)/n;
      for(let i=0;i<n;i++)curb(x+s*1.11-.17,landing+d*i,.34,d,h,.76+.15*Math.sin(i*16));
      for(const z of [landing+.45,end-2.16,end-.51]){
        const at=x+s*.95;
        lathe(k.iron,at,h+.045,z,[[0,.18],[.052,.18],[.072,.108],[.33,.114],[.351,.17],[.399,.168],[.41,.14]],12);
        beam(k.wood,[x+s*1.34,-4.65,z],[x+s*1.34,h-.034,z],.118,.1,8);
        for(let j=0;j<3;j++)lathe(k.wood,at,h+.129+j*.035,z,[[0,.127],[.012,.14],[.033,.127]],12);
      }
      // Lines loop from the dock bollards to floating eyes alongside each launch.
      if(s>0||x===57){
        const z=landing+.45;
        let prev=[x+s*.98,h+.2,z];
        for(let j=1;j<=10;j++){
          const t=j/10,p=[x+s*(.98+t*1.64),h+.2-1.157*t*t,z+.13*t];
          beam(k.wood,prev,p,.017,.018,5);
          prev=p;
        }
        lathe(k.tileEdge,prev[0],-4.13,prev[2],[[0,.035],[.13,.16],[.26,.15],[.32,.075],[.38,.048]],12);
      }
    }
    // Brass tread ladder bolted to the end of the landing.
    for(const s of [-.27,.27]){
      beam(k.iron,[x+s,h+.54,end+.15],[x+s,-4.22,end+.15],.036,.036,8);
      beam(k.iron,[x+s,h+.54,end+.15],[x+s,h+.54,end-.24],.036,.036,8);
      beam(k.iron,[x+s,h+.54,end-.24],[x+s,h,end-.24],.036,.036,8);
    }
    for(let j=0;j<5;j++)beam(k.brass,[x-.27,h-j*.29,end+.15],[x+.27,h-j*.29,end+.15],.028,.023,8);
  }
  return piers;
}
