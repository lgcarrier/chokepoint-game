import { gates, chuteHeight } from './water.js';

const south=[0,0,1],up=[0,1,0];

function enamel(T) {
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const c=sheet.getContext('2d');
  c.textAlign='center';
  for(let i=0;i<3;i++) {
    c.save();c.translate(0,170*i);
    c.fillStyle='#e4d9ac';c.fillRect(0,0,1024,170);
    c.fillStyle='#0e383e';c.fillRect(6,6,1012,158);
    c.fillStyle='#ffc048';c.fillRect(387,10,250,150);
    c.fillStyle='#11282e';c.font='900 148px sans-serif';
    c.fillText('0'+(i+1),512,138);
    c.fillStyle='#f7edcb';c.font='bold 79px sans-serif';
    for(const s of [-1,1]){
      const x=512+s*316;
      c.fillRect(x-139,26,278,5);c.fillRect(x-139,139,278,5);
      c.fillText(s<0?'VANNE':'GATE',x,114,278);
      for (const y of [26,144]){
        c.beginPath();c.arc(512+483*s,y,7,0,2*Math.PI);c.fill();
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'spillway-gate-plates',map,roughness:.44,
    metalness:.14,emissiveMap:map,emissive:0x68604b});
}

export function gateHoists(G,layout,k,{box,beam,face,lathe}) {
  // The hoists sit on the downstream face of the existing corbels,
  // outside the road and behind the crest guard. Follow the west grade.
  const [west,,east]=layout.slabs.find(s=>s.id==='short').top;
  const grade=(east[1]-west[1])/(east[0]-west[0]);
  const crest=x=>east[1]-grade*Math.max(0,east[0]-x);
  const plates=enamel(G.THREE);
  const {dark,black,steel,teal,yellow,lamp}=k;
  for(const [i,x] of gates.entries()){
    // Keep the left-hand lintel below the descending arch. Flange pairs
    // stand proud of the deep web plates in the recessed gate guides.
    const y=crest(x)-2.67;
    for(const s of [-1,1]){
      const a=x+s*2.84;
      box(teal,a-.086,9.58,26.24,a+.086,crest(a)-1.63,26.53);
      box(steel,a-.14,9.85,26.52,a+.14,y+.17,26.58);
      beam(teal,[a,9.89,26.43],[x+s*.94,y+.2,26.43],.095);
      box(yellow,a-.16,9.93,26.53,a+.16,10.12,26.61);
      box(dark,x+s*1.52-.31,y+.57,26.18,x+s*1.52+.31,y+.75,26.84);
      box(lamp,x+s*1.52-.24,y+.53,26.62,x+s*1.52+.24,y+.62,26.85);
    }
    box(teal,x-3,y-.16,26.39,x+3,y+.2,26.63);
    for(const h of [y-.19,y+.18])box(steel,x-3.04,h,26.41,x+3.04,h+.056,26.71);
    box(black,x-1.77,y-.305,26.6,x+1.77,y+.305,26.77);
    const v=1-(i*170+3)/512,b=v-164/512;
    face(plates,[[x-1.72,y-.28,26.785],[x+1.72,y-.28,26.785],
      [x+1.72,y+.28,26.785],[x-1.72,y+.28,26.785]],south,1,[[0,b],[1,b],[1,v],[0,v]]);
  }

  for(const x of [31,39,47,55,64.8]){
    const terminal=x>60,outer=x===31||x===55||terminal,w=outer?.98:.75;
    const y=crest(x)+(outer?2.34:1.33),z=28.23;
    // Folded copper cap, face bands, service door on the crest side.
    const offset=terminal?-.59:0;
    box(teal,x-w-.06,y+.09,26.10+offset,x+w+.06,y+.22,28.04+offset);
    box(steel,x-w+.05,y+.22,26.23+offset,x+w-.05,y+.27,27.92+offset);
    box(dark,x-w+.11,y-.29,26.15+offset,x+w-.11,y-.17,28.07+offset);
    if(!terminal)for(const d of [-1,1]){
      const a=x+d*w*.64;
      box(teal,a-.062,crest(x)+.03,26.121,a+.062,y-.23,26.29);
      box(yellow,a-.069,crest(x)+.43,26.118,a+.069,crest(x)+.59,26.30);
    }
    // Shielded marker lantern, visible down both the crest and the chutes.
    lathe(dark,x,y+.27,27.12+offset,[[0,.24],[.12,.24],[.18,.138],[.27,.138]],8);
    lathe(lamp,x,y+.54,27.12+offset,[[0,.128],[.26,.128]],8);
    lathe(teal,x,y+.8,27.12+offset,[[0,.17],[.07,.17],[.15,.045]],8);
    // The stair-side terminal has no fourth gate. Dress the existing
    // ventilation recess rather than giving it a non-functional wheel.
    if(terminal){
      box(teal,x-.42,y-2.63,27.31,x+.42,y-.47,27.46);
      box(black,x-.32,y-2.46,27.44,x+.32,y-.63,27.49);
      for(let j=0;j<10;j++){
        const h=y-2.39+j*.17;
        box(steel,x-.32,h,27.47,x+.32,h+.079,27.57);
      }
      continue;
    }

    // Outside sheave between the two cheek plates. The cable on the
    // downhill leg meets a striped travelling weight on twin guide rails.
    const axle=y-.95,weight=10.92;
    const wheel=(material,r,a,b)=>beam(material,[x,axle,z+a],[x,axle,z+b],r,r,16);
    box(dark,x-.56,10.25,27.88,x+.56,axle+.31,28.044);
    for(const d of [-1,1]){
      const a=x+d*.469;
      box(teal,a-.046,10.12,28.02,a+.046,axle+.12,28.21);
      box(steel,a-.069,10.13,28.19,a+.069,axle+.15,28.25);
      const cable=x+d*.332;
      beam(steel,[cable,weight+.36,z],[cable,axle,z],.036,.036,6);
      lathe(yellow,cable,weight+.46,z,[[0,.066],[.12,.066],[.18,.045]],6);
      for(let h=10.2;h<axle;h+=1.28)
        box(dark,a-.1,h,27.91,a+.1,h+.09,28.285);
    }
    // Index marks let the operator read gate travel from the service bridge.
    for(let j=0;weight+.72+j*.2<axle-.85;j++){
      const h=weight+.72+j*.2;
      box(j%5?k.white:yellow,x-.21,h,28.042,x-(j%5?.08:-.09),h+.037,28.062);
    }
    wheel(teal,.405,-.16,-.065);
    wheel(black,.345,-.066,.066);
    wheel(yellow,.405,.065,.137);
    wheel(dark,.293,.137,.158);
    for(let i=0;i<3;i++){
      const c=.31*Math.cos(i*Math.PI/3),s=.31*Math.sin(i*Math.PI/3);
      beam(yellow,[x-c,axle-s,z+.18],[x+c,axle+s,z+.18],.033,.039);
    }
    wheel(steel,.135,.16,.285);
    beam(teal,[x,axle,z+.26],[x,axle-.98,28.03],.069,.076);
    box(black,x-.403,weight-.48,28.03,x+.403,weight+.48,28.38);
    for(const h of [-.41,-.21,-.01,.19])
      box(h===-.21?k.hazard:teal,x-.39,weight+h,28.35,x+.39,weight+h+.18,28.425);

    // Cap joints and dark fillets follow the wet concrete cheeks rather
    // than a straight chord between the crest and the tailrace.
    for(let j=2;j<16;j++){
      const a=26+j*1.25,b=a+1.25;
      const p=(side,z,h)=>[x+side,chuteHeight(z)+h,z];
      for (const d of [-1,1])face(k.trim,[p(.679*d,a,1),p(.679*d,b,1),
        p(.605*d,b,1),p(.605*d,a,1)],up,.79);
      if(j%3===0)beam(k.trim,p(-.68,a,.99),p(.68,a,.99),.034,.018);
    }
  }
}
