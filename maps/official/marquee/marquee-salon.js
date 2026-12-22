
// Signs, ticket stock, concert programs and printed scores share one sheet.
// A local right vector on each elevation keeps the lettering right-reading.
function marqueeEngravings(T) {
  const paper=document.createElement('canvas');
  paper.width=paper.height=1024;
  const c=paper.getContext('2d');
  const box=(color,...rect)=>{c.fillStyle=color;c.fillRect(...rect);};
  const text=(message,x,y,size,w,ink='#ffdf99')=>{
    c.fillStyle=ink;c.font='bold '+size+'px Georgia';
    c.textAlign='center';c.textBaseline='middle';c.fillText(message,x,y,w);
  };
  const titles=['GRAND  FOYER','PARTERRE','SALON  ROYAL','BALCON','LOGES','SORTIE','GRAND  OPÉRA','CORBEILLE'];
  for(const [i,title] of titles.entries()){
    c.save();c.translate(i%2*512,Math.floor(i/2)*128);
    box('#b98549',0,0,512,128);box('#193431',6,6,500,116);
    c.lineWidth=2;c.strokeStyle='#e0b777';c.strokeRect(14,14,484,100);
    for(const x of [28,484])for(const y of [28,100]){
      c.beginPath();c.arc(x,y,4,0,2*Math.PI);c.fillStyle='#f9d895';c.fill();
    }
    text(title,256,69,51,418);c.restore();
  }
  for(let i=0;i<2;i++){
    c.save();c.translate(320*i,512);
    box('#d6b888',0,0,320,512);box('#f5e7c7',8,8,304,496);
    text(i?'ANDANTE':'ORPHÉE',160,34,22,238,'#49392f');
    for(let row=0;row<7;row++){
      const y=73+row*59;
      for(let k=0;k<5;k++)box('#6d6055',20,y+k*6,280,1.15);
      for(let n=0;n<5;n++)box('#574c46',20+n*70,y,1.8,25);
      for(let n=0;n<16;n++){
        const x=27+n*17.4,h=y+3*Math.round(3.5+3.2*Math.sin(row+n*1.25+i));
        box('#2a1f21',x+3,h-16,1.6,16);
        c.beginPath();c.ellipse(x,h,4.9,3.75,-.37,0,Math.PI*2);c.fill();
      }
    }
    c.restore();
  }
  box('#8f3530',640,512,384,512);
  c.strokeStyle='#ddae68';c.lineWidth=5;c.strokeRect(654,526,356,482);
  text('GRAND OPÉRA',832,596,42,320);text('M',832,749,196,206);
  text('PROGRAMME',832,912,35,275);
  const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'marquee-engraved-type',map,roughness:.55,vertexColors:true});
  return function plaque(target,id,points,normal){
    const x=id<8?id%2*512:(id-8)*320,y=id<8?Math.floor(id/2)*128:512;
    const w=id<8?512:id===10?384:320,h=id<8?128:512;
    const uv=[[4,h-4],[w-4,h-4],[w-4,4],[4,4]].map(([u,v])=>[(x+u)/1024,1-(y+v)/1024]);
    target.face(mat,points,normal,id<8?1.48:1,uv);
  };
}

function marqueeSalon(body,roof,kit,print,decor,layout,frame,T) {
  const {gold,brass,marble,walnut,ink,lamp,giltLeaf,giltEdge,houseTimber,houseSilk}=kit;
  const plaque=marqueeEngravings(T);
  // Raised panels run between the transverse plaster arches. Concentric
  // profiles narrow in steps toward the painted field at the roof datum.
  function coffer(x,z,y,w,d,center){
    const ring=(inset,h)=>{
      const a=w/2-inset,b=d/2-inset,r=Math.min(a,b)*.26;
      return [[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]]
        .map(([u,v])=>[x+u,y-h,z+v]);
    };
    let edge=ring(0,.026);
    for(const [m,inset,h] of [[walnut,.05,.104],[gold,.108,.127],[marble,.23,.054],[brass,.277,.079],[ink,.32,.037]]){
      const next=ring(inset,h);
      for(let j=0;j<8;j++){
        const k=(j+1)%8;
        roof.face(m,[edge[j],edge[k],next[k],next[j]],[0,-1,0]);
      }
      edge=next;
    }
    roof.face(center?kit.housePlaster:kit.enamel,edge,[0,-1,0],center?.74:1.34);
    const r=Math.min(w,d)*.22;
    for(let j=0;j<12;j++){
      const a=Math.PI*j/6;
      const p=(dr,t,h)=>[x+r*dr*Math.cos(a+t),y-h,z+r*dr*Math.sin(a+t)];
      for(const s of [-1,1])
        roof.face(s<0?brass:giltEdge,[p(.08,0,.13),p(.48,s*.20,.068),p(1,0,.06),p(.6,0,.14)],[0,-1,0]);
    }
    roof.lathe(brass,x,y-.213,z,[[0,.105],[.04,.19],[.095,.14],[.115,.19],[.18,.21]],10);
    if(!center)roof.lathe(lamp,x,y-.25,z,[[0,.07],[.044,.112]],10);
  }
  const bays=[21.3,34.8,45,55.5,68.5,75.7];
  for(let i=1;i<bays.length;i++){
    const span=bays[i]-bays[i-1],count=Math.round(span/4.68);
    for(let j=0;j<count;j++)for(const col of [-1,0,1]){
      const z=bays[i-1]+span*(j+.5)/count;
      coffer(26.64+col*4.23,z,10,4.08,span/count-.51,!col);
    }
  }
  for(const z of [32,50,68])decor.fixture(26.5,3.45,z,6.5,1.15);
  for(const x of [20.5,32.7])for(const z of [26,40,50,62,72])decor.fixture(x,7.53,z,6.9,.78);
  // Separate privately hung paintings in the patron wing from the glazed
  // stone arches of the public foyer. Only uninterrupted wall spans are used.
  for(const [axis,plane,sign,start,end,bays] of [
    ['x',6.15,1,28,56,6],['z',28.15,1,6.15,20.85,3],
    ['z',55.85,-1,6.15,13,1],['z',55.85,-1,16.6,20.85,1],
    ['x',20.85,-1,33,37.6,1],['x',20.85,-1,41.4,46,1],['x',20.85,-1,50.4,56,1]
  ]){
    const {strip,p,normal}=frame(axis,plane,sign,start,end);
    const band=(m,a,b,y,h,depth,thickness)=>strip(roof,m,a,b,y,h,depth,thickness);
    band(walnut,start,end,5.09,.14,.051,.112);
    band(giltEdge,start,end,5.22,.043,.085,.106);
    band(walnut,start,end,10.28,.23,.091,.19);
    band(gold,start,end,10.23,.065,.114,.23);
    for(let i=0;i<bays;i++){
      const w=(end-start)/bays,mid=start+w*(i+.5),half=w*.41;
      const signU=normal[2]-normal[0],at=(t,h,d)=>p(mid+signU*t,h,d);
      band(houseSilk,mid-half,mid+half,5.28,4.89,.076,.048);
      const frameWidth=Math.min(1.52,half-.29);
      const landscape=axis==='x'&&sign>0;
      const h=landscape?1.09:1.59,r=landscape?frameWidth:1.06;
      const a=mid-r,b=mid+r,low=7.51-h,high=7.51+h;
      for(const [m,t,d] of [[walnut,.19,.124],[gold,.126,.17],[brass,.082,.205],[giltEdge,.036,.227]]){
        band(m,a-t,b+t,low-t,high-low+t*2,d,.054);
      }
      const startU=.04+.48*(i%4)/3;
      print(landscape?2:3+(i+Math.floor(start))%2,[at(-r,low,.26),at(r,low,.26),at(r,high,.26),at(-r,high,.26)],
        normal,1.12,roof,landscape?[startU,.09,startU+.46,.94]:undefined);
      for(const t of [-.38,.38])roof.beam(brass,at(t,high+.31,.128),at(t,high+.47,.53),.029);
      roof.beam(brass,at(-.79,high+.46,.51),at(.79,high+.46,.51),.092,.09,8);
      roof.beam(lamp,at(-.67,high+.397,.48),at(.67,high+.397,.48),.044,.044,6);
      decor.fixture(...at(0,high+.06,.76),3.77,.96);
      if(i>0){
        const u=mid-w/2;
        band(marble,u-.168,u+.168,5.25,4.96,.115,.196);
        for(const t of [-.11,0,.11])band(gold,u+t-.017,u+t+.017,5.29,4.89,.235,.061);
        for(const y of [5.32,9.96])band(brass,u-.238,u+.238,y,.13,.18,.28);
        decor.wallSconce(...p(u,6.62,.24),axis,sign);
      }
    }
  }
  for(const x of [31.25,35.75,40.25,44.75,49.25,53.75])
    for(const z of [9.25,13.75,18.25])coffer(x,z,10.8,4.25,4.25,true);

  // Direction panels fit on the actual header. No ornament hangs inside
  // the horizontal or vertical opening, even on the double-height returns.
  for(const [id,side,title] of [
    ['foyer-north-28.8',1,2],['foyer-north-28.8',-1,0],
    ['house-west-45.8',-1,1],['house-west-45.8',1,0],
    ['foyer-facade-59.5',1,5],['suite-east-13',-1,4],
    ['royal-gallery-46',-1,7],['royal-gallery-37.6',-1,3],
    ['royal-gallery-46',1,2],['house-south-40.1',1,3],['house-south-52.95',1,3]
  ]){
    const {axis,start,end,height,plane}=layout.portals.find(v=>v.id===id);
    const {p,normal,strip}=frame(axis,plane+side*.15,side,start,end);
    const mid=(start+end)/2,dir=normal[2]-normal[0];
    const h=height+(height>13?.48:.63),r=Math.min(height>13?.92:1.38,(end-start)*.36);
    const at=(u,v,d)=>p(mid+dir*u,h+v,d);
    for(const [m,w,y,d] of [[walnut,.31,.11,.118],[gold,.14,.068,.227],[ink,.06,.032,.291]]){
      strip(roof,m,mid-r-w,mid+r+w,h-r*.25-y,r*.5+2*y,d,d===.118?.234:.112);
    }
    plaque(roof,title,[at(-r,-r*.25,.352),at(r,-r*.25,.352),at(r,r*.25,.352),at(-r,r*.25,.352)],normal);
    for(const u of [start-.167,end+.167]){
      strip(roof,walnut,u-.118,u+.118,height-2.77,2.77,.091,.181);
      strip(roof,gold,u-.043,u+.043,height-2.77,2.77,.18,.061);
    }
    for(const m of [gold,walnut]){
      const y=height+(m===gold?.15:.205);
      strip(roof,m,start-.34,end+.34,y,m===gold?.05:.083,.13,.26);
    }
    decor.fixture(...at(0,-.06,.74),4.16,.88);
  }
  // Keep the existing drop between the two flights clear. A carved rail
  // across the landing fascia ends at deck height and marks the opening.
  for(const [a,b] of [[17.2,20.5],[24.5,29.5],[33.5,35.8]]){
    body.box(walnut,a,3.61,29.94,b,3.97,30.025);
    for(const y of [3.62,3.91])body.box(brass,a,y,30.024,b,y+.043,30.093);
    for(let x=a+.12;x<b-.09;x+=.22)body.box(giltLeaf,x-.026,3.68,30.014,x+.026,3.9,30.079);
    body.box(gold,a,3.966,29.77,b,4.005,30.071);
  }
  for(const [x,X] of [[17.22,20.21],[24.8,29.21],[33.8,35.78]])
    body.box(brass,x,4.002,29.58,X,4.006,29.65);
  for(const x of [20.5,24.5,29.5,33.5])for(const z of [30,43]){
    const y=z===43?1.14:5.14;
    body.lathe(brass,x,y-.034,z,[[0,.078],[.12,.126],[.16,.085]],10);
    body.lathe(lamp,x,y+.12,z,[[0,.068],[.073,.158],[.22,.186],[.31,.125],[.34,.025]],12);
    decor.fixture(x,y+.32,z,3.55,.81);
  }
  // Countertop details and illuminated fascia stay on the ticket booth.
  for(const side of [-1,1]){
    const z=56.2+side*1.025;
    for(let i=0;i<13;i++){
      const x=26.7+(i-6)*.221;
      body.beam(brass,[x,2.14,z],[x,2.14,z+side*.111],.051,.05,8);
      body.beam(lamp,[x,2.14,z+side*.116],[x,2.14,z+side*.155],.036,.033,8);
    }
    for(const x of [25.44,27.96]){
      const top=1.155;
      body.box(kit.chalk,x-.174,top,z-.135,x+.174,top+.085,z+.135);
      plaque(body,10,[[x-.17,top+.087,z+.134],[x+.17,top+.087,z+.134],
        [x+.17,top+.087,z-.134],[x-.17,top+.087,z-.134]],[0,1,0]);
    }
  }
  // Individual staves, beams and note heads replace the placeholder lines.
  for(const {position:[x,y,z],size:[,h,d]} of layout.props.filter(p=>p.kind==='musicStand')){
    for(const side of [-1,1]){
      const at=(v,u)=>[x-.112+.19*v,y+h*(.65+.35*v),z+side*u];
      plaque(body,side<0?8:9,[at(.075,.01),at(.075,d*.417),at(.93,d*.417),at(.93,.01)],[-1,1,0]);
    }
  }
}

export { marqueeSalon };
