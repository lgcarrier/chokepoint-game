// Non-walkable downstream faces, inspection galleries and dam headworks.
// The playable crest, decks, plant areas and guard volumes come from layout.
const up=[0,1,0], south=[0,0,1];
const above=([x,y,z],h)=>[x,y+h,z];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function headworks(layout,k,{box,beam,face}){
  const {wall,concrete,dark,steel,trim}=k;
  const crest=x=>14-.25*Math.max(0,38-x);
  // The gate motors sit on projecting corbels, outboard of the crest rail.
  for(const [x,cap] of [[31,true],[39,false],[47,false],[55,true],[64.8,true]]){
    const y=crest(x),z=x>60?26.58:27.17;
    const w=cap?.98:.75,h=cap?2.34:1.33;
    const section=(x)=>[[x,y-8.7,z-.65],[x,y-6.3,z+.76],[x,y-.55,z+.76],[x,y,z+.94],[x,y,z-1.33],[x,y-8.7,z-1.33]];
    const a=section(x-w),b=section(x+w);
    for(let i=1;i<a.length;i++)face(wall,[a[i-1],b[i-1],b[i],a[i]],i===4?up:south,i===1?.65:.84);
    face(wall,a,[-1,0,0]);face(wall,b,[1,0,0]);
    box(wall,x-w,y-.14,z-.98,x+w,y+h,z+.78);
    box(concrete,x-w-.09,y+h-.14,z-1.07,x+w+.09,y+h+.05,z+.89);
    box(steel,x-w-.04,y+h+.05,z-1.02,x+w+.04,y+h+.10,z+.84);
    box(dark,x-w*.61,y+.11,z-.99,x+w*.61,y+h-.31,z-.953);
    for(let j=0;j<6;j++)box(steel,x-w*.5,y+.23+j*.084,z-1.018,x+w*.5,y+.26+j*.084,z-.986);
    box(trim,x-w-.04,y-.36,z+.73,x+w+.04,y-.21,z+.82);
    box(dark,x-.24,y-2.18,z+.76,x+.24,y+h-.54,z+.79);
    for(let j=0;j<5;j++)box(steel,x-.22,y-.83+j*.12,z+.79,x+.22,y-.8+j*.12,z+.81);
    for(const q of [-1,1])box(concrete,x+q*(w-.12)-.074,y-5.92,z+.75,x+q*(w-.12)+.074,y+h-.18,z+.85);
  }
  // Cantilevered cornices follow the graded access roads. Expansion joints
  // split the runoff stain below the upper ledge into short drainage bays.
  const cornice=(a,b,sign)=>{
    const [x,,z]=a,[X,,Z]=b,L=Math.hypot(X-x,Z-z);
    const ox=(Z-z)*sign/L,oz=(x-X)*sign/L;
    const p=(t,d,h)=>above(lerp(a,b,t),h).map((v,i)=>v+d*[ox,0,oz][i]);
    const ribbon=(mat,d,e,y,Y,shade=1)=>{
      face(mat,[p(0,d,y),p(1,d,y),p(1,e,Y),p(0,e,Y)],y===Y?[0,d<e?1:-1,0]:[ox,0,oz],shade);
    };
    ribbon(wall,.035,.31,-.05,-.05);ribbon(concrete,.31,.31,-.05,-.27);
    ribbon(trim,.31,.22,-.27,-.39);ribbon(wall,.22,.22,-.39,-.65);
    ribbon(concrete,.22,0,-.65,-.68,.59);
    for(const d of [.17,.27])beam(steel,p(0,d,-.256),p(1,d,-.256),.024);
    for(let j=.85;j<L;j+=3.12){
      const t=j/L;
      beam(dark,p(t,0,-.08),p(t,.43,-.08),.09,.055);
      beam(steel,p(t,.39,-.08),p(t,.39,-.54),.069,.069,8);
    }
  };
  for(const [idx,run] of layout.roads.entries())for(let i=1;i<run.length;i++){
    const [a,b]=run[i-1],[c,d]=run[i];
    if(idx===0){cornice(a,c,-1);cornice(b,d,1);}
    else {cornice(a,c,1);if(b[0]>=38)cornice(b,d,-1);}
  }
  // Splayed western shoulder. Cross-sections continue into submerged rock.
  // This closes the exposed void below A without filling the lower gallery.
  const west=[
    [30.1,12,27.6],[30.6,12,33],[30.63,12,39.8],[30.52,12,42.5],
    [30.18,12,44.3],[29.1,12,44.9],[27,11.98,45.13],[25.4,11.65,45.54],
    [23.8,10.9,46.47],[22.72,9.56,48],[22.38,7.97,49.2],[22.1,6.12,51.55],[22,4,54]
  ];
  function breast(cuts,foot,off){
    const arr=cuts.map(([x,y,z],i)=>{
      const [u,,v]=cuts[Math.min(i+1,cuts.length-1)],[l,,m]=cuts[Math.max(i-1,0)];
      const len=Math.hypot(u-l,v-m),dx=(v-m)/len,dz=(l-u)/len;
      const q=(d,h)=>[x+dx*d,h,z+dz*d];
      return {dx,dz,row:[q(-off,y-.27),q(.26,y-.27),q(.26,y-.65),q(.06,y-.74),q(.35,y-2.74),
        q(foot*.37,y*.44-2.1),q(foot,-12.56),q(foot,-15),q(-off,-15)]};
    });
    for(let i=1;i<arr.length;i++){
      const {dx,dz,row:a}=arr[i-1],b=arr[i].row;
      for(let j=1;j<a.length;j++){
        const hint=j===1?up:j===8?[0,-1,0]:[dx,0,dz];
        const mat=j===2?concrete:j===3?trim:wall;
        face(mat,[a[j-1],b[j-1],b[j],a[j]],hint,j===3?.76:1);
        if(j>=4&&j<=6)beam(concrete,a[j-1],a[j],.081);
      }
    }
    for(const i of [0,arr.length-1]){
      const {row,dx,dz}=arr[i];face(wall,row,[dz*(i?-1:1),0,dx*(i?1:-1)]);
    }
  }
  breast(west,3.85,.63);
  breast([[21.97,4,62],[20.3,1,68],[19.7,-1.5,73],[20.3,-4,78],[22.26,-6,83],[26,-8,88]],6.7,.4);
  // Backfill behind the retaining web. A narrow chamfer replaces the sharp
  // outside corner directly below the 12 m switchyard.
  for(let i=5;i<west.length;i++){
    const a=above(west[i-1],-.29),b=above(west[i],-.29);
    face(wall,[[22,11.68,44],a,b],up,.83);
    face(wall,[[22,11.68,44],[22,a[1],a[2]],a],up,.89);
  }
  // Boat-side service arches support the stairs from the apron. The west
  // side follows the chutes. Keep the falling water outlets open.
  for(let i=0;i<4;i++){
    const z=62+i*7,level=t=>-2-(t-62)*6/28-.54;
    const spring=level(z+7)-2.59;
    for(const x of [46.17,55.83]){
      const edge=x<50?-1:1;
      const arc=(u,d)=>[x+d*edge,spring+1.87*Math.sqrt(Math.max(0,1-u*u)),z+3.5+u*2.86];
      for(let j=0;j<16;j++){
        const a=arc(j/8-1,0),b=arc((j+1)/8-1,0);
        face(wall,[a,b,[x,level(b[2]),b[2]],[x,level(a[2]),a[2]]],[edge,0,0]);
        face(wall,[a,b,arc((j+1)/8-1,-.76),arc(j/8-1,-.76)],[0,-1,0],.44);
        beam(concrete,a,b,.102);
      }
      for(const t of [z,z+7]){
        box(wall,x-.39,-14,t-.64,x+.39,level(t),t+.64);
        box(concrete,x-.46,spring-.18,t-.73,x+.46,spring+.08,t+.73);
        box(trim,x-.52,-13,t-.88,x+.52,-11.42,t+.88);
      }
    }
    for(const x of [46,56])cornice([x,level(z)+.54,z],[x,level(z+7)+.54,z+7],x===46?-1:1);
  }
  // Closed upper rail at the western bank, with shallow service niches
  // and cantilevered brackets on the downstream side of the bridge.
  for(let x=33;x<=59;x+=5.2){
    const a=[x-.82,3.31,56.1],b=[x-.36,2.57,56.1],c=[x+.36,2.57,56.1],d=[x+.82,3.31,56.1];
    face(wall,[a,b,c,d],south);
    for(const q of [a,d])beam(concrete,q,[x,2.62,55.78],.109);
  }
  for(const y of [-2.25,-2.53])beam(steel,[32,y,56.05],[60,y,56.05],.074,.074,8);
  // Flared downstream tailrace wall returns into the lower dock.
  for(const x of [29.8,62.12]){
    const s=x<40?-1:1;
    for(let z=90;z<=106;z+=4){
      beam(wall,[x,-8.2,z],[x+s*1.4,-13,z],.4,.46);
    }
    box(trim,x-.19,-12.44,90,x+.19,-11.38,106);
  }
}
