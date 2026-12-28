// On the public decks, the painted waist follows the solid spandrel under
// the glazing. The orange buoys face the gangway, against the fixed guards.
const sides=[-1,1],tau=Math.PI*2;
function lifeRing({draw,k,panel},x,y,z,nx,nz){
  const at=(u,v,d)=>[x+u*nz+nx*d,y+v,z-u*nx+nz*d];
  const rim=(a,r,d)=>at(r*Math.cos(a),r*Math.sin(a),d);
  const run=(m,a,b,s)=>draw.beam(m,at(...a),at(...b),s);
  // A faceted annulus with four white retroreflective bands. Each loop of
  // grab line sags between two captive points on the outer circumference.
  const profile=[[.225,.042],[.222,.116],[.249,.157],[.334,.157],[.364,.116],[.364,.042],[.322,.016],[.254,.016]];
  for(let i=0;i<32;i++){
    const a=tau*i/32,b=tau*(i+1)/32;
    for(let j=0;j<profile.length;j++){
      const [r,d]=profile[j],[R,D]=profile[(j+1)%profile.length];
      const radial=d-D,axial=R-r,du=Math.cos(a)*radial;
      draw.polygon(i%8===3||i%8===4?k.cream:k.orange,
        [rim(a,r,d),rim(b,r,d),rim(b,R,D),rim(a,R,D)],
        [du*nz+nx*axial,Math.sin(a)*radial,-du*nx+nz*axial]);
    }
    const grab=t=>rim(tau*t/32,.36+.063*Math.abs(Math.cos(t*tau/16)),.087);
    draw.beam(k.cream,grab(i),grab(i+1),.015);
  }
  for(const s of sides){
    run(k.metal,[s*.25,-.28,-.04],[s*.25,-.28,.15],.059);
    run(k.dark,[s*.25,-.28,.15],[s*.25,-.19,.15],.045);
    run(k.steel,[s*.25,-.36,0],[s*.25,.36,0],.05);
  }
  run(k.metal,[-.26,.322,0],[.26,.322,0],.046);
  panel('rescue',...at(0,-.123,.133),.246,.246,nx,nz);
  run(k.metal,[0,.113,0],[0,.32,0],.031);
  run(k.dark,[-.135,0,0],[.135,0,0],.259);
}

function facade(ctx){
  const {k,cub,draw,lids,panel,lampSites}=ctx;
  // Alternating white and navy fascia, a gold pinstripe and a continuous
  // rub rail. The joints stop at all three saloon openings.
  function belt(x,z,X,Z,y,group=draw){
    const along=x!==X;
    for(const [m,h,H,d] of [[k.teal,.358,.571,.03],[k.brass,.599,.641,.036],[k.navy,.68,.76,.042],
        [k.metal,.763,.796,.065]]){
      group.box(m,[x-(along?0:d),y+h,z-(along?d:0)],[X+(along?0:d),y+H,Z+(along?d:0)]);
    }
  }
  const P=3.8;
  for(const [a,b] of [[30,38.9],[42.5,54]])belt(a,11.875,b,11.875,P);
  belt(29.875,12,29.875,30,P);belt(30,30.125,54,30.125,P,lids);
  belt(54.15,18,64,18,P);belt(54.15,21.5,64,21.5,P);
  belt(74,32,96,32,P);belt(69.75,25.8,69.75,31.97,P);
  belt(27.99,9,27.99,28.97,0);belt(27.86,29,27.86,32.23,0);
  belt(86,16,94,16,7.6);belt(86,32,94,32,7.6);
  // Rubber reveals at both cheeks keep the steel stay separate from the glazing at a rake.
  for(const {id,min:[x,y,z],max:[X,Y,Z],cut} of ctx.layout.boxes){
    if(!id.includes('-frame-'))continue;
    const group=cut?lids:draw;
    for(const a of [x,X]){
      if(id.startsWith('salon-aft'))break;
      group.box(k.rubber,[a-.017,y,z-.008],[a+.017,Y,Z+.008]);
    }
    if(id.startsWith('salon-aft')){
      group.box(k.metal,[x-.043,y,z+.059],[x,Y,Z-.059]);
    }else{
      const f=id.startsWith('port')?z-.023:Z+.023;
      group.box(k.metal,[x+.062,y,f-.025],[X-.062,Y,f+.025]);
    }
  }
  function canopy(x,z,X,Z,y,group){
    const along=x!==X;
    for(const [m,h,d,t] of [[k.navy,0,.143,.098],[k.teal,.15,.135,.102],[k.brass,.285,.028,.11]]){
      group.box(m,[x-(along?0:t),y+h,z-(along?t:0)],[X+(along?0:t),y+h+d,Z+(along?t:0)]);
    }
  }
  canopy(29.8,11.78,54.16,11.78,7.14,lids);
  canopy(29.78,11.81,29.78,30.15,7.14,lids);
  canopy(29.8,30.21,54.16,30.21,7.14,lids);
  canopy(74,32,96,32,6.976,draw);
  canopy(54.17,18,63.96,18,7.05,draw);canopy(54.17,21.5,63.96,21.5,7.05,draw);
  canopy(85.41,15.4,85.41,32.6,11.32,draw);
  for(const z of [15.4,32.6])canopy(85.46,z,94.51,z,11.32,draw);
  panel('line',29.77,6.541,21,3.47,.578,-1,0);
  panel('way',34.82,6.533,11.857,2.28,.57,0,-1);
  panel('line',47.88,6.523,11.857,3.51,.585,0,-1);
  panel('way',59,6.384,21.531,2.56,.64,0,1);
  panel('line',81.79,6.3,32.02,3.63,.604,0,1);
  // A backlit guide case on the solid starboard stair cheek.
  {
    const x=69.75,z=28.95;
    cub(k.navy,x-.041,4.778,z,.089,1.745,3.224);
    cub(k.brass,x-.09,4.83,z,.022,1.633,3.115);
    panel('crossing',x-.105,4.891,z,3.025,1.512,-1,0);
    cub(k.iron,x-.15,6.48,z,.31,.119,3.352);
    cub(k.glow,x-.219,6.451,z,.118,.037,2.85);
    lampSites.push({x:x-.42,y:6.31,z,deck:P,color:0xffdfa1,power:.78});
  }
  for(const [x,y,z,nx,nz] of [[15.58,4.51,16.354,0,-1],[28.97,4.51,7.55,0,1],
    [44.19,4.51,7.55,0,1],[56.38,4.51,9.05,0,1],[65.21,4.51,39.95,0,-1],
    [89.49,4.51,39.95,0,-1],[80.72,8.31,12.05,0,1],[82.09,8.31,36.15,0,-1],
    [74.056,8.31,18.25,1,0],[5.051,.71,19.2,1,0],[12.04,.71,38.95,0,-1]])lifeRing(ctx,x,y,z,nx,nz);
}

// Weatherproof sconce with a half hood and two protective hoops.
function sconce({k,cub,lampSites},x,y,z,nx,nz,deck){
  const part=(m,t,u,v,w,h,d)=>cub(m,x+t*nx+u*nz,y+v,z+t*nz-u*nx,nx?d:w,h,nx?w:d);
  part(k.navy,.047,0,-.228,.358,.447,.098);
  part(k.metal,.119,0,-.19,.297,.373,.066);
  part(k.glow,.18,0,-.138,.206,.274,.086);
  part(k.navy,.136,0,.137,.363,.067,.249);
  for(const s of sides)part(k.steel,.232,0,s*.076,.28,.016,.02);
  lampSites.push({x:x+.48*nx,y:y-.15,z:z+.48*nz,deck,color:0xffcb83,power:.36});
}

function publicLighting(ctx){
  const {k,cub,draw,panel,layout}=ctx;
  for(const {x,y,z,axis,width,h} of layout.doors){
    const dx=axis==='x'?1:0,dz=1-dx;
    for(const s of sides)for(const t of sides){
      const u=(width/2+.09)*s;
      const part=(m,v,w,H,d,r)=>cub(m,x+u*dz+t*dx*r,y+v,z+u*dx+t*dz*r,dx?d:w,H,dx?w:d);
      part(k.dark,1.616,.16,.726,.056,.211);
      part(k.metal,1.646,.115,.661,.031,.248);
      part(k.glow,1.696,.068,.568,.019,.272);
      part(k.metal,h-.39,.198,.061,.076,.198);
    }
  }
  // The garage lane is split by the arch and remains open below 3.10 m.
  const lens=(x,z)=>{
    cub(k.dark,x,3.104,z,.133,.386,.411);
    panel('green',x-.069,3.115,z,.355,.355,-1,0);
  };
  for(const z of [33.5,36.5])lens(27.765,z);
  cub(k.navy,27.795,1.23,30.67,.178,.885,2.957);
  panel('boarding',27.703,1.306,30.67,2.89,.722,-1,0);
  for(const z of [29.25,32.087]){
    cub(k.iron,27.81,.35,z,.156,.74,.244);
    for(let j=0;j<3;j++)cub(k.rubber,27.72,.392+j*.229,z,.078,.105,.27);
    cub(k.metal,27.821,2.23,z,.131,1.267,.106);
  }
  // Keep the signed door surrounds readable at night, including the two
  // return faces flanking the funnel intake and the bridge landing.
  for(const z of [12.75,18.22,25.36,28.18])sconce(ctx,28,2.77,z,-1,0,0);
  for(const x of [31.1,38.16,43.15,52.99])sconce(ctx,x,6.776,11.874,0,-1,3.8);
  for(const z of [17.2,22.65,27.56])sconce(ctx,54.125,6.42,z,1,0,3.8);
  for(const z of [18,21.5])for(const x of [56.98,62])sconce(ctx,x,6.345,z,0,z===18?-1:1,3.8);
  for(const x of [77.72,84.88,92.58])sconce(ctx,x,6.32,32,0,1,3.8);
  // Light the ramp entries without changing the game-wide ambient level.
  for(const [x,z] of [[16.9,15.94],[19.51,36.55],[22.24,13.9]]){
    cub(k.steel,x,3.319,z,1.64,.185,.298);
    cub(k.cool,x,3.288,z,1.51,.035,.223);
    ctx.lampSites.push({x,y:3.19,z,deck:0,color:0xb8e5ff,power:1.03});
  }
  for(const [x,y,z] of [[12.14,3.8,16.4],[23.85,3.8,16.4],[75.44,7.6,12],[75.44,7.6,36.2],
      [77.9,7.6,27.8],[62.1,3.8,40],[48,3.8,7.5]]){
    cub(k.navy,x,y+.364,z,.523,.19,.127);
    cub(k.cool,x,y+.387,z,.428,.072,.147);
    ctx.lampSites.push({x,y:y+.46,z,deck:y,color:0xc4e7ff,power:.6});
  }
  for(const {id,x,z,X,Z,ya,yb} of layout.ramps){
    // Flush reflectors alternate with the toe-rail posts on each flight.
    for(const edge of [z,Z])for(const t of [.07,.32,.57,.82]){
      const u=x+(X-x)*t,v=ya+(yb-ya)*t+.198,at=edge+(edge===z?.027:-.027);
      const lamp=(m,w,h,d)=>draw.beam(m,[u-w,v-w*(yb-ya)/(X-x),at],[u+w,v+w*(yb-ya)/(X-x),at],d,h);
      lamp(k.steel,.165,.107,.064);lamp(id.includes('hatch')?k.cool:k.glow,.119,.051,.083);
    }
  }
}

export function outfitPromenade(ctx){
  facade(ctx);publicLighting(ctx);deckInlays(ctx);
}

// Flush, two-tone brass mariner's rose opposite the wheelhouse. The
// perimeter inlays on the upper deck do not cross a site or a stairwell.
function deckInlays({draw,k}){
  const up=[0,1,0],at=(i,r)=>[81.5+r*Math.cos(tau*i/96),7.609,23.7+r*Math.sin(tau*i/96)];
  const sector=(m,i,j,r,R)=>draw.polygon(m,[at(i,r),at(i,R),at(j,R),at(j,r)],up);
  for(let i=0;i<96;i++){
    sector(k.brass,i,i+1,2.14,2.17);
    sector(k.navy,i+.31,i+1,1.888,2.132);
    sector(k.cream,i,i+1,1.84,1.875);
    const tick=i%6?2.029:1.909;
    sector(k.navy,i,i+.31,1.888,tick);
    sector(i%6?k.cream:k.brass,i,i+.31,tick,2.132);
  }
  for(let i=0;i<16;i++){
    const tip=at(6*i,i%4===0?1.81:i%2?1:1.47);
    for(const side of sides){
      const edge=at(6*i+3*side,.49);
      draw.polygon(side>0?k.navy:i%2?k.brass:k.cream,[at(0,0),tip,edge],up);
    }
  }
  for(const [x,z,X,Z] of [[10.33,15.98,29.49,15.98],[28.42,7.91,53.56,7.91],
    [30.19,11.49,38.93,11.49],[42.53,11.49,53.59,11.49],[60.34,39.56,95.61,39.56],
    [30.42,12.56,38.82,12.56],[42.55,12.56,53.51,12.56],[30.42,29.51,53.51,29.51],
    [30.41,12.61,30.41,29.46],[54.22,26.6,63.56,26.6],[53.77,27.12,53.77,29.47]]){
    const vertical=x===X;
    for(const [d,w,m] of [[0,.103,k.navy],[.102,.026,k.brass]]){
      const p=(a,b,r)=>[a+(vertical?r:0),3.809,b+(vertical?0:r)];
      draw.polygon(m,[p(x,z,d),p(X,Z,d),p(X,Z,d+w),p(x,z,d+w)],up);
    }
  }
}
