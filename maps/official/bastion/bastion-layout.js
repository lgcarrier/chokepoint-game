
// The survey uses metres. A floor owns its grade, collision and acoustic
// surface. Separate faces at the same XZ keep the cistern below the bridge.
function bastionRim() {
  const rim=[];
  for(const [x,start] of [[34,Math.PI/2],[66,-Math.PI/2]])
    for(let i=0;i<=32;i++){
      const angle=start+i*Math.PI/32;
      rim.push([x+21*Math.cos(angle),48+21*Math.sin(angle)]);
    }
  return rim;
}
function createBastionLayout() {
  const floors=[],walls=[],portals=[],props=[],boxes=[],faces=[],clips=[],roofs=[],rainFaces=[],shelters=[],rails=[],grilles=[];
  const N='spawn_spec_ops_parapet',S='spawn_mercs_zodiac_dock',A='site_a_watchtower_deck',B='site_b_treasury_vault';
  const W='west_battery_stairs',K='north_parapet_west',M='mid_courtyard_catwalk',R='mid_sunken_cistern';
  const C='north_parapet_east',E='east_cell_galleries',gallery='gallery_stone_reverb',vault='treasury_stone_reverb';
  const p=([x,y,z])=>({x,y,z}),volume=(a,b)=>({min:p(a),max:p(b)});
  const face=(points,normal,surface='stone',walkable=false)=>faces.push({points,normal,surface,walkable});
  const box=(id,min,max,surface='stone')=>boxes.push({id,min,max,surface});
  const grade=(f,x,z)=>f.plane?f.plane[2]+(x-f.plane[0])*f.plane[3]+(z-f.plane[1])*f.plane[4]:f.ya+(f.yb-f.ya)*(f.axis==='x'?(x-f.x0)/(f.x1-f.x0):(z-f.z0)/(f.z1-f.z0));
  const contains=(f,x,z)=>f.outline.every(([u,v],i)=>{
    const [U,V]=f.outline[(i+1)%f.outline.length];
    return (U-u)*(z-v)-(V-v)*(x-u)<.0001;
  });
  const at=(x,z,y=100)=>floors.reduce((hit,f)=>contains(f,x,z)&&grade(f,x,z)<=y+.01&&(!hit||grade(f,x,z)>grade(hit,x,z))?f:hit,null);
  const xyz=(x,z,y)=>{const f=at(x,z,y);if(!f)throw Error('Outside Bastion '+[x,z,y]);return [x,grade(f,x,z),z];};
  const down=(a,d)=>[a[0],a[1]-d,a[2]];
  function floor(zone,id,x0,z0,x1,z1,ya,surface='stone',yb=ya,axis='z',outline,thickness=0,plane){
    outline??=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
    // The ends of a rounded quadrant collapse to a triangle.
    outline=outline.filter(([x,z],i)=>!outline.slice(0,i).some(([a,b])=>a===x&&b===z));
    const f={zone,id,x0,z0,x1,z1,ya,yb,surface,axis,outline,thickness,plane};
    floors.push(f);
    const top=outline.map(([x,z])=>[x,grade(f,x,z),z]);
    face(top,[0,1,0],surface,true);
    if(thickness){
      const base=top.map(v=>down(v,thickness));
      face(base,[0,-1,0],surface);
      rainFaces.push(top);
      for(let i=0;i<top.length;i++){
        const j=(i+1)%top.length,a=top[i],b=top[j];
        face([a,b,base[j],base[i]],[a[2]-b[2],0,b[0]-a[0]],surface);
      }
    }
    return f;
  }
  // A prism follows sloped and curved edges. A player clip above the coping
  // keeps actors on the map without extending the stone sight blocker.
  function wall(id,a,b,height,depth=.52,kind='wall',guard=false) {
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
    walls.push({id,a,b,height,depth,kind});
    const ring=[[a,1],[b,1],[b,-1],[a,-1]].map(([v,s])=>[v[0]+s*nx*depth/2,v[1],v[2]+s*nz*depth/2]);
    const top=ring.map(v=>down(v,-height));
    const n=[[nx,0,nz],[dx/len,0,dz/len],[-nx,0,-nz],[-dx/len,0,-dz/len]];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face([ring[i],ring[j],top[j],top[i]],n[i]);
    }
    if(depth>.62)face([a,b,down(b,-height),down(a,-height)],[nx,0,nz]);
    face(top,[0,1,0]);
    if(kind==='battlement'){
      const count=Math.max(1,Math.round(len/3.75));
      const pt=(t,h)=>[a[0]+dx*t,a[1]+height+h,a[2]+dz*t];
      for(let i=0;i<count;i++){
        const l=len<3?0:(i+.12)/count,r=len<3?1:(i+.88)/count;
        face([pt(l,0),pt(r,0),pt(r,1.18),pt(l,1.18)],[nx,0,nz]);
      }
    }
    if(guard)clip(a,b);
  }
  function clip(a,b){
    const n=a[1]===b[1]&&(a[0]===b[0]||a[2]===b[2])?1:Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.45);
    for(let i=0;i<n;i++){
      const u=a.map((v,k)=>v+(b[k]-v)*i/n),v=a.map((x,k)=>x+(b[k]-x)*(i+1)/n);
      clips.push({min:[Math.min(u[0],v[0])-.04,Math.min(u[1],v[1])-.05,Math.min(u[2],v[2])-.04],
        max:[Math.max(u[0],v[0])+.04,Math.max(u[1],v[1])+4,Math.max(u[2],v[2])+.04]});
    }
  }
  function rail(a,b){
    rails.push({a,b});clip(a,b);
    const normal=[b[2]-a[2],0,a[0]-b[0]];
    for(const y of [.48,1.06])face([down(a,-y),down(b,-y),down(b,-y-.065),down(a,-y-.065)],normal,'metal');
  }
  function roof(id,x0,z0,x1,z1,eave,top,axis='z'){
    roofs.push({id,x0,z0,x1,z1,eave,top,axis});
    const min=[x0,eave,z0],max=[x1,top,z1];
    box(id,min,max);
    shelters.push({id,min:[x0,-4,z0],max:[x1,eave,z1]});
    rainFaces.push([[x0,top,z0],[x1,top,z0],[x1,top,z1],[x0,top,z1]]);
  }
  function arch(id,a,b,height,depth=.67,ring=.31,rise=Math.min(1.35,height-2.22)){
    const dx=b[0]-a[0],dz=b[2]-a[2],w=Math.hypot(dx,dz),r=w/2;
    const at=(u,v,t)=>[a[0]+(dx*u+dz*t)/w,a[1]+v,a[2]+(dz*u-dx*t)/w];
    const curve=(i,d)=>at(r-r*Math.cos(Math.PI*i/12),height-rise+rise*Math.sin(Math.PI*i/12),d);
    portals.push({id,a,b,height,depth,ring,rise});
    for(const u of [-ring,w])wall(id+'-'+u,at(u,0,0),at(u+ring,0,0),height+ring,depth,'jamb');
    for(let i=0;i<12;i++){
      const lo=-depth/2,hi=-lo;
      face([curve(i,lo),curve(i,hi),curve(i+1,hi),curve(i+1,lo)],[0,-1,0]);
      for(const s of [-1,1]){
        const u=curve(i,s*hi),v=curve(i+1,s*hi),top=a[1]+height+ring;
        face([u,v,[v[0],top,v[2]],[u[0],top,u[2]]],[s*dz,0,-s*dx]);
      }
    }
    rainFaces.push([at(0,height+ring,-depth/2),at(w,height+ring,-depth/2),at(w,height+ring,depth/2),at(0,height+ring,depth/2)]);
  }
  function gate(id,axis,x,y,z,width,height,lo,hi,depth=.78){
    const center=axis==='z'?x:z,t=width/2;
    const q=u=>axis==='z'?[u,y,z]:[x,y,u];
    if(center-t-lo>.31)wall(id+'-left',q(lo),q(center-t-.31),height+.31,depth);
    if(hi-center-t>.31)wall(id+'-right',q(center+t+.31),q(hi),height+.31,depth);
    arch(id,q(center-t),q(center+t),height,depth);
  }
  const rim=bastionRim();
  // Two semicircular ends, 32 m of straight wall and four storeys. Keep
  // the original ten callouts. Widths here are in player metres throughout.
  const span=1.3, upper='fourth_gallery';
  const wings=[0,1].map(side=>{
    const x=u=>side?100-u:u;
    const points=pts=>side?pts.map(([u,z])=>[x(u),z]).reverse():pts;
    return {side,x,points,zone:side?B:A,id:side?'east':'west',y:side?11.35:11.85};
  });
  function slab(zone,id,pts,y,surface){
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
    floor(zone,id,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),y,surface,y,'z',pts);
  }
  const court=[],arcades=[];
  function bay(a,b,A,B,kind='cell'){
    const i=arcades.length;
    arcades.push({a,b,A,B,kind});
    const l=Math.hypot(a[0]-b[0],a[1]-b[1]),inset=.31/l;
    const q=t=>[a[0]+(b[0]-a[0])*t,-2,a[1]+(b[1]-a[1])*t];
    if(kind!=='stair'){
      if(kind!=='cross'&&!(kind==='low'&&(a[0]===45||b[0]===55)))wall('cell-'+i,[A[0],-2,A[1]],[B[0],-2,B[1]],
        kind==='north'?4.58:kind==='low'?3.32:10,.34,'cell');
      arch('arcade-'+i,q(inset),q(1-inset),3,.65,.31,1.02);
      const soffit=[a,b,B,A].map(([x,z])=>[x,1.08,z]);
      face(soffit,[0,-1,0]);rainFaces.push(soffit);
    }
  }
  // Shared chords for dressed stone, collision, deck outlines and the lower
  // walk. The middle opening in the eastern half-circle leads to the cells.
  for(const {side,x,points,zone,id,y} of wings){
    const arc=(i,r)=>[x(37-r*Math.sin(i*Math.PI/7)),48-r*Math.cos(i*Math.PI/7)];
    const inside=Array.from({length:8},(_,i)=>arc(i,8));
    const back=Array.from({length:8},(_,i)=>arc(i,10.5));
    court.push({inside,back});
    for(let i=0;i<7;i++){
      bay(inside[i],inside[i+1],back[i],back[i+1],side&&i===5?'cross':'cell');
      slab(R,id+'-undercroft-'+i,points([[x(back[i][0]),back[i][1]],
        [x(back[i+1][0]),back[i+1][1]],[37,back[i+1][1]],[37,back[i][1]]]),-2,gallery);
    }
    const arcEdge=rim.slice(16,33),outer=z=>{
      const j=arcEdge.findIndex(p=>p[1]<=z);
      if(!j)return 13;
      const [u,v]=arcEdge[j-1],[U,V]=arcEdge[j];
      return u+(U-u)*(z-v)/(V-v);
    };
    const mat=side?vault:'stone';
    // The neck rises half a metre onto A. Each crown wraps an open stair
    // cut. Both sides of each cut have their own coping and player guard.
    const lip=[[34,40],[32,40.8],...court[0].inside.slice(2,7),[34,56]];
    const edge=z=>{
      const j=lip.findIndex(p=>p[1]>=z);
      if(j<=0)return 34;
      const [u,v]=lip[j-1],[U,V]=lip[j];
      return u+(U-u)*(z-v)/(V-v);
    };
    const cuts=[...new Set([27,36,40,42,48,56,...arcEdge.map(p=>p[1]),...arcEdge.map(p=>96-p[1]).filter(z=>z<56),...lip.map(p=>p[1])])].sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){
      const z=cuts[j-1],Z=cuts[j],l=outer(Math.min(z,96-z)),L=outer(Math.min(Z,96-Z));
      const strip=(name,a,b,c,d)=>slab(zone,id+name+j,points([[a,z],[b,Z],[c,Z],[d,z]]),y,mat);
      if(z<36)strip('deck',l,L,edge(Z),edge(z));
      else{
        strip('outside',l,L,19,19);
        strip('inside',23.6,23.6,edge(Z),edge(z));
      }
    }
    for(let i=1;i<lip.length;i++){
      const pt=([u,z])=>[x(u),y,z];
      rail(pt(lip[i-1]),pt(lip[i]));
    }
    for(const [u,v] of [[outer(40),19],[23.6,34]])wall(id+'-end-'+u,[x(u),y,56],[x(v),y,56],1.14,.56,'coping',true);
    gate(id+'-head','z',x(21.3),y,36,3.35,3.4,side?76.4:19,side?81:23.6);
    gate(id+'-parapet','x',x(34),y,33,3.65,3.4,27,40);
    gate(id+'-watch','x',x(42),11.35,31.6,3.45,3.2,27,37);
    const neck=side?C:K;
    floor(neck,id+'-step',side?64:34,27,side?66:36,37,side?11.35:y,'stone',11.35,'x');
    floor(neck,id+'-walk',side?58:36,27,side?64:42,37,11.35);
    floor(neck,id+'-lip',side?64.5:34,37,side?66:35.5,40,y);
    const left=side?55:35.5,right=side?64.5:45;
    floor(M,id+'-flight',left,37,right,40,side?4.65:y,'stone',side?y:4.65,'x',null,.32);
    for(const z of [37,40])rail([x(35.5),y,z],[x(45),4.65,z]);
    rail([x(34),y,40],[x(35.5),y,40]);
    rail([x(35.5),11.35,37],[x(48.45),11.35,37]);
    floor(M,id+'-balcony',side?51.55:45,37,side?55:48.45,40,4.65,'metal',4.65,'z',null,.32);
    rail([x(45),4.65,40],[x(45),4.65,42.6]);
    rail([x(45),4.65,42.6],[x(48.7),4.65,42.6]);
    floor(N,id+'-spawn',side?51.55:42,27,side?58:48.45,37,11.35);
    rail([x(48.45),11.35,30.65],[x(48.45),4.65,40]);

  }
  floor(N,'spawn-link',48.45,27,51.55,30.65,11.35);
  floor(M,'central-flight',48.45,30.65,51.55,40,11.35,'stone',4.65,'z',null,.32);
  floor(M,'turning-deck',45,40,55,42.6,4.65,'metal',4.65,'z',null,.32);
  floor(M,'bridge',50-span,42.6,50+span,51.3,4.65,'metal',4.65,'z',null,.35);
  floor(R,'well-flight',50-span,51.3,50+span,61,4.65,'stone',-2);
  for(const x of [50-span,50+span]){
    rail([x,4.65,42.6],[x,4.65,51.3]);rail([x,4.65,51.3],[x,-2,61]);
    face([[x,4.65,51.3],[x,-2,61],[x,-2,51.3]],[x-50,0,0]);
  }
  face([[48.7,-2,51.3],[51.3,-2,51.3],[51.3,4.65,51.3],[48.7,4.65,51.3]],[0,0,-1]);
  const divisions=[37,41,45,48.25,51.75,55,59,63];
  for(const z of [40,56]){
    const back=z===40?37.5:58.5;
    for(let i=1;i<divisions.length;i++){
      const a=divisions[i-1],b=divisions[i];
      bay([a,z],[b,z],[a,back],[b,back],z===40?'north':i===4?'stair':'low');
    }
  }
  // The low south gallery bridges the stair opening one storey below
  // the parapet. Its solid sill screens the approaches across the court.
  arch('south-landing',[48.25,1.22,56],[51.75,1.22,56],3.37,.58,.31,1);
  wall('south-balcony',[37,4.32,58.73],[63,4.32,58.73],3.68,.44,'cell');
  // The arch at the head of each stair follows the other facade bays.
  // No pillar is placed in the middle of a landing or across a stair.
  for(const z of [40,56]){
    for(let i=1;i<divisions.length;i++){
      const a=divisions[i-1],b=divisions[i];
      if(z===40&&i!==4&&i!==3&&i!==5)continue;
      arch('crosshead-'+z+'-'+i,[a+.27,4.65,z],[b-.27,4.65,z],3.06,.51,.27,1.04);
    }
  }
  for(let i=1;i<divisions.length;i++){
    const a=divisions[i-1],b=divisions[i];
    arch('north-crown-'+i,[a+.3,8,40.38],[b-.3,8,40.38],3.02,.58,.3,1.02);
  }

  // The fourth storey is a continuous covered walk around both ends and
  // across the south side. The outer stairs enter between the first two bays.
  for(const [i,{a,b,A,B,kind}] of arcades.entries()){
    if(kind==='north'||i===0||i===7)continue;
    const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const q=t=>[a[0]+t*(b[0]-a[0]),8,a[1]+t*(b[1]-a[1])];
    const walk=[a,b,B,A];
    if((b[0]-a[0])*(B[1]-b[1])>(b[1]-a[1])*(B[0]-b[0]))walk.reverse();
    slab(upper,'gallery-'+i,walk,8,gallery);
    rail(q(.23/length),q(1-.23/length));
    if(i!==2&&i!==9)wall('upper-cell-'+i,[A[0],8,A[1]],[B[0],8,B[1]],3.35,.33,'cell');
    arch('fourth-'+i,q(.31/length),q(1-.31/length),3.01,.61,.31,1.15);
    const ceiling=walk.map(([x,z])=>[x,11.1,z]);
    face(ceiling,[0,-1,0]);rainFaces.push(ceiling);
  }
  for(const i of [0,7]){const {b,B}=arcades[i];wall('upper-stop-'+i,[b[0],8,b[1]],[B[0],8,B[1]],3.35);}
  // A single inset cistern leaves dry, traversable paving either side.
  floor(R,'north-apron',37,37.5,63,43,-2,gallery);
  floor(R,'west-apron',37,43,41,53,-2,'stone');
  floor(R,'well',41,43,44.4,53,-2,'water');
  floor(R,'east-apron',44.4,43,63,51.3,-2,'stone');
  floor(R,'apron-corner',44.4,51.3,48.7,53,-2,'stone');
  floor(R,'south-apron-west',37,53,48.7,58.5,-2,gallery);
  floor(R,'south-apron-east',51.3,51.3,63,58.5,-2,gallery);
  for(const [l,r] of [[46.3,48.7],[51.3,53.7]]){
    floor(R,'stair-return-'+l,l,58.5,r,61,-2,gallery);
    const x=l<50?l:r;
    wall('return-'+l,[x,-2,58.5],[x,-2,61],4);
  }
  floor(R,'mouth',46.3,61,53.7,63,-2,'water');
  floor(R,'watergate',48.3,63,51.7,66.5,-2,gallery,0);
  gate('well-gate','z',50,-2,63,3.4,3.7,46.3,53.7,.55);
  wall('tide-gate-header',[46.3,1.98,63],[53.7,1.98,63],3.45,.61,'sea');
  for(const x of [46.3,53.7])wall('return-end-'+x,[x,-2,61],[x,-2,63],4);
  for(const x of [48.3,51.7])wall('gate-pier-'+x,[x,-2,63],[x,0,66.5],4);
  // The three arched entries at the landing feed independent approaches.
  floor(S,'landing',38,69,62,75.5,0,'concrete');
  floor(S,'apron',38,66.5,62,69,0,'concrete');
  for(const [l,h] of [[38,48.3],[51.7,62]])wall('landing-'+l,[l,0,66.5],[h,0,66.5],4.25,.5,'sea');
  gate('dock-gate','z',50,0,69,3.75,3.4,44,56);
  for(const x of [40.5,59.5])gate('dock-wing-'+x,'z',x,0,69,3.2,3.32,x-3.5,x+3.5);
  // Continue the south rampart across all three sea gates. The gatehouse
  // covers the passage behind the arches and stops at the open jetty.
  roof('dock-vault',34,58.7,66,68.573,4.12,11.35);
  box('dock-curtain',[34,3.63,68.573],[66,11.35,69.427]);
  // The gatehouse roof falls 0.5 m from the west battery to the treasury.
  // It is a sealed cap, outside the playable parapet and navigation grid.
  const dockRoof=[[37,11.85,58.5],[37,11.85,69],[63,11.35,69],[63,11.35,58.5]];
  face(dockRoof,[0,1,0]);
  face([dockRoof[1],dockRoof[2],[37,11.35,69]],[0,0,1]);
  box('dock-west-return',[34,11.35,56],[37,11.85,69.427]);
  const crown=[[34,11.85,69],dockRoof[1],dockRoof[2],[66,11.35,69]];
  for(let j=1;j<crown.length;j++)
    wall('dock-coping-'+j,crown[j-1],crown[j],2.18,.87,'rampart');
  for(const x of [38,62])rail([x,0,69],[x,0,75.5]);
  rail([38,0,75.5],[62,0,75.5]);
  // Arched gallery approaches turn under the curved ends. Each flight
  // has a daylight well at the top with a vaulted ceiling at the foot.
  const bend=[[56,19,23.6],[59.5,20.8,26.5],[62,23,31],[64,26,38],[66.5,31,38],[69,36.5,38]];
  for(const {side,x,points,id,y} of wings){
    const zone=side?E:W;
    const l=side?76.4:19,r=side?81:23.6;
    floor(zone,id+'-top',l,36,r,42,y,gallery,8);
    floor(upper,id+'-landing',l,42,r,45,8,gallery);
    floor(zone,id+'-stair',l,45,r,56,8,gallery,0);
    for(const u of [19,23.6]){
      face([[x(u),8,42],[x(u),y,36],[x(u),y,42]],[1,0,0]);
      face([[x(u),8,45],[x(u),0,56],[x(u),11,56],[x(u),11,45]],[1,0,0]);
      wall(id+'-rise-'+u,[x(u),y,36],[x(u),8,42],1.16,.44,'coping',true);
      if(u===19)wall(id+'-land',[x(u),8,42],[x(u),8,45],3.18,.44,'cell');
    }
    floor(side?B:A,id+'-crown',l,42,r,56,y,side?vault:'stone',y,'z',null,.21);
    wall(id+'-guard',[l,y,42],[r,y,42],1.05,.38,'coping',true);
    wall(id+'-crown-end',[l,y,56],[r,y,56],1.14,.56,'coping',true);
    const [a,c]=court[side].back.slice(2,4);
    slab(upper,id+'-link',points([[23.6,42],[23.6,45],[x(c[0]),c[1]],[x(a[0]),a[1]]]),8,gallery);
    arch(id+'-upper-entry',[x(23.6),8,42.24],[x(23.6),8,44.76],2.77,.44,.24,.53);
    for(const [z,p] of [[42,a],[45,c]])wall(id+'-cheek-'+z,[x(23.6),8,z],[p[0],8,p[1]],3.2);
    roof(id+'-link',side?71.25:23.6,41.5,side?76.4:28.75,45.7,10.98,11.12);
    roof(id+'-land',l,42,r,45,10.98,11.12);
    for(const u of [19,23.6])wall(id+'-stair-'+u,[x(u),8,45],[x(u),0,56],3.6,.44,'stair');
    roof(id+'-vault',side?76.4:19,45,side?81:23.6,56,10.98,11.12);
    for(const z of [49.5,53,56]){
      const foot=8*(56-z)/11;
      arch(id+'-rib-'+z,[side?76.65:19.25,foot,z],[side?80.75:23.35,foot,z],4.66,.46,.24,.88);
    }
    for(let i=1;i<bend.length;i++){
      const [z,l,r]=bend[i-1],[Z,L,H]=bend[i];
      const pts=points([[l,z],[L,Z],[H,Z],[r,z]]);
      slab(zone,id+'-turn-'+i,pts,0,gallery);
      const lid=pts.map(([u,v])=>[u,4.12,v]);
      face(lid,[0,-1,0]);rainFaces.push(lid);
      wall(id+'-outer-'+i,[x(l),0,z],[x(L),0,Z],4.32,.52,'tunnel');
      if(H!==r&&!(side&&i===2))wall(id+'-inner-'+i,[x(r),0,z],[x(H),0,Z],4.32,.52,'tunnel');
    }
    // Join dock to the ring under a short lintel.
    floor(zone,id+'-entry',side?62:38,64,side?65:41,66.5,0,gallery);
    wall(id+'-close',[x(38),0,64],[x(41),0,64],4.2);
    wall(id+'-entry-stop',[x(41),0,64],[x(41),0,66.5],4.2);
    gate(id+'-entrance','x',x(38),0,66.8,3.35,3.5,64,69,.52);
    wall(id+'-sill',[x(34),0,69],[x(37),0,69],4.3,.8,'sea');
  }
  // Three triangles join the oblique east opening to the gallery floor.
  // Both the collision and rendered stone use the same plane equations.
  const [lowerLeft,lowerRight]=[court[1].back[6],court[1].back[5]];
  const passage=[lowerLeft,[69,62],[73.5,59.5],lowerRight];
  const join=[71.25,60.75];
  for(const [j,pair] of [[0,[lowerLeft,[69,62],join]],[1,[lowerLeft,join,lowerRight]],[2,[lowerRight,join,[73.5,59.5]]]]){
    const pts=pair;
    const top=pts.map(([x,z])=>[x,z<59?-2:0,z]);
    const [[a,h,b],[c,k,d],[e,m,g]]=top,D=(c-a)*(g-b)-(e-a)*(d-b);
    const plane=[a,b,h,((k-h)*(g-b)-(m-h)*(d-b))/D,((m-h)*(c-a)-(k-h)*(e-a))/D];
    floor(E,'cross-'+j,67,54,74,62,-2,gallery,0,'cross',pts,0,plane);
  }
  for(const [i,u,v] of [[0,lowerLeft,[69,62]],[1,lowerRight,[73.5,59.5]]])
    wall('cross-'+i,[u[0],-2,u[1]],[v[0],0,v[1]],4.1);
  const ceiling=passage.map(([x,z])=>[x,2.58,z]);
  face(ceiling,[0,-1,0]);rainFaces.push(ceiling);
  // The barred vault occupies only the north half of B.
  roof('treasury-vault',69,34,76,40,15.53,15.93,'x');
  for(const x of [69.45,72.5,75.55])arch('vault-'+x,[x,11.35,34.4],[x,11.35,39.6],3.8,.78,.36,1.13);
  wall('treasury-north',[69,11.35,34],[76,11.35,34],4.17,.62);
  wall('treasury-rear',[76,11.35,34],[76,11.35,40],4.17,.62);
  function grille(id,x,y,z,width,h){
    grilles.push({id,x,y,z,width,h});
    for(let j=0,n=Math.round(width/.29);j<=n;j++){
      const X=x+width*(j/n-.5);
      box(id+j,[X-.029,y,z-.04],[X+.029,y+h,z+.04],'metal');
    }
    for(const a of [.21,h/2,h-.14])box(id+'-tie'+a,[x-width/2,y+a,z-.05],[x+width/2,y+a+.072,z+.05],'metal');
  }
  grille('vault-partition',74.15,11.35,39.94,3.1,3.28);
  grille('strongroom',70.97,11.35,34.43,2.82,3.52);
  grille('treasury-screen',75.3,11.35,44,2.25,2.55);
  wall('screen-end',[73.78,11.35,44],[74.19,11.35,44],2.82,.47,'pier');
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i],[X,Z]=rim[(i+1)%rim.length];
    if(z>68.99&&Z>68.99)continue;
    const y=(x+X)/2<34?11.85:11.35;
    wall('battlement-'+i,[x,y,z],[X,y,Z],1.07,.87,'battlement',true);
  }
  function prop(id,kind,x,z,w,h,d,surface='wood',level){
    const position=xyz(x,z,level),y=position[1];
    props.push({id,kind,position,size:[w,h,d]});
    if(kind==='tower'){
      const ring=Array.from({length:28},(_,i)=>[x+w/2*Math.cos(i*Math.PI/14),y,z+d/2*Math.sin(i*Math.PI/14)]);
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        face([a,b,down(b,-h),down(a,-h)],[a[0]-x,0,a[2]-z]);
      }
      face(ring.map(q=>down(q,-h)),[0,1,0]);
      box('tower-core',[x-1.62,y,z-1.62],[x+1.62,y+h,z+1.62]);
    }else box(id,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],surface);
  }
  prop('watchtower','tower',16.3,46.5,3.72,9.5,3.72,'stone');
  for(const [x,z,w,h,d] of [
    [17.3,41.4,1.55,1.38,1.6],[25,39.95,1.85,1.52,1.37],[28.3,35.8,1.64,1.6,1.78],
    [27.2,51.8,1.82,1.15,1.5],[17.25,52,1.52,1.44,1.42],[31.74,29.1,1.77,1.65,1.4],
    [38.3,28.55,1.81,1.62,1.4],[43.57,35.97,1.4,1.18,1.37],[55.7,28.68,1.85,1.42,1.4],
    [61.5,35.7,1.8,1.4,1.75],[68.12,29.21,1.66,1.53,1.52],[72.46,38.9,1.41,1.24,1.4],
    [81.2,40.1,1.58,1.56,1.6],[73.16,51.5,1.95,1.4,1.61],[82.51,52,1.71,1.64,1.5],
    [39.12,72,1.42,1.16,1.25],[55,70.1,1.63,1.23,1.28],[60.6,74,1.63,1.21,1.5],
    [31.2,65.86,1.52,1.16,1.46],[69,65.76,1.7,1.43,1.53],
    [36.8,47.8,1.94,1.42,1.54],[56.75,51.8,1.69,1.38,1.48],[61,43.1,1.53,1.45,1.4],
    [46.84,43.15,1.33,1.32,1.38],[33,51.7,1.4,1.25,1.51]])
    prop('supply-'+x+'-'+z,'crate',x,z,w,h,d);
  for(const [x,z] of [[18.34,41.7],[26.42,40],[27.07,35.8],[28.55,51.82],[16,51.27],[32.9,29],
    [39.72,28.7],[44.8,36.15],[60.07,35.91],[68.85,30.52],[72.57,50.15],[81.9,50.61],
    [40.31,72.16],[56.31,70.14],[32.48,65.78],[36.34,46.53],[62.1,43.93],[57.81,52.79]])
    prop('cask-'+x+'-'+z,'barrel',x,z,.84,1.2,.84);
  for(const x of [38.8,43,57,61.3])prop('mooring-'+x,'bollard',x,74.8,.51,.44,.55,'metal');
  for(const [x,z,fire] of [[25.2,54.76,1],[44.3,28.3,1],[70.48,35.63,1],[52.95,70,1],
    [22.65,60.9,0],[77.16,59.95,0],[46,41,0],[52.91,61.63,0],[66,48,0],[59.35,28.2,0]]){
    prop('beacon-'+x,fire?'fire-barrel':'flare',x,z,fire?.76:.16,fire?1.03:.18,fire?.76:.16,'metal');
  }
  const anchors={[N]:xyz(46,31.2),[S]:xyz(50,72.7),[A]:xyz(26.2,46.7),[B]:xyz(73.55,47.1),
    [K]:xyz(39,32.4),[W]:xyz(21.3,49.2,8),[M]:xyz(50,46.5),[R]:xyz(50,62),[upper]:xyz(50,57.25,8),[E]:xyz(78.7,56,0),[C]:xyz(61,32.4)};
  const zones=[
    [N,'North Rooftop Parapet',42,27,58,37],[S,'Zodiac Dock',38,66.5,62,75.5],
    [A,'Watchtower Battery',13,27,34,56],[B,'Vaulted Treasury',66,27,87,56],
    [W,'West Battery Stairs',19,42,38,69],[K,'Northwest Parapet',34,27,42,40],
    [M,'Courtyard Catwalk',37,32,63,53],[R,'Sunken Cistern',26.5,37.5,73.5,66.5],
    [upper,'Fourth Gallery',19,37.5,81,58.5],
    [C,'Northeast Parapet',58,27,66,40],[E,'Cell Galleries',62,42,81,69]
  ].map(([id,name,x,z,X,Z])=>({id,name,min:[x,z],max:[X,Z],anchor:anchors[id]}));
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(q=>xyz(...q))});}
  link(N,K,[42,31.6]);
  link(K,A,[34,33],[30.6,33.65],[30.3,38.6],[27,43]);
  link(N,M,[50,29.2],[50,36],[50,41.4]);
  link(N,C,[50,29.2],[58,31.6]);
  link(C,B,[66,33],[67.8,33],[67.8,38.7],[72.24,42.2],[72.7,45.5]);
  link(M,C,[50,41.45],[53.55,41.45],[53.55,38.5],[58,38.5],[65,38.5],[64,34]);
  link(M,K,[50,41.45],[46.45,41.45],[46.45,38.5],[42,38.5],[35,38.5],[36.65,34]);
  link(S,W,[40.5,69],[38,67.65],[35,66],[30.3,63.8],[24.65,60],[21.3,55.6,8]);
  link(W,A,[21.3,43.5,8],[21.3,36],[21.3,34.2],[25.2,34.5],[26.24,37.8],[27,43]);
  link(S,R,[50,69],[50,66.5],[50,63]);
  link(R,M,[50,61],[50,51.3],[50,49]);
  link(R,E,[52.45,62,-2],[52.5,57.3,-2],[55,54,-2],[63,52.4,-2],[69.1,55.7,0],[71.25,60.75],[74.45,60.88],[77.36,58.1]);
  link(S,E,[59.5,69],[62,67.65],[65,66],[69.7,63.8],[75.35,60]);
  link(E,B,[78.7,48,8],[78.7,43.5,8],[78.7,36],[78.7,33],[75.75,32.2],[68,32.4],[67.7,38.5],[72.26,42.3],[72.7,45.5]);
  for(const {side,x} of wings){
    const via=[[x(21.3),43.5,8],[x(25),43.5,8]];
    for(let i=1;i<7;i++){
      const angle=(i+.5)*Math.PI/7;
      via.push([x(37-9.15*Math.sin(angle)),48-9.15*Math.cos(angle),8]);
    }
    link(side?E:W,upper,...via,[x(37),57.25,8],[x(44),57.25,8]);
  }
  const spawns={OPS:[[44.1,31.3],[45.4,29.6],[47,30.9],[45.6,33.3],[47,35.6]].map(q=>xyz(...q)),
    MRC:[[44.1,73.1],[47,72.6],[50,73.3],[53,73.6],[56.9,72.8]].map(q=>xyz(...q))};
  const sites={A:volume([23.8,11.73,41.9],[29.45,14.1,53]),B:volume([70.75,11.23,39.5],[76.3,13.6,52])};
  const siteGoals={A:anchors[A],B:anchors[B]};
  const buyZones={OPS:[volume([42,11.25,27],[58,13.95,37])],MRC:[volume([38,-.1,69],[62,2.5,75.5])]};
  const chokes={west:anchors[W],exit:xyz(78.7,42.5,8),mid:anchors[M]};
  const posts=[[25.5,49.3],[27.45,42.55],[50,45],[74.12,47.2],[71.8,41.95]].map(q=>xyz(...q));
  const hostages=[xyz(44.2,70.8),xyz(57.4,71),xyz(41.9,70.5),xyz(59.7,70.8)],rescueGoal=xyz(46,31.2);
  const rescueZones=[volume([42.5,11.25,28.5],[48.4,13.85,36.5])];
  return {floors,walls,faces,boxes,clips,portals,roofs,props,shelters,rainFaces,grade,at,zones,anchors,connections,
    spawns,sites,siteGoals,buyZones,chokes,posts,hostages,rescueGoal,rescueZones,rim,rails,bend,arcades,grilles,court,passage,dockRoof,
    ramps:floors.filter(f=>f.ya!==f.yb)};
}
function addBastionCollision(physics,layout) {
  const batches=new Map();
  function polygon(points,normal,surface,walkable) {
    const key=(walkable||normal[1]<=0?"floor/":"shell/")+surface;
    if(!batches.has(key))batches.set(key,[]);
    const vertices=batches.get(key);
    for(let i=1;i+1<points.length;i++){
      const a=points[0],b=points[i],c=points[i+1];
      const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
      const ny=uz*vx-ux*vz,dot=(uy*vz-uz*vy)*normal[0]+ny*normal[1]+(ux*vy-uy*vx)*normal[2];
      const p=dot>=0?b:c,q=dot>=0?c:b;
      vertices.push(...a,...p,...q);
    }
  }
  for(const {points,normal,surface,walkable} of layout.faces)polygon(points,normal,surface,walkable);
  for(const {id,min,max,surface} of layout.boxes){
    physics.addBox(min,max,{surface,tag:id});
    // Reject isolated nodes on props and roof caps while keeping the sides
    // in path searches. The thin overhead face follows Cloister's convention.
    const [x,,z]=min,[X,Y,Z]=max,y=Y+.035;
    polygon([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,-1,0],surface,false);
  }
  for(const {min,max} of layout.clips){
    physics.addBox(min,max,{playerOnly:true,noNav:true,tag:'bastion-guard',surface:'stone'});
  }
  for(const [key,vertices] of batches)
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),key.split('/')[1],{noNav:key.startsWith('shell/')});
  physics.build();
  const p=([x,y,z])=>({x,y,z});
  return {crates:layout.boxes.filter(b=>b.surface==='wood'&&layout.props.some(v=>v.id===b.id&&['crate','barrel'].includes(v.kind)))
    .map(b=>({min:p(b.min),max:p(b.max)}))};
}

export { addBastionCollision, bastionRim, createBastionLayout };
