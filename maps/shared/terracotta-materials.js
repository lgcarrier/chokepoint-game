
/* Procedural Mediterranean village finishes; identifiers classify surfaces,
 * source images are not used. Authored facade charts use source UVs. */
function createIndustrialMaterials(T,sourceOnly){
 const cache=new Map();
 function get(name,texture=''){
  const t=texture.toLowerCase(),kind=/^\{.*(?:fence|net|razor|rail|line|ladder)/.test(t)?'fence':/^\{vine/.test(t)?'vine':/^\{blue/.test(t)?'glass':/wnd|window/.test(t)?'window':/door|_dr|cudr|cxdr/.test(t)?'door':/roof/.test(t)?'roof':/wood|crate/.test(t)?'wood':/lantern|light|lgt/.test(t)?'lamp':/grnmetal|metal|rail|fence/.test(t)?'metal':/ground|pave|step|floor/.test(t)?'paving':/stone|brick|rock|trim/.test(t)?'stone':'plaster';
  const key=(sourceOnly?'source:':'finish:')+kind;if(cache.has(key))return cache.get(key);const chart=['window','door','roof','fence','vine','glass'].includes(kind);
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),colors={fence:'#57615a',vine:'#4c7043',glass:'#809698',window:'#c5ad88',door:'#bdab88',roof:'#a66e51',wood:'#786048',lamp:'#e2c69c',metal:'#5e7065',paving:'#9f9887',stone:'#b8aa8f',plaster:'#cabb9d'};
  x.fillStyle=sourceOnly?'#c2c0b9':colors[kind];x.fillRect(0,0,512,512);
  if(!sourceOnly){let seed=7231;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<15000;i++){x.fillStyle=rnd()>.5?'rgba(255,242,216,.04)':'rgba(42,35,25,.04)';x.fillRect(rnd()*512,rnd()*512,1+rnd()*4,1+rnd()*3);}
   if(kind==='stone'||kind==='paving'){x.strokeStyle='rgba(70,57,41,.2)';x.lineWidth=3;for(let y=0;y<=512;y+=96){x.beginPath();x.moveTo(0,y);x.lineTo(512,y);x.stroke();for(let j=(y/96%2)*64;j<512;j+=128){x.beginPath();x.moveTo(j,y);x.lineTo(j,y+96);x.stroke();}}}
   if(kind==='roof'){x.strokeStyle='rgba(63,38,28,.25)';x.lineWidth=4;for(let y=0;y<512;y+=48){x.beginPath();x.moveTo(0,y);x.lineTo(512,y);x.stroke();}for(let z=0;z<512;z+=48)for(let q=(z/48%2)*32;q<512;q+=64){x.beginPath();x.arc(q,z+12,30,0,Math.PI);x.stroke();}}
   if(kind==='wood'){x.strokeStyle='rgba(40,29,19,.45)';x.lineWidth=5;for(let q=0;q<512;q+=64){x.beginPath();x.moveTo(q,0);x.lineTo(q,512);x.stroke();}}
   if(kind==='window'){x.fillStyle='#766954';x.fillRect(76,75,360,345);x.fillStyle='#354c4e';x.fillRect(100,95,312,305);x.fillStyle='#556c57';x.fillRect(48,80,49,330);x.fillRect(415,80,49,330);x.fillStyle='#bdac8e';x.fillRect(248,96,15,304);x.fillRect(100,240,312,14);x.fillRect(70,406,372,22);}
   if(kind==='fence'||kind==='vine'){
     x.clearRect(0,0,512,512);x.strokeStyle=kind==='vine'?'#4c7043':'#657269';x.lineWidth=kind==='vine'?12:6;
     if(kind==='fence'){for(let q=0;q<=512;q+=64){x.beginPath();x.moveTo(q,0);x.lineTo(q,512);x.moveTo(0,q);x.lineTo(512,q);x.stroke();}}
     else {for(let q=30;q<512;q+=75){x.beginPath();x.moveTo(q,0);for(let y=0;y<=512;y+=40)x.lineTo(q+Math.sin(y*.025+q)*20,y);x.stroke();for(let y=30;y<512;y+=75){x.fillStyle='#627e50';x.beginPath();x.ellipse(q+Math.sin(y*.025+q)*20,y,19,11,q*.1,0,Math.PI*2);x.fill();}}}
   }
   if(kind==='door'){x.fillStyle='#66503a';x.fillRect(75,25,362,487);x.fillStyle='#82694b';x.fillRect(88,35,336,477);x.strokeStyle='#4c3d30';x.lineWidth=5;for(let q=90;q<425;q+=45){x.beginPath();x.moveTo(q,35);x.lineTo(q,512);x.stroke();}x.fillStyle='#d0b37d';x.beginPath();x.arc(385,265,8,0,Math.PI*2);x.fill();}
  }
  if(sourceOnly&&(kind==='fence'||kind==='vine')){
   x.clearRect(0,0,512,512);x.strokeStyle='#bdbdb9';x.lineWidth=kind==='vine'?12:6;
   if(kind==='fence'){for(let q=0;q<=512;q+=64){x.beginPath();x.moveTo(q,0);x.lineTo(q,512);x.moveTo(0,q);x.lineTo(512,q);x.stroke();}}
   else {for(let q=30;q<512;q+=75){x.beginPath();x.moveTo(q,0);for(let y=0;y<=512;y+=40)x.lineTo(q+Math.sin(y*.025+q)*20,y);x.stroke();for(let y=30;y<512;y+=75){x.fillStyle='#bdbdb9';x.beginPath();x.ellipse(q+Math.sin(y*.025+q)*20,y,19,11,q*.1,0,Math.PI*2);x.fill();}}}
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(...(chart?[1,1]:[.32,.32]));tex.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:tex,vertexColors:true,side:T.DoubleSide,transparent:['fence','vine','glass'].includes(kind),alphaTest:['fence','vine'].includes(kind)?.35:0,opacity:kind==='glass'?.35:1,depthWrite:kind!=='glass',roughness:.9,metalness:kind==='metal'?.2:0,emissive:kind==='lamp'?0x7d5732:0,emissiveIntensity:kind==='lamp'?.4:0});mat.userData.bspSourceUV=chart;mat.name='terracotta-'+kind;cache.set(key,mat);return mat;
 }
 return {get,stats:{procedural:true,sourceImagesUsed:false,sourceOnly}};
}

export { createIndustrialMaterials };
