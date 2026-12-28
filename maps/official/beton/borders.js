// The four swatches cover a single herbaceous border, from its roots to
// the tips of the seed heads. Each spray spans about half a metre.
function perennials(T,winter){
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const c=sheet.getContext('2d');
  let state=61667;
  const rnd=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
  function ellipse(x,y,w,h,angle,tint){
    c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
  }
  const stems=['#738140','#536734','#738f39','#999446'];
  for(let i=0;i<4;i++){
    c.save();c.translate(i*256,0);c.beginPath();c.rect(3,4,250,506);c.clip();
    // Bent blades, a pale midrib and a darker heart at soil level.
    for(let j=0;j<89;j++){
      const x=78+rnd()*100,b=17+rnd()*222,h=(.25+.75*rnd())*(i===3?431:319);
      const tip=508-h*(1-.47*Math.abs(b-128)/128),bend=b*1.41-x*.41;
      const tint=stems[j%4];
      c.fillStyle=winter?(j%5?'#896948':'#afb3a6'):tint;
      c.beginPath();c.moveTo(x-5,510);c.quadraticCurveTo(x,tip+66,bend,tip);
      c.quadraticCurveTo(x+17,tip+50,x+4,510);c.fill();
      c.beginPath();c.moveTo(x,510);c.quadraticCurveTo(x+7,tip+53,bend,tip);
      c.lineWidth=1.4;c.strokeStyle=winter?'#cec7ae':'#b5c769';c.stroke();
    }
    const blooms=['#fda72d','#ed5638','#ae8cd8'];
    for(let j=0;j<(i===3?15:i===2?12:16);j++){
      const u=18+218*rnd(),x=92+rnd()*72,y=35+rnd()*194+.65*Math.abs(u-128);
      c.beginPath();c.moveTo(x,507);c.quadraticCurveTo(.66*u+.34*x,y+54,u,y);
      c.lineWidth=3;c.strokeStyle=winter?'#836543':'#57943f';c.stroke();
      if(winter||i===3){
        ellipse(u,y,4,29,(u-x)*.003,winter?'#c79e6b':'#ebd691');
        if(winter)ellipse(u,y-15,6,16,(u-x)*.003,'#f5fbff');
      }else if(i===2){
        for(let k=0;k<18;k++)ellipse(u+(rnd()-.5)*16,y+k*5,4,7,rnd(),k<6?'#ecceff':k%2?blooms[i]:'#81549c');
      }else{
        const r=7+rnd()*8;
        for(let k=0;k<9;k++){
          const a=k*Math.PI*2/9;
          ellipse(u+Math.cos(a)*r,y+Math.sin(a)*r*.6,r*.46,r,a+1.57,k%4?blooms[i]:i?'#ff9043':'#ffe469');
        }
        ellipse(u,y-1,r*.55,r*.45,0,'#722f21');
        ellipse(u-1,y-4,r*.43,r*.23,0,'#e88e28');
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshLambertMaterial({name:'beton-vivaces',map,alphaTest:.39,side:T.DoubleSide,
    vertexColors:true,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.26});
}

export function borders(T,props,k,mesh,climate){
  const {face,box}=mesh,blossom=perennials(T,climate.winter);
  let seed=667;
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for(const {x,y,z,w,h,d,kind} of props){
    if(!['hedge','birch'].includes(kind))continue;
    const birch=kind==='birch',rim=y+h-(birch?0:.24);
    for(const [nx,nz] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const width=nx?d:w,r=(nx?w:d)/2;
      if(width<1.8)continue;
      const p=(a,b,c)=>[x+a*nz+nx*(r+c),b,z-a*nx+nz*(r+c)];
      function trim(mat,a,b,A,B,t,s){
        const [u,,v]=p(a,b,t),[U,,V]=p(A,B,s);
        box(mat,Math.min(u,U),b,Math.min(v,V),Math.max(u,U),B,Math.max(v,V));
      }
      // Recessed cedar panels framed by two broad concrete returns.
      const count=Math.ceil(width/3.3);
      for(let i=0;i<count;i++){
        const a=width*(i/count-.5),A=a+width/count;
        if(!birch&&i%2===1)continue;
        const end=birch?.32:.14;
        trim(k.iron,a+end,y+.181,A-end,rim-.189,-.008,.014);
        const n=Math.floor((A-a-2*end)/.092),step=(A-a-2*end)/n;
        for(let j=0;j<n;j++){
          const l=a+end+step*j;
          const tint=.75+.24*random();
          const pts=[p(l,y+.205,.039),p(l+step-.016,y+.205,.039),
            p(l+step-.016,rim-.216,.039),p(l,rim-.216,.039)];
          face(k.wood,pts,[nx,0,nz],tint,pts.map(([X,Y,Z])=>[Y,X+Z]));
          face(k.wood,[pts[1],p(l+step-.016,y+.205,.014),p(l+step-.016,rim-.216,.014),pts[2]],
            [nz,0,-nx],tint*.56);
        }
        trim(k.bronze,a+end,rim-.216,A-end,rim-.188,.011,.046);
        trim(k.trim,a+end,y+.18,A-end,y+.205,.013,.047);
        if(birch){
          trim(k.iron,-.22,rim-.38,.22,rim-.24,.038,.059);
          trim(k.lamp,-.17,rim-.352,.17,rim-.32,.059,.067);
        }
      }
      // Independently seeded clusters leave the birch positions and wind
      // untouched. Everything springs from the soil inside the coping.
      const n=Math.ceil((width-.56)/.245);
      for(let i=0;i<n;i++){
        const u=-width/2+.28+(width-.56)*(i+random())/n;
        const tile=(Math.floor((u+width/2)*.94+x+z)+(random()<.21?1:0))%4;
        const t=-.19-.12*random(),H=(birch?.38:.31)+.22*random();
        const l=(tile+.01)*.25,L=l+.245,phase=random()*Math.PI;
        for(let j=0;j<3;j++){
          const angle=phase+1.047*j,dx=.16*Math.cos(angle),dz=.13*Math.sin(angle);
          const v=rim-.059,V=v+H*(1-.09*j),drift=random()*.095;
          face(blossom,[p(u-dx,v,t-dz),p(u+dx,v,t+dz),p(u+dx,V,t+dz+drift),p(u-dx,V,t-dz+drift)],
            [nx,.47,nz],.84+.48*random(),[[l,.001],[L,.001],[L,.999],[l,.999]]);
        }
      }
    }
  }
}
