// Single atlas for Montréal wayfinding and site paint.
export function wayfinding(T,k,mesh){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'beton-seal',roughness:.82,alphaTest:.48,map,
    emissiveMap:map,emissive:0xffeedf,emissiveIntensity:.32});
  function print(x,y,z,w,h,yaw,u,v,W,H,floor=false){
    const point=(s,t)=>floor?[x+s*w*.5,y,z-t*h*.5]:
      [x+s*w*.5*Math.cos(yaw),y+t*h*.5,z-s*w*.5*Math.sin(yaw)];
    const a=(u+1)/2048,b=(u+W-1)/2048,d=1-(v+1)/2048,e=1-(v+H-1)/2048;
    mesh.face(mat,[point(-1,-1),point(1,-1),point(1,1),point(-1,1)],
      floor?[0,1,0]:[Math.sin(yaw),0,Math.cos(yaw)],1,[[a,e],[b,e],[b,d],[a,d]]);
  }
  const white='#fff6df',slate='#193a43',red='#b33120',gold='#ffc055',pi=Math.PI;
  c.textAlign='center';c.textBaseline='middle';
  for(const [i,letter,x,z] of [[0,'A',22,34],[1,'B',75,30]]){
    c.fillStyle=c.strokeStyle=red;c.lineWidth=39;
    c.font='bold 618px Arial';c.fillText(letter,512+1024*i,544);
    c.beginPath();c.arc(512+i*1024,512,473,0,2*pi);c.stroke();
    print(x,7.521,z,5.6,5.6,0,i*1024,0,1024,1024,true);
  }
  print(74,12.74,18.41,2.85,2.85,0,1184,220,704,630);
  print(78.578,8.303,34.96,.88,.88,0,1184,220,704,630);
  let index=0;
  function sign(text,x,y,z,w,h,yaw=0,background=slate,ink=white){
    const u=index%2*1024,v=1024+Math.floor(index/2)*96;index++;
    c.fillStyle=background;c.fillRect(u,v,1024,96);
    c.save();c.translate(u+512,v+51);c.scale(1024/96*h/w,1);
    c.font='bold 64px Arial';c.fillStyle=ink;c.fillText(text,0,0,w/h*83);
    c.restore();
    print(x,y,z,w,h,yaw,u,v,1024,96);
  }
  sign('A    JARDIN    ↑',39.53,10.44,20,3,.42,pi/2);
  sign('B    DUPLEX    ↑',56.47,10.44,21,3,.42,-pi/2);
  for(const x of [39.5,56.5]){
    const z=x===39.5?20:21;
    for(const u of [z-1.25,z+1.25])mesh.beam(k.iron,[x,10.55,u],[x===39.5?37.9:58.1,10.55,u],.032);
    mesh.box(k.iron,x-.02,10.2,z-1.54,x+.02,10.68,z+1.54);
  }
  sign('A    JARDIN',36.07,10.36,40,3.1,.42,pi/2);
  sign('B    DUPLEX',63.93,10.36,40,3.1,.42,-pi/2);
  for(const x of [36.04,63.96])mesh.box(k.iron,x-.021,10.12,38.41,x+.021,10.7,41.59);
  sign('P    STATIONNEMENT    ↓',50,3.06,78.54,4.47,.61);
  sign('A    ←   TERRASSES',28.2,2.22,78.16,3.22,.56);
  sign('ENTRÉE    02',44,1.2,78.16,1.81,.41,0,red);
  sign('B    DUPLEX   ↑',78,10.78,44.04,3.18,.48);
  for(const [x,w,text] of [[48.18,2.85,'A   ←     COUR'],[51.68,3.61,'B   →     ESCALIER EST']]){
    sign(text,x,-.92,70.82,w,.47);
    mesh.box(k.iron,x-w/2-.04,-1.19,70.7,x+w/2+.04,-.65,70.8);
    for(const a of [x-w/3,x+w/3])mesh.beam(k.silver,[a,-.65,70.75],[a,0,70.75],.018);
  }
  sign('SORTIE    ↑',50,-.39,77.94,3,.48,pi,slate,gold);
  sign('↓    2,6 m    ↓',50,-.39,78.03,3,.48,0,gold,slate);
  mesh.box(k.iron,48.41,-.68,77.97,51.59,0,78.01);
  sign('B    ←    DUPLEX',81.97,-1.66,73,2.84,.45,-pi/2);
  sign('A    ←     JARDIN',43,6.56,42.03,3.2,.42);
  mesh.box(k.iron,41.35,6.32,41.91,44.65,7.12,42);
  for(const [i,x] of [46.2,54.2,61.4].entries()){
    sign('P – 0'+(i+1),x,-1.49,68.98,.88,.27,0,slate,gold);
  }
  sign('67    /    QUAI',54,2.2,78.16,2.65,.45);
  sign('B    →',78,1.66,60.17,1.42,.51,0,red);
}
