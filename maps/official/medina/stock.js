// The same surveyed footprints feed the prop batches, cover, planting
// supports and rain mask. X and Z are centres, Y is the local support.
export function placeStock({slabs,boxes,props,crates}){
  const item=(kind,x,y,z,w,h,d,dir='S')=>props.push({kind,x,y,z,w,h,d,dir,seed:props.length});
  const box=(kind,x,y,z,w,h,d,surface='wood')=>boxes.push({
    kind,min:[x-w/2,y,z-d/2],max:[x+w/2,y+h,z+d/2],surface});
  // A faceted collision ring follows the circular rim. The slightly
  // recessed centre and the bridges between vats can be reached by jumping.
  function cylinder(x,y,z,r,h,n=16){
    const p=(i,R,H)=>[x+R*Math.cos(i*Math.PI*2/n),y+H,z+R*Math.sin(i*Math.PI*2/n)];
    for(let i=0;i<n;i+=2){
      const ring=v=>[[x,y+v,z],p(i+2,r,v),p(i+1,r,v),p(i,r,v)];
      slabs.push({kind:'stock',id:'ceramic',surface:'stone',top:ring(h),bottom:ring(.04)});
    }
  }
  function crate(x,y,z,w=1.55,h=1.42,d=1.54){
    item('crate',x,y,z,w,h,d);
    const min={x:x-w/2,y,z:z-d/2},max={x:x+w/2,y:y+h,z:z+d/2};
    crates.push({min,max});
    for(const s of [-1,1]){
      box('crate',x+s*(w-.09)/2,y,z,.09,h,d);
      box('crate',x,y,z+s*(d-.09)/2,w,h,.09);
    }
    for(const base of [y,y+h-.09])box('crate',x,base,z,w,.09,d);
  }
  function stack(x,y,z){
    crate(x,y,z);crate(x+1.57,y,z);crate(x+.46,y+1.42,z,1.32,1.23,1.31);
  }
  function stall(x,y,z,dir){
    item('stall',x,y,z,3.6,3.3,2.1,dir);
    const along=dir==='N'||dir==='S',s=dir==='W'||dir==='N'?-1:1;
    const at=(u,v,t,w,h,d)=>box('stall',x+s*(along?u:t),y+v,z+s*(along?t:u),along?w:d,h,along?d:w);
    at(0,0,.54,3.27,1.06,.77);
    at(0,.45,-.79,3.18,1.71,.066);
    for(const u of [-1.68,1.68])for(const t of [-.93,.93])at(u,0,t,.106,t>0?2.71:3.23,.106);
  }
  function rack(x,y,z,dir='S'){
    item('rack',x,y,z,3.2,2.15,1.2,dir);
    const side=dir==='W'||dir==='E';
    box('hides',x,y+.36,z,side?.19:3.1,1.69,side?3.1:.19);
    for(const s of [-1,1])box('rack',x+(side?0:s*1.47),y,z+(side?s*1.47:0),.17,2.15,.17);
  }
  function pots(x,y,z,dir='S'){
    item('pots',x,y,z,1.6,1.25,1.15,dir);
    const side=dir==='W'||dir==='E';
    box('jars',x,y,z,side?.84:1.38,.94,side?1.38:.84,'stone');
  }
  // Riad and south gate reserves.
  item('fountain',47,2.5,14.3,3.4,1.65,3.4);
  cylinder(47,2.5,14.3,1.7,.47,8);
  cylinder(47,2.94,14.3,.39,.8);cylinder(47,3.5,14.3,.64,.27);
  stack(53.6,2.5,17.3);crate(39,2.5,16.75);
  pots(56.3,2.5,9.24);pots(37.1,2.5,11,'E');
  stack(30,0,93.8);crate(34,0,83.3);stack(53.5,0,84.3);
  crate(56,0,93.85);pots(32.6,0,95);pots(44,0,82.84);
  // Drying yard and exposed roof angles.
  stack(14,4.5,34);crate(16.2,4.5,35.58);crate(24.8,4.5,25.35);
  crate(21,6.8,19.16);crate(30,6.8,22.56);
  rack(18,6.8,20.25);rack(25.5,6.8,21.55);rack(29.4,6.8,19.1);
  rack(28.95,4.5,32.45,'W');rack(25.9,4.5,35.7);rack(18.1,4.5,24.48);
  pots(10.84,4.5,25.42,'E');pots(21.04,4.5,24.77);pots(30.85,4.5,39.6,'W');
  pots(11.23,6.8,19.2);
  // Four banks separated by dry walkways. The two cross aisles and
  // the long centre aisle remain usable at standing and escort widths.
  for(const [x,z,rows] of [[67.65,22.37,2],[78.86,22.37,2],[67.65,30.91,3],[78.86,30.91,3]]){
    for(let row=0;row<rows;row++)for(let col=0;col<3;col++){
      const u=x+col*2.82+row%2*1.41,v=z+row*2.445;
      item('vat',u,1.5,v,2.8,.88,2.8);
      cylinder(u,1.5,v,1.38,.88);
    }
  }
  for(const x of [69.23,72.05,79.14,81.96,84.78,87.6]){
    item('vat',x,1.5,40.4,2.8,.88,2.8);
    cylinder(x,1.5,40.4,1.38,.88);
  }
  for(const [x,z,dir,len] of [[70.8,23.62,'S',3.57],[82.15,27.84,'S',6.66],
    [70.6,33.38,'E',6.42],[80.66,38.13,'S',5.21],[72.07,35.82,'E',2.76]]){
    const cross=dir==='E',w=cross?len:1.18,d=cross?1.18:len;
    item('planks',x,2.39,z,w,.085,d,dir);
    box('planks',x,2.39,z,w,.085,d);
  }
  for(const [x,z] of [[66.2,17.4],[72,17.5],[89.6,17.55],[90.4,22],[90.4,34],[90.62,41],[65,34]])
    pots(x,1.5,z,x>88?'W':'S');
  crate(66,1.5,41.54);crate(67.6,1.5,42.12);crate(90.5,4.8,29);
  // Souk stalls leave an unbroken path beneath the cedar crossing.
  stall(43,1.5,37.23,'S');stall(53,1.5,37.23,'S');
  stall(49.6,1.5,58.71,'N');stall(53.7,1.5,52.4,'W');
  crate(45.6,1.5,49.85);crate(46.1,1.5,51.41);
  pots(58.3,1.5,58.92);pots(36.95,1.5,45.82,'E');
  stall(7.18,0,59.35,'E');stall(12.82,0,62.14,'W');stall(7.18,0,68.43,'E');
  stall(20.78,0,70.7,'W');stall(15.23,0,76,'E');
  pots(7,0,64.6,'E');pots(20.93,0,75.2,'W');crate(24.5,0,83.27);
  stack(50.14,-2,57.33);crate(45.41,-2,64.04);pots(52.93,-2,72.1,'W');
  crate(52.01,-2,69.7);pots(39.02,-2,60.96);
  rack(78.49,-3,58.17);rack(85.56,-3,63.1,'W');rack(78.34,-3,74.6);
  crate(78.2,-3,63.56);stack(82,-3,77.88);pots(77.31,-3,80);
  pots(84.85,-3,59.27,'W');pots(85.02,-3,84.31,'W');pots(73,-3,87.06);
  // Wall-hung bundles in the recesses, clear of the main running lane.
  for(const [x,y,z,dir] of [[44.71,-1.84,68.2,'E'],[53.87,-1.77,60.22,'W'],
    [85.81,-2.82,73.68,'W'],[76.22,-2.83,78.55,'E'],[85.83,-2.88,58.95,'W'],
    [70.31,1.67,16.69,'S'],[83.32,1.64,16.69,'S']])
    item('bundles',x,y,z,3.2,1.95,.17,dir);
  for(const [x,y,z,w,dir] of [[16,8.26,21.97,9],[26.33,8.18,20.13,9.5],
    [26.1,6.86,32.8,10,'E'],[29.1,6.61,33.4,10,'E'],[19.7,7.45,25.57,7],
    [18,3.44,73.26,8],[18,3.96,78.3,8],[10,3.55,63.9,8],[10,4.15,58.7,8],
    [50,5.88,56.97,10],[46.72,5.54,50.46,9.1,'E'],[52.18,5.91,50.46,9.1,'E']])
  {
    item('line',x,y,z,w,2,.12,dir);
    const p=props.at(-1);
    p.poles=[];
    if(z>56&&x<21)continue;
    for(const s of [-1,1]){
      const a=x+(dir==='E'?0:s*w/2),b=z+(dir==='E'?s*w/2:0);
      const base=x>35?1.5:z<24?6.8:4.5;
      p.poles.push([a,base,b]);
      box('post',a,base,b,.134,y+2.23-base,.134);
    }
  }
}
