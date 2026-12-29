// Vines rooted in the stone troughs behind the parapet. The longer canes
// grow at the piers, leaving the crowns and the central sign in the clear.
function trellis(k,{box,beam,face},center){
  const l=center-4.07,r=center+4.07;
  box(k.wood,l,9.055,23.99,r,9.214,24.22,{shade:.69});
  box(k.limestone,l,9.04,22.72,r,9.39,23.26);
  box(k.gravel,l+.08,9.38,22.8,r-.08,9.403,23.19);
  for(let j=0;j<13;j++){
    const x=center+(j-6)*.648;
    box(k.wood,x-.078,9.18,23.23,x+.078,9.39,24.54,{shade:.82+.2*Math.cos(j)});
    box(k.iron,x-.082,9.174,24.35,x+.082,9.394,24.409);
  }
  beam(k.wood,[l,9.41,24.17],[r,9.41,24.17],.035);
  for(let j=0;j<23;j++){
    const x=center+(j-11)*.342,a=x*18.73;
    const length=(.75+1.14*(Math.abs(x-center)/3.76)**3)*(.54+.46*Math.cos(a)**2);
    beam(k.wood,[x,9.37,23.15],[x,9.46,24.21],.022);
    let prev=[x,9.46,24.21];
    for(let i=0;i<7;i++){
      const b=a+i*2.4,t=i/6;
      const lift=(.14+.25*Math.sin(x*3.21)*Math.cos(a*.17))*(1-t);
      const p=[x+.155*Math.sin(b*.37),9.52+lift-length*t*t,24.22+.33*Math.sin(t*2.11)];
      face(k.wood,[prev,p,[p[0]+.026,p[1],p[2]]],[0,0,1],.51);
      for(const s of [-1,1]){
        const angle=b+.78*s,size=.21+.12*Math.sin(a+i*1.5)**2;
        const dx=Math.cos(angle)*size,dy=Math.sin(angle)*size;
        const leaf=(u,v,d)=>[p[0]+u*dx+v*dy,p[1]+u*dy-v*dx,p[2]+d];
        const m=(i+j)%3===0?k.foliage:k.leaf;
        for(const side of [-1,1]){
          face(m,[p,leaf(.18,.39*side,.074),leaf(.62,.35*side,.093),leaf(1,0,.075)],
            [0,.45,1],.73+.35*Math.cos(b+s+side));
        }
      }
      if(i===5&&j%3===0){
        // Short bunches along the outer edge of the vine catch the sun.
        beam(k.wood,p,[p[0],p[1]-.028,p[2]+.085],.013);
        for(let row=0;row<3;row++)for(let q=0;q<3-row;q++){
          const dx=(q-1+row*.5)*.087,dy=.028+.082*row,z=p[2]+.065-.24*Math.abs(dx);
          const point=angle=>[p[0]+dx+.056*Math.cos(angle),p[1]-dy+.059*Math.sin(angle),z];
          const tip=[p[0]+dx,p[1]-dy,z+.048];
          for(let f=0;f<5;f++){
            const angle=f*2*Math.PI/5;
            face(k.wine,[tip,point(angle),point(angle+2*Math.PI/5)],[0,0,1],.5+.19*Math.cos(a+f+q));
          }
        }
      }
      prev=p;
    }
  }
}

// Shallow air intakes. The dark back stays at the masonry plane, well
// above the kickplate. Each inclined slat projects less than the sill.
function vent(k,{beam,face},x,y,z,axis,sign){
  const p=(u,v,d)=>axis===2?[x+u*sign,y+v,z+d*sign]:[x+d*sign,y+v,z-u*sign];
  const normal=axis===2?[0,0,sign]:[sign,0,0];
  const rail=(m,u,v,U,V,r,d)=>beam(m,p(u,v,d),p(U,V,d),r,r);
  face(k.shadow,[p(-.68,-.42,.013),p(.68,-.42,.013),p(.68,.42,.013),p(-.68,.42,.013)],normal,.37);
  rail(k.limestone,-.79,-.48,.79,-.48,.068,.046);
  rail(k.limestone,-.74,.46,.74,.46,.058,.04);
  for(const u of [-.684,.684])rail(k.wood,u,-.42,u,.43,.051,.04);
  for(let i=0;i<7;i++){
    const v=-.408+i*.116;
    face(k.wood,[p(-.646,v,.083),p(.646,v,.083),p(.646,v+.091,.019),p(-.646,v+.091,.019)],normal,.76+.23*Math.cos(i*2));
  }
  for(const u of [-.44,0,.44])rail(k.iron,u,-.435,u,.421,.023,.092);
}

// A copper feed follows the high shoulder on the south side of the cross
// passage. Short returns disappear into the wall at both ends of the run.
function conduit(k,{beam,box,face}){
  const y=.034,z=69.912;
  beam(k.brass,[61.29,y,z],[75.67,y,z],.046,.046,8);
  for(const x of [61.3,75.66])beam(k.brass,[x,y,z],[x,y,70.02],.055,.055,8);
  for(const x of [61.52,63.86,66.19,68.76,71.02,73.16,75.45]){
    box(k.iron,x-.067,y-.161,69.961,x+.067,y+.161,70.004);
    beam(k.iron,[x-.047,y,z],[x+.047,y,z],.069,.069,8);
    for(const v of [y-.109,y+.109])beam(k.brass,[x,v,69.957],[x,v,69.978],.018);
  }
  for(const x of [65.3,72.4]){
    beam(k.iron,[x-.11,y,z],[x+.11,y,z],.094,.094,8);
    beam(k.brass,[x,y,z],[x,y,z-.123],.045,.045,6);
    const p=(i,r,d)=>[x+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8),z-d];
    for(let i=0;i<16;i++){
      face(k.wine,[p(i,.134,.11),p(i,.167,.11),p(i+1,.167,.11),p(i+1,.134,.11)],[0,0,-1]);
      face(k.wine,[p(i,.167,.11),p(i,.167,.08),p(i+1,.167,.08),p(i+1,.167,.11)],[0,0,-1]);
      if(i%4===0)beam(k.wine,p(i,0,.093),p(i,.145,.093),.013);
    }
  }
}

export function dressEstate(k,mesh){
  mesh.box(k.limestone,69.83,8.953,23.79,94.17,9.13,24.128);
  for(const x of [74,90])trellis(k,mesh,x);
  for(const x of [74,82,90]){
    for(const s of [-1,1])vent(k,mesh,x+s*1.58,6.49,14,2,1);
  }
  for(const [x,s] of [[70,1],[94,-1]])vent(k,mesh,x,5.81,19,0,s);
  for(const [x,y,z,s] of [[43,.532,49.7,1],[43,.532,60.4,1],[53,.532,59.8,-1],
    [76,-.078,57.51,1],[76,-.078,75.15,1],[86,-.078,62.63,-1],[86,-.078,68.46,-1],[86,-.078,80.41,-1]]){
    vent(k,mesh,x,y,z,0,s);
  }
  for(const x of [64.52,69.11,73.5])vent(k,mesh,x,-.36,66,2,1);
  conduit(k,mesh);
}
