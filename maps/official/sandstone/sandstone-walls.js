
// Surveyed damage on the exposed curtain walls. Heights describe the surviving
// courses above the local wall grade. Intact gate reveals keep their own height.
const sandstoneCurtains = {
  'belvedere-z--1-18':     ['breach', .61, 1, [3.0,15.7]],
  'belvedere-x--1-8':      ['steps',  .64, 1, [6.8,17.9]],
  'a-long-z--1-52':        ['breach', .37, 1, [2.4,14.8]],
  'a-long-z-1-52':         ['steps',  .69,-1, [2.2,11.3,18.2]],
  'a-long-incline-z--1-38':['steps',  .60, 1, [3.6,11.9]],
  'north-fort-z--1-8':     ['breach', .54, 1, [2.2,10.8]],
  'north-gate-z--1-22':    ['steps',  .53, 1, [2.4,12.9]],
  'north-cross-entry-x--1-54':['breach',.59,1,[2.2,9.7]],
  'b-court-z--1-12':       ['steps',  .42, 1, [2.3,12.8]],
  'south-east-apron-x-1-66':['breach',.48,-1, [4.1,16.3]],
};

// Work in local metres along the wall and out from its centre plane. The
// footing, changing skyline and battered buttresses all contribute collision.
function sandstoneCurtain(w,face) {
  const spec=sandstoneCurtains[w.id];
  if(!spec)return false;
  const [type,center,inside,piers]=spec,along=w.axis==='x';
  const length=(along?w.x1-w.x0:w.z1-w.z0),half=w.depth/2;
  const point=(s,h,t)=>[w.x0+(along?s:t),w.y0+(w.y1-w.y0)*s/length+h,w.z0+(along?t:s)];
  const normal=(s,v,t)=>along?[s,v,t]:[t,v,s];
  const h=w.height,bed=type==='steps'?
    [[-1.0,0],[-.82,.18],[-.78,.54],[-.34,.56],[-.32,1.01],[.44,1.00],[.52,.68],[.82,.57],[.86,.2],[1,0]]:
    [[-1,0],[-.86,.07],[-.76,.56],[-.53,.68],[-.45,1.24],[-.24,1.42],[-.12,1.38],
      [.04,1.86],[.27,1.76],[.39,1.21],[.58,1.07],[.62,.48],[.87,.39],[1,0]];
  const width=Math.min(length*.29,4.9);
  const profile=[[0,h],...bed.map(([u,loss])=>[length*center+width*u,h-loss]),[length,h]];
  // One contact strip on each wall face, independent of the number of broken
  // stones in the upper courses.
  for(const sign of [-1,1]){
    const t=sign*(half+.016);
    face([point(0,0,t),point(length,0,t),point(length,.35,t),point(0,.35,t)],normal(0,0,sign),'darkStone',null);
    const end=sign<0?0:length,s=end+sign*.016;
    face([point(s,0,-half),point(s,0,half),point(s,.35,half),point(s,.35,-half)],normal(sign,0,0),'darkStone',null);
    face([point(end,0,-half),point(end,0,half),point(end,h,half),point(end,h,-half)],normal(sign,0,0),'wall','stone');
  }
  for(let i=1;i<profile.length;i++){
    const [a,p]=profile[i-1],[b,q]=profile[i],scar=p<h-.04||q<h-.04;
    for(const side of [-1,1]){
      const t=side*half;
      face([point(a,0,t),point(b,0,t),point(b,q,t),point(a,p,t)],normal(0,0,side),'wall','stone');
      if(scar){
        // Patchy exposed core follows the fracture, including the shoulder
        // beneath each broken step. The lower edge crosses the masonry joints.
        const lip=(s,v)=>v-.27-.32*(.5+.5*Math.sin(s*3.73));
        face([point(a,lip(a,p),t+side*.011),point(b,lip(b,q),t+side*.011),point(b,q,t+side*.011),
          point(a,p,t+side*.011)],normal(0,0,side),'breachedStone',null,false,.86+.09*(i%3));
      }
    }
    face([point(a,p,-half),point(a,p,half),point(b,q,half),point(b,q,-half)],[0,1,0],'ashlar','stone');
    if(!scar){
      const blocks=Math.ceil((b-a)/1.14);
      for(let j=0;j<blocks;j++){
        const start=a+(b-a)*j/blocks+.015,end=a+(b-a)*(j+1)/blocks-.015;
        const height=h+.095+.025*Math.sin(j*1.26+w.x0);
        const r=half+.055;
        face([point(start,height,-r),point(end,height,-r),point(end,height,r),point(start,height,r)],
          [0,1,0],'ashlar',null,false,.92);
        for(const side of [-1,1])face([point(start,h-.05,side*r),point(end,h-.05,side*r),
          point(end,height,side*r),point(start,height,side*r)],normal(0,0,side),'paleStone',null,false,.91);
      }
    }
  }
  // Each pier batters in two stages. Its broad toe catches the light at
  // ground level and the top corbel sits below the surviving stonework.
  for(const s of piers){
    const next=profile.findIndex(([end])=>end>=s);
    const [a,p]=profile[next-1],[b,q]=profile[next],top=p+(q-p)*(s-a)/(b-a)-.20;
    const rings=[[0,.67,.76],[.35,.63,.71],[.43,.58,.64],[top-.55,.41,.32],
      [top-.44,.47,.39],[top,.39,.30]];
    const row=([y,r,proud])=>[point(s-r,y,inside*(half-.025)),point(s-r,y,inside*(half+proud)),
      point(s+r,y,inside*(half+proud)),point(s+r,y,inside*(half-.025))];
    for(let j=1;j<rings.length;j++){
      const lower=row(rings[j-1]),upper=row(rings[j]);
      const mat=j===1?'buttressBase':j===2||j===4?'paleStone':'ashlar';
      for(let k=0;k<3;k++)face([lower[k],lower[k+1],upper[k+1],upper[k]],
        k===1?normal(0,0,inside):normal(k===0?-1:1,0,0),mat,'stone',false,k===1?.94:.88);
      if(j===rings.length-1)face(upper,[0,1,0],mat,'stone');
    }
  }
  w.curtain={inside,center,piers};
  return true;
}

export { sandstoneCurtain };
