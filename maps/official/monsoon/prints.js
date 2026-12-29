// A single chart for the woven borders, desk cards and enamel machine plates.
// The woven pattern repeats frangipani blossoms inside diamond borders.
export function fixturePrints(T,{face}){
  const sheet=document.createElement('canvas'),n=1024,uv={};
  sheet.width=sheet.height=n;
  const g=sheet.getContext('2d');
  const teal='#104949',gold='#e8b466',cream='#ffeccc',coral='#e36947',navy='#153644';
  function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function disk(color,x,y,r){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function label(text,font,color,x,y,w){
    g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,x,y,w);
  }
  function swatch(id,x,y,w,h,bg,draw){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    rect(bg,0,0,w,h);draw();g.restore();
    const a=(x+3)/n,b=1-(y+h-3)/n,c=(x+w-3)/n,d=1-(y+3)/n;
    uv[id]=[[a,b],[c,b],[c,d],[a,d]];
  }
  function flower(x,y,size){
    g.save();g.translate(x,y);g.fillStyle=cream;
    for(let i=0;i<5;i++){
      g.rotate(Math.PI*.4);g.beginPath();g.ellipse(0,size*.51,size*.26,size*.54,.23,0,2*Math.PI);g.fill();
    }
    disk(gold,0,0,size*.28);g.restore();
  }
  function weave(){
    for(let j=0;j<=512;j+=128)for(let i=0;i<=512;i+=128){
      for(const [r,c] of [[85,'#29827b'],[76,teal],[62,gold],[56,teal],[42,coral]]){
        g.fillStyle=c;g.beginPath();
        for(const s of [-1,1])for(let d=-1;d<=1;d+=.125)
          g.lineTo(i+s*d*r,j+s*(1-Math.abs(d))*r);
        g.fill();
      }
      flower(i,j,28);
    }
    for(let i=0;i<512;i+=4){
      rect('#49141a35',i,0,1,512);rect('#fff5c22b',0,i,512,1);
    }
  }
  swatch('batik',0,0,512,512,teal,weave);
  swatch('band',512,384,512,128,teal,()=>{g.translate(64,64);weave();});
  for(const spa of [false,true]){
    swatch(spa?'spa':'menu',spa?768:512,0,256,384,spa?teal:'#872e23',()=>{
      g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(13,13,230,358);flower(128,61,32);
      label(spa?'SAMUDRA':'LAGUNA','bold 39px Georgia',cream,128,132,201);
      label(spa?'T R E A T M E N T S':'C O C K T A I L S','bold 16px Arial',gold,128,172,208);
      rect(gold,42,201,172,2);
      const list=spa?['Salt & Sea','Island Ritual','Coconut Oil']:['Ginger Fizz','Mango Sour','Lagoon Punch'];
      list.forEach((item,i)=>label(item,'italic 27px Georgia',cream,128,237+43*i,204));
    });
  }
  // Concentric seals, drum perforations and a clipped highlight behind the
  // real steel rim. Polygonal windows on the mesh crop the chart corners.
  swatch('drum',0,512,320,320,navy,()=>{
    disk('#78909d',160,160,157);disk('#11222a',160,160,148);disk('#405563',160,160,136);
    for(let j=0;j<3;j++)for(let i=0;i<50;i++){
      const a=(i+.5*j)*Math.PI/25,r=127-11*j;
      disk('#13252e',160+r*Math.cos(a),160+r*Math.sin(a),4);
    }
    disk('#13222e',160,160,96);
    const glare=g.createLinearGradient(60,0,260,320);
    for(const [u,c] of [[0,'#a9dcec88'],[.32,'#99d8eb35'],[.33,'#0d182300'],[.79,'#08213434'],[1,'#69bedd99']])
      glare.addColorStop(u,c);
    disk(glare,160,160,140);
  });
  swatch('hazard',320,512,192,320,'#f0c256',()=>{
    rect(navy,12,12,168,56);
    label('440 V','bold 45px Arial',cream,96,43,140);
    g.fillStyle=navy;g.fill(new Path2D('M106 81L37 188H83L68 257L156 135H106Z'));
    label('DANGER','bold 31px Arial',navy,96,286,155);
  });
  ['24','09','45','16'].forEach((time,i)=>{
    swatch('dial'+i,256*(i%2),832+64*(i>>1),256,64,'#122e31',()=>{
      label(i%2?'40°':'60°','bold 43px monospace','#a9ffd6',57,33,90);
      label('00:'+time,'bold 34px monospace','#9cedd1',182,24,116);
      for(let j=0;j<17;j++)rect(j<17-time*.26?'#73dbb7':'#3b5958',119+j*7,45,5,9);
    });
  });
  swatch('stripe',0,960,512,64,'#f4bc39',()=>{
    for(let i=-32;i<512;i+=72){
      g.fillStyle='#212930';g.beginPath();g.moveTo(i,0);g.lineTo(i+40,0);g.lineTo(i,64);g.lineTo(i-40,64);g.fill();
    }
  });
  swatch('vent',512,512,512,128,'#475762',()=>{
    for(let i=8;i<504;i+=13){
      rect('#13222a',i,8,9,112);rect('#8c9fa3',i+8,8,2,112);
    }
    for(let i=0;i<5;i++)rect('#607683',i*126,0,6,128);
  });
  swatch('laundry',512,640,512,256,navy,()=>{
    rect('#278387',0,0,512,85);
    label('L  –  1     /     MONSOON','bold 48px Arial',cream,256,46,441);
    label('LAUNDRY','bold 96px Arial',cream,256,154,442);
    rect(gold,34,218,444,12);
  });
  swatch('linen',512,896,512,128,'#dfdfcf',()=>{
    rect(teal,12,12,105,104);flower(64,64,40);
    label('LINEN  •  L1','bold 64px Arial',navy,312,68,336);
  });
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const print=new T.MeshStandardMaterial({name:'monsoon-prints',map,roughness:.66});
  // Directions correspond to a reader standing on the +Z side, looking
  // down on the article, or approaching from the other three walls.
  return function mark(id,x,y,z,w,h,side='south'){
    const [nx,ny,nz]={south:[0,0,1],top:[0,1,0],north:[0,0,-1],west:[-1,0,0],east:[1,0,0]}[side];
    const corner=(u,v)=>[x+w*u*(ny+nz),y+h*v*(1-ny),z-nx*w*u-ny*h*v];
    const points=id==='drum'?Array.from({length:24},(_,i)=>{
      const a=(i+.5)*Math.PI/12;return [.5*Math.cos(a),.5*Math.sin(a)];
    }):[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
    const [[a,b],,[c,d]]=uv[id];
    face(print,points.map(([u,v])=>corner(u,v)),[nx,ny,nz],1,
      points.map(([u,v])=>[a+(c-a)*(.5+u),b+(d-b)*(.5+v)]));
  };
}
