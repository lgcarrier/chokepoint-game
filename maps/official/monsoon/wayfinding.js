// One 2K chart serves all of the inlaid signs, suite prints, and worn site
// stencils. +Z faces read from the beach, -X faces from the garden path.
export function wayfinding(T,layout,k,{box,face}){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const g=canvas.getContext('2d'),uv={};
  let seed=47113;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const gold='#f6dc93',ivory='#ffefd0';
  function region(id,x,y,w,h,paint){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    paint(w,h);
    g.restore();
    const u=(x+2)/2048,v=1-(y+2)/2048,U=(x+w-2)/2048,V=1-(y+h-2)/2048;
    uv[id]=[[u,V],[U,V],[U,v],[u,v]];
  }
  function letters(text,font,color,x,y,width){
    g.font=font;g.textBaseline='middle';g.textAlign='center';g.fillStyle=color;
    g.fillText(text,x,y,width);
  }
  function leaf(x,y,angle,size,etched=false){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-23,-26,-18,-66,0,-96);
    g.bezierCurveTo(21,-55,16,-27,0,0);g.fill();
    if(etched){
      g.clip();
      g.fillStyle='#0e282750';g.fillRect(-24,-96,24,96);
      g.strokeStyle='#ffd99896';g.lineWidth=.42;
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-96);
      for(let j=2;j<=19;j++){
        const v=-j*4.45;
        for(const s of [-1,1]){
          g.moveTo(0,v);g.quadraticCurveTo(s*13,v-3,s*19,v-16);
        }
      }
      g.stroke();
    }
    g.restore();
  }
  const signs=[
    ['resort','M O N S O O N','I S L A N D    •    R E S O R T'],
    ['bar','L A G U N A','P O O L S I D E     B A R'],
    ['spa','S A M U D R A','T H E    S P A'],
    ['arrival','M O N S O O N','A R R I V A L S'],
    ['service','B   ➜   LAUNDRY','S T A F F    O N L Y     /     L  -  1'],
    ['west','←   A     POOL','C A B A N A     W A L K'],
    ['east','SPA    B   →','L O W E R    L E V E L'],
    ['lagoon','L A G O O N','B R I D G E S     →']
  ];
  signs.forEach(([id,title,label],i)=>region(id,i%2*1024,Math.floor(i/2)*256,1024,256,(w,h)=>{
    const ground=g.createLinearGradient(0,0,0,h);
    ground.addColorStop(0,i===4?'#295b6d':'#225a50');
    ground.addColorStop(.65,i===4?'#173447':'#0b302f');
    ground.addColorStop(1,i===4?'#183e51':'#103c3b');
    g.fillStyle=ground;g.fillRect(0,0,w,h);
    g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(15,15,w-30,h-30);
    g.lineWidth=1;g.strokeRect(22,22,w-44,h-44);
    for(const x of [35,w-35])for(const y of [35,h-35]){
      g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fillStyle=gold;g.fill();
    }
    g.fillStyle=gold;
    for(let j=-2;j<=2;j++)leaf(142,162,j*.55,.93-.095*Math.abs(j));
    for(let j=0;j<3;j++)g.fillRect(82+8*j,173+j*10,120-16*j,3);
    letters(title,i<4?'bold 91px Georgia':'bold 92px Arial',ivory,610,107,716);
    letters(label,'bold 30px Arial',gold,610,185,723);
  }));
  for(const [i,id] of ['A','B'].entries())region(id,i*512,1024,512,512,(w,h)=>{
    letters(id,'900 512px Arial','#c92f1c',256,284,482);
    g.globalCompositeOperation='destination-out';
    for(let j=0;j<5100;j++){
      g.fillStyle='rgba(0,0,0,'+random()*.9+')';
      g.fillRect(random()*w,random()*h,random()*8,random()*3);
    }
  });
  // Pairs of gold-leaf botanical panels in the treatment rooms.
  for(let i=0;i<3;i++)region('botanical'+i,i===0?1024:(i-1)*512,i===0?1024:1536,i?512:1024,i?512:1024,()=>{
    if(i)g.scale(.5,.5);
    if(i===1){g.translate(1024,0);g.scale(-1,1);}
    g.fillStyle=['#153e42','#55695c','#92372e'][i];g.fillRect(0,0,1024,1024);
    const x=612-i*117,y=342-i*18,r=226-i*22;
    g.fillStyle=['#dc8450','#f2d391','#e8ad5a'][i];g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
    g.lineWidth=2;g.strokeStyle=gold;
    for(let j=1;j<5;j++){
      g.beginPath();g.arc(x,y,r+9*j,0,2*Math.PI);g.stroke();
    }
    // Overlapping headlands and a narrow gold path across the sea.
    for(let j=0;j<3;j++){
      g.fillStyle=['#588480','#386560','#153f41'][j];g.beginPath();g.moveTo(0,1024);
      for(let u=0;u<=1024;u+=8){
        const v=u*.013+j*11+i*7;
        g.lineTo(u,503+j*68+52*Math.sin(v)+14*Math.sin(2.91*v)+9*random());
      }
      g.lineTo(1024,1024);g.fill();
    }
    g.fillStyle='#15706e';g.fillRect(0,661,1024,363);
    for(let j=0;j<134;j++){
      g.fillStyle=j%3?'#f4cb7ca6':'#ffe0a0';
      g.fillRect(x-73+112*random(),664+j*2,13+random()*86,1+random()*3);
    }
    for(let j=0;j<14;j++){
      g.fillStyle=['#274e4c','#80a071','#143734','#d6a255'][j%4];
      const s=j%2?1:-1;
      leaf(512+s*(518-16*j),1020,-s*(.03+.088*j+.28*random()),10.3-j*.41,true);
    }
    for(let j=0;j<4;j++){
      const x=212+j*73+i*29,y=165+Math.cos(j*5.3)*45;
      g.strokeStyle=ivory;g.lineWidth=4;
      g.beginPath();g.moveTo(x-29,y-7);g.quadraticCurveTo(x-7,y-6,x,y+9);
      g.quadraticCurveTo(x+8,y-9,x+29,y-17);g.stroke();
    }
    g.strokeStyle=gold;g.lineWidth=7;g.strokeRect(19,19,986,986);
  });
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const ink=new T.MeshStandardMaterial({name:'monsoon-inlay',map:tex,roughness:.59,alphaTest:.45,
    vertexColors:true,emissiveMap:tex,emissive:0x463729});
  function panel(id,x,y,z,w,h,nx=0,nz=1){
    const X=Math.abs(nz*w/2+nx*.032),Z=Math.abs(nx*w/2+nz*.032);
    box(k.brass,x-X,y-h/2-.025,z-Z,x+X,y+h/2+.025,z+Z);
    const corner=(u,v)=>[x+nz*w*u+nx*.036,y+h*v,z-nx*w*u+nz*.036];
    face(ink,[corner(-.5,-.5),corner(.5,-.5),corner(.5,.5),corner(-.5,.5)],[nx,0,nz],1,uv[id]);
  }
  for(const [id,[x,y,z]] of Object.entries(layout.goals)){
    const r=1.93;
    face(ink,[[x-r,y+.01,z+r],[x+r,y+.01,z+r],[x+r,y+.01,z-r],[x-r,y+.01,z-r]],[0,1,0],1,uv[id]);
    for(const s of [-1,1])for(const t of [-1,1]){
      const u=x+s*2.14,v=z+t*2.14;
      box(k.wine,Math.min(u,u-s*.71),y+.004,v-.049,Math.max(u,u-s*.71),y+.013,v+.049);
      box(k.wine,u-.049,y+.004,Math.min(v,v-t*.71),u+.049,y+.013,Math.max(v,v-t*.71));
    }
  }
  panel('resort',49,5.06,9.085,6.8,1.63);
  panel('bar',21,3.882,21.41,3.18,.567);
  panel('spa',79,4.42,32.45,3.67,.9,0,-1);
  panel('spa',63.91,4.26,26,4,1,-1,0);
  for(const x of [40,44])box(k.brass,x-.031,3.22,83.32,x+.031,3.37,83.38);
  panel('arrival',42,2.91,83.35,4.31,.94);
  panel('west',30.4,1.6,82.05,4.46,1.08);
  panel('east',47.4,1.59,82.05,3.65,.9);
  panel('lagoon',45.44,3.23,69.05,4.4,1.07);
  panel('spa',53.931,4.3,19.5,3.08,.83,-1,0);
  panel('service',53,-.51,56.22,4.66,1.14);
  panel('service',69.01,-.59,57.15,1.88,.51,-1,0);
  // At eye height on the staff stair, clear of the landing above.
  for(const [x,n] of [[82.191,1],[85.809,-1]])
    panel('spa',x,2.85,44.2,1.88,.49,n,0);
  panel('botanical0',75.48,4.42,24.25,2.29,2.28);
  panel('botanical1',83.15,4.42,24.25,2.29,2.28);
  panel('botanical2',64.45,4.4,28.2,2.46,2.46,1,0);
  for(const [i,x] of [76.3,80.6,88.1].entries())panel('botanical'+(i+1)%3,x,4.37,16.46,2.46,2.46);
}
