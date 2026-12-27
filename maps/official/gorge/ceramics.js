import {villageDetailRecipe} from '../../shared/village-detail-recipes.js';

// Share the still-life batch with the hand-painted faience. All charts have
// a gutter so the trilinear filter doesn't pick up an adjacent inscription.
export function ceramics(T,k){
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=1024;
  const c=atlas.getContext('2d'),cream='#fff2ca',blue='#113f4c',gold='#ecab51';
  const uv=(x,y,w,h)=>[[x,y+h],[x+w,y+h],[x+w,y],[x,y]].map(([a,b])=>[a/1024,1-b/1024]);
  c.fillStyle=blue;c.fillRect(0,0,1024,1024);
  c.drawImage(villageDetailRecipe('painting5',[768,532]).canvas,0,0);
  const stillLife=uv(0,0,768,532);
  const map=new T.CanvasTexture(atlas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const art=new T.MeshStandardMaterial({name:'gorge-faience',map,roughness:.63,vertexColors:true});

  function flower(x,y,r){
    c.save();c.translate(x,y);
    for(let i=0;i<8;i++){
      c.fillStyle=i%2?'#389996':cream;
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(.32*r,.42*r,.22*r,.61*r,0,r);
      c.bezierCurveTo(-.22*r,.61*r,-.32*r,.42*r,0,0);c.fill();
      c.rotate(Math.PI/4);
    }
    c.fillStyle=gold;c.beginPath();c.arc(0,0,.19*r,0,2*Math.PI);c.fill();c.restore();
  }
  for(let i=0;i<8;i++){
    const x=i*128;
    c.strokeStyle='#8e826e';c.lineWidth=3;c.strokeRect(x,548,128,128);
    c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(x+6,554,116,116);
    flower(x+64,612,55);
  }
  const border=uv(0,548,1024,128);
  const labels=['MERCADO','CAFÉ','FLORISTA','PADARIA','MUNICÍPIO','MERCEARIA','FRUTARIA'];
  const plates=labels.map((label,i)=>{
    if(i===6){
      // The unoccupied right strip of the still-life row fits one more
      // inscription upright, with its UV chart rotated a quarter turn.
      c.save();c.translate(1014,8);c.rotate(Math.PI/2);
    }
    const x=i%2*512,y=i===6?0:688+Math.floor(i/2)*112;
    c.fillStyle=i%2?'#833937':blue;c.fillRect(x,y,512,112);
    c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(x+15,y+16,482,80);
    for(const a of [56,456])flower(x+a,y+56,29);
    c.fillStyle=cream;c.font='bold 58px Georgia, serif';c.textAlign='center';
    c.fillText(label,x+256,y+76,335);
    if(i===6){
      c.restore();
      return [[912,17],[912,511],[1004,511],[1004,17]].map(([u,v])=>[u/1024,1-v/1024]);
    }
    return uv(x+9,y+10,494,92);
  });
  // Speckles in the glaze and uneven pigment.
  let seed=3483;
  function rand(){seed=Math.imul(48271,seed)>>>0;return seed/4294967296;}
  for(let i=0;i<18000;i++){
    c.fillStyle=i%2?'#fff3bd24':'#171b241d';
    c.fillRect(1024*rand(),545+479*rand(),4*rand(),2*rand());
  }
  function sign(f,u,v,d,w,i){
    const h=w*92/494;
    f.block(k.wood,u,v-.046,d,w+.135,h+.092,.11,.72);
    f.panel(art,u,v,d+.059,w,h,1,plates[i]);
  }
  function tiles(f,u,v,d,w,h){
    const n=Math.max(1,Math.round(w/(8*h)));
    for(let i=0;i<n;i++)f.panel(art,u+w*((i+.5)/n-.5),v,d,w/n,h,1,border);
  }
  return {art,stillLife,sign,tiles,plate:plates[0],border};
}
