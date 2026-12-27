import {tiledRoof} from './village.js';

// The long concrete arch has two tapered ribs, with open spandrels between
// the springings and the level deck. Everything under the deck is scenery.
function arch(k,{box,beam,face}){
  for(const z of [15.42,20.58]){
    const p=(u,h,d)=>[40+u*10,6.87-6.7*u*u+h,z+d];
    for(let i=0;i<40;i++){
      const a=i/20-1,b=(i+1)/20-1;
      const bottom=u=>-.52-.59*u*u;
      for(const s of [-1,1]){
        const d=.36*s;
        face(k.limestone,[p(a,0,d),p(b,0,d),p(b,bottom(b),d),p(a,bottom(a),d)],[0,0,s],.95-i%3*.04);
        beam(k.marble,p(a,-.07,d),p(b,-.07,d),.042,.05);
      }
      face(k.darkStone,[p(a,bottom(a),-.36),p(b,bottom(b),-.36),p(b,bottom(b),.36),p(a,bottom(a),.36)],[0,-1,0]);
      face(k.limestone,[p(a,0,-.36),p(a,0,.36),p(b,0,.36),p(b,0,-.36)],[0,1,0]);
      if(i%4===0){
        const [x,y]=p(a,0,0);
        box(k.darkStone,x-.15,y-.22,z-.24,x+.15,7.38,z+.24);
        if(z<18)beam(k.darkStone,p(a,-.35,0),p(a,-.35,5.16),.135);
      }
    }
    box(k.limestone,29.95,7.3,z-.44,50.05,7.5,z+.44);
  }
  for(const z of [15,21]){
    box(k.marble,29.94,7.83,z-.08,50.06,8,z+.08);
    box(k.enamel,30,7.57,z-.064,50,7.77,z+.064);
    const out=z>18?1:-1;
    for(let i=0;i<20;i++){
      const x=30.5+i;
      box(k.limestone,x-.115,7.47,z-.167,x+.115,7.86,z+.167);
      if(i%2)beam(k.brass,[x,7.64,z+.16*out],[x,7.64,z+.19*out],.075,.075,8);
    }
    // Fluted abutments and a contrasting cutwater course at the river.
    for(const x of [29.62,50.38]){
      box(k.darkStone,x-.53,-5.45,z-.72,x+.53,7.36,z+.72);
      for(let j=0;j<12;j++){
        const y=.31+j*.554;
        box(k.limestone,x-.59,y,z-.76,x+.59,y+.528,z+.76,{shade:.60+.08*(j%3)});
      }
      for(const y of [-4.58,-.14,6.99])box(k.limestone,x-.73,y,z-.92,x+.73,y+.33,z+.92);
    }
  }
}

function supports(k,{box,beam,lathe}){
  for(const x of [43,53])for(const z of [41,47]){
    lathe(k.darkStone,x,-5.7,z,[[0,1.44],[1.2,1.39],[1.34,1.26],[6.79,.87],[6.81,1.14],
      [7.16,1.14],[7.2,.94],[7.76,.94]],8,Math.PI/8);
    for(const s of [-1,1])beam(k.wood,[x+.5*s,.53,z],[x+3.2*s,2,z],.16);
    box(k.wood,x-1.06,1.54,z-1,x+1.06,1.8,z+1);
  }
  for(const x of [46,56])for(const z of [70,74]){
    lathe(k.limestone,x,-5.5,z,[[0,.77],[.85,.77],[.97,.53],[2.63,.53],[3.02,.83],[3.26,.83]],8);
    box(k.darkStone,x-.59,-2.67,69.16,x+.59,-2.23,74.84);
  }
  for(const [xs,zs,y] of [[[62.5,67,71,75,79.5],[75.48,81.52],.95],[[34.26,37.74],[92.6,95.3,97.73],-3.74]]){
    for(const x of xs){
      box(k.wood,x-.16,y-.34,zs[0]-.42,x+.16,y,zs.at(-1)+.42);
      for(const z of zs){
        const height=Math.min(1.68,(y+5)*.53);
        box(k.darkStone,x-.41,-5.6,z-.41,x+.41,-4.69,z+.41);
        box(k.wood,x-.2,-4.72,z-.2,x+.2,y,z+.2);
        for(const t of [-4.53,y-.52])box(k.iron,x-.22,t,z-.22,x+.22,t+.103,z+.22);
        if(y>0)beam(k.wood,[x,y-height,z],[x,y-.24,z+(z<78?1.65:-1.65)],.115);
      }
    }
    for(const z of zs)box(k.wood,xs[0]-.26,y-.25,z-.15,xs.at(-1)+.26,y,z+.15);
  }
}

function market(l,k,mesh){
  const {box,beam,face}=mesh;
  tiledRoof(k,mesh,35.8,39.8,60.2,48.2,6.94,1.72,{gable:k.wood});
  for(const z of [40.26,47.74]){
    box(k.wood,35.88,6.31,z-.22,60,6.7,z+.22,{shade:.63});
    box(k.wood,35.92,1.79,z-.21,64.98,2.08,z+.21,{shade:.58});
  }
  for(const {kind,x,y,z,w,h,d} of l.props)if(kind==='post'){
    box(k.wood,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade:.64});
    for(const t of [y+.37,y+3.45])box(k.iron,x-.17,t,z-.17,x+.17,t+.145,z+.17);
    for(const s of [-1,1])if(x+s>36&&x+s<60)
      beam(k.wood,[x,5.27,z],[x+s*1.24,6.45,z],.089,.114);
    if(z>44)continue;
    box(k.wood,x-.14,6.39,39.95,x+.14,6.72,48.05);
    for(const s of [-1,1])beam(k.wood,[x,5.14,44+s*3.74],[x,6.46,44+s*2.25],.095);
  }
  // Painted king-post trusses and sunburst fanlights frame both entries.
  for(const s of [-1,1]){
    const x=s<0?35.8:60.2;
    const p=(u,y,d=0)=>[x+s*d,y,44-s*u];
    const block=(m,u,y,d,w,h,b)=>box(m,x+s*d-b/2,y,44-s*u-w/2,x+s*d+b/2,y+h,44-s*u+w/2);
    block(k.enamel,0,6.49,.045,8.54,.23,.24);
    block(k.brass,0,6.53,.167,8.32,.035,.023);
    for(let j=-7;j<=7;j++){
      const u=j*.528,h=8.53-.383*Math.abs(u);
      beam(k.wood,p(u,6.92,.024),p(u,h,.024),.035);
    }
    for(const side of [-1,1]){
      beam(k.shutter,p(0,8.47,.09),p(side*4.16,6.92,.09),.082,.076);
      beam(k.wood,p(side*3.73,5.21,-.07),p(side*2.52,6.57,-.07),.087,.11);
      // The end brackets bear on continuous plates back to the first post.
      const z=44+side*3.74;
      box(k.wood,Math.min(x,x-s*.62)-.086,5.19,z-.12,Math.max(x,x-s*.62)+.086,5.42,z+.12);
      beam(k.wood,p(side*3.74,5.22,-.067),p(side*3.74,6.5,-.067),.105,.126);
    }
    for(let j=0;j<18;j++){
      const point=(a,r)=>p(r*Math.cos(a*Math.PI/18),7.14+r*Math.sin(a*Math.PI/18),.116);
      const r=j%2?.78:1.11;
      face(j%2?k.ochre:k.brass,[point(j,.21),point(j+.5,r),point(j+1,.21)],[s,0,0]);
    }
    beam(k.brass,p(0,7.14,.12),p(0,7.14,.21),.268,.268,16);
    block(k.wood,0,6.27,.202,4.22,.88,.169);
    face(k.ceramics.art,[p(-2,6.342,.293),p(2,6.342,.293),p(2,7.087,.293),p(-2,7.087,.293)],
      [s,0,0],1,k.ceramics.plate);
  }
  for(const z of [41.58,42.95,45.05,46.42])box(k.wood,35.82,6.583,z-.053,60.18,6.705,z+.053,{shade:.62});
  for(const x of [36.3,44.1,51.9,59.7]){
    const at=t=>[x,6.217-.65*Math.sin(t*Math.PI),40.26+t*7.48];
    garland(k,mesh,at,13,.437);
  }
  for(const z of [40.26,47.74])for(let j=0;j<6;j++){
    const at=t=>[36.3+(j+t)*3.9,6.24-.48*Math.sin(t*Math.PI),z];
    garland(k,mesh,at,7,.372);
  }
}

// The pennants taper and fold away from the rope. Keep the catenaries
// outside firing lanes and fasten each end to a post or a lantern collar.
function garland(k,{beam,face},at,count,height){
  const colors=[k.wine,k.ochre,k.enamel,k.marble,k.shutter,k.tileEdge];
  const vertical=at(0)[0]===at(1)[0],normal=vertical?[1,0,0]:[0,0,1];
  for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count;
    const start=at(a),end=at(b);
    beam(k.iron,start,end,.011);
    if(!i||i===count-1)continue;
    const m=colors[(i+Math.round(start[0]+start[2]))%colors.length];
    const point=(u,h)=>{
      const p=start.map((v,j)=>v+(end[j]-v)*u);
      p[1]-=h*height;
      p[vertical?0:2]+=h*(.081+.061*Math.sin(3.8*i));
      return p;
    };
    const mid=point(.5,0),tip=point(.46,1);
    mid[vertical?0:2]+=.01;tip[vertical?0:2]+=.055;
    for(const side of [-1,1]){
      const a=point(.5+side*.35,0),b=point(.5+side*.235,.34);
      face(m,[mid,a,b,tip],normal,side>0?.85:1.13);
    }
  }
}

function lanterns(l,k,{lathe,beam}){
  for(const [x,y,z] of l.lamps){
    const hanging=z===44;
    // A lantern mounted on a bridge starts at the stone coping.
    const plinth=(z===15||z===21||z===69||z===75)?.39:0;
    if(hanging)beam(k.iron,[x,y,z],[x,6.7,z],.022);
    else lathe(k.iron,x,y,z,[[-3.32+plinth,.188],[-3.19+plinth,.188],[-3.16+plinth,.132],[-2.78,.122],[-2.69,.077],
      [-.62,.052],[-.56,.09],[-.48,.06],[-.35,.053],[-.25,.163],[-.19,.156]],8);
    lathe(k.brass,x,y,z,[[-.25,.155],[-.19,.16]],6);
    if(!hanging){
      lathe(k.brass,x,y,z,[[-2.71,.128],[-2.65,.116],[-2.61,.077]],8);
      lathe(k.brass,x,y,z,[[-.72,.064],[-.65,.077],[-.59,.074]],8);
    }
    lathe(k.lantern,x,y,z,[[-.19,.156],[.18,.211]],6);
    lathe(k.iron,x,y,z,[[.16,.265],[.21,.269],[.33,.083],[.357,.079],[.372,.047],[.47,.009]],6);
    for(let i=0;i<6;i++){
      const pt=(h,r)=>[x+r*Math.cos(i*Math.PI/3),y+h,z+r*Math.sin(i*Math.PI/3)];
      beam(k.iron,pt(-.2,.158),pt(.2,.22),.013);
    }
  }
}

export function buildCrossings(layout,kit,mesh){
  arch(kit,mesh);
  supports(kit,mesh);
  market(layout,kit,mesh);
  lanterns(layout,kit,mesh);
  for(const z of [15,21])for(const x of [31,40])
    garland(kit,mesh,t=>[x+9*t,10.87-.57*Math.sin(t*Math.PI),z],16,.424);
}
