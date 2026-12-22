import { VintageAssets } from './atlas.js';

function createCarrierSatchel(T) {
  const size = 64, canvas = document.createElement('canvas');
  const vintage = "vintage" === 'vintage';
  const density = vintage ? 4 : 1;
  canvas.width = size*8*density; canvas.height = size*density;
  const c = canvas.getContext('2d');
  if (vintage) c.scale(density,density);
  function polygon(color, points) {
    c.fillStyle=color; c.beginPath();
    points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath(); c.fill();
  }
  for (let dir=0;dir<8;dir++) {
    c.save(); c.translate(dir*size+32,0);
    const angle=dir*Math.PI/4, side=Math.sin(angle), back=-Math.cos(angle);
    // Front and front-quarter straps disappear behind the weapon and forearms.
    if (back<-.1) {
      const shift=Math.round(3*side);
      c.translate(shift,0);
      polygon('#423521',[[5,15],[11,17],[2,31],[-3,29]]);
      polygon('#dbc292',[[6,16],[10,17],[1,30],[-2,29]]);
      polygon('#b89b68',[[-8,42],[-5,43],[-9,49],[-12,47]]);
      c.translate(-shift,0);
    }
    if (back>-.9) {
      const cx=Math.round(13*side+4*back), top=24;
      const w=back>.5 ? 24 : Math.abs(back)<.1 ? 11 : 6;
      if(back>.3){
        polygon('#544a34',[[-9,15],[-6,14],[cx+2,25],[cx-3,28]]);
        polygon('#c7b184',[[-8,16],[-6,15],[cx+1,25],[cx-2,26]]);
      }
      c.translate(cx,top);
      const l=-w/2,r=w/2;
      polygon('#332d21',[[l,-1],[r-2,-2],[r+1,1],[r+2,20],[r-2,23],[l+1,22],[l-2,17]]);
      polygon('#6d6642',[[l,1],[r-2,0],[r,3],[r,19],[r-3,21],[l+1,20]]);
      polygon('#92855a',[[l,0],[r-2,-1],[r,2],[r-1,9],[l+2,11],[l,8]]);
      polygon('#4d4930',[[l+2,10],[r-1,8],[r-1,10],[l+2,12]]);
      polygon('#ac9b6c',[[l+1,1],[r-3,0],[r-4,2],[l+3,3]]);
      polygon('#5a553a',[[l+1,14],[l+4,17],[r-3,17],[r-1,15],[r-2,19],[l+2,20]]);
      c.fillStyle='#a6996d';
      for(let x=Math.ceil(l)+2;x<r-1;x+=3)c.fillRect(x,8,1,1);
      c.fillStyle='#d9c295';c.fillRect(-2,7,4,7);
      c.fillStyle='#534836';c.fillRect(-1,10,2,2);
    }
    c.restore();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.magFilter=vintage ? T.LinearFilter : T.NearestFilter;
  texture.minFilter=vintage ? T.LinearMipmapLinearFilter : T.NearestFilter;
  texture.generateMipmaps=vintage;texture.repeat.x=1/8;
  const geo=new T.PlaneGeometry(1,1), mat=new T.MeshBasicMaterial({map:texture,alphaTest:.48,toneMapped:false});
  const mesh=new T.Mesh(geo,mat); mesh.name='C4 carrier satchel';mesh.visible=false;
  const sample=document.createElement('canvas'), anchors=new Map();
  function fit(rec, atlas, direction) {
    const grid=atlas.frames, w=grid.cellWidth,h=grid.cellHeight;
    const id=rec.atlas+'/'+rec.row+'/'+rec.column;
    let anchor=atlas.satchelAnchors?.[rec.row*grid.columns+rec.column] || anchors.get(id);
    if (!anchor) {
      sample.width=w;sample.height=h;
      const ctx=sample.getContext('2d',{willReadFrequently:true});
      const [source,x,y,right,bottom,layers] = VintageAssets.actorCell(atlas, rec.row, rec.column);
      ctx.drawImage(layers ? rec.surface.canvas : atlas.image,...source,x,y,right-x,bottom-y);
      const data=ctx.getImageData(0,0,w,h).data;
      anchor=[w/2,h*.12];
      // Locate the crown inside the torso column, excluding the extended weapon.
      outer: for(let y=0;y<h*.7;y++){
        let run=0;
        for(let x=Math.floor(w*.34);x<w*.66;x++){
          run=data[4*(y*w+x)+3]>128 ? run+1 : 0;
          if(run>=5){anchor=[x-2,y];break outer;}
        }
      }
      anchors.set(id,anchor);
    }
    if(mesh.parent!==rec.mesh)rec.mesh.add(mesh);
    mesh.visible=true;
    mesh.scale.set(size/w,size/h,1);
    mesh.position.set(anchor[0]/w-.5,.5-(anchor[1]+size/2)/h,.008);
    texture.offset.x=direction/8;
    mat.color.setRGB(rec.lighting,rec.lighting,rec.lighting);
  }
  return {mesh,fit,dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();texture.dispose();}};
}

export { createCarrierSatchel };
