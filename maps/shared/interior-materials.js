
/* Procedural office finish bank. Source texture pixels are never loaded;
 * source UVs remain the placement contract for signs, glass and panels. */
function createOfficeMaterials(T, sourceOnly) {
  const cache = new Map();
  const classify = (name = '', texture = '') => {
    const s = texture.toLowerCase();
    if (s.startsWith('{ladder')) return 'ladder';
    if (/snow|ice/.test(s)) return 'snow';
    if (/glass|window/.test(s)) return 'glass';
    if (/elev.*pan|lab_crt|_mon_|^comp_|~lab1_comp|sphinx_comp/.test(s)) return 'screen';
    if (/book|pfab_bks/.test(s)) return 'books';
    if (/poster|painting|picture|magizine|board_|of_daddy|of_got_milk|cutegf|fearferret/.test(s)) return 'print';
    if (/clock/.test(s)) return 'clock';
    if (/^exit|^sign|_sign_/.test(s)) return 'sign';
    if (/file[12]/.test(s)) return 'file';
    if (/crate|wood|dsk|desk/.test(s)) return 'wood';
    if (/warehousedoor|sphinx_garage/.test(s)) return 'shutter';
    if (/door|dr[0-9]|_dr|garage/.test(s)) return 'door';
    if (/ceil/.test(s)) return 'ceiling';
    if (/carpet|couch/.test(s)) return 'carpet';
    if (/flr|floor|pave|asphalt/.test(s)) return 'floor';
    if (/rail|metal|mtl|grate|elev|vent|apc_|trim/.test(s)) return 'metal';
    if (/brick|cinder/.test(s)) return 'brick';
    if (/light|lgt|spot|lght/.test(s)) return 'lamp';
    return 'wall';
  };
  function get(name, texture = '') {
    const kind = classify(name, texture);
    const chart = ['glass','wood','door','screen','books','print','sign','file','clock','ladder','shutter'].includes(kind);
    const key = sourceOnly ? 'source' : (kind === 'print' || kind==='sign' ? texture : kind);
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d');
    const colors = {glass:'#8ca4a8',wood:'#775e48',door:'#6f7c7d',floor:'#777b78',snow:'#d6d9d6',metal:'#657171',brick:'#8d6860',lamp:'#d6d5c5',wall:'#b8bbb6',screen:'#424c51',books:'#594b3d',print:'#d8cfaf',sign:'#32594a',file:'#777e76',clock:'#d2cfc5',shutter:'#89938c',ceiling:'#c1c4bf',carpet:'#626961',ladder:'#55704d'};
    x.fillStyle = sourceOnly ? '#c4c6c2' : colors[kind]; x.fillRect(0, 0, 512, 512);
    if (!sourceOnly) {
      let seed = Array.from(key).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0)|0,0x0ff1ce); const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
      for (let i = 0; i < 12000; i++) { x.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.035)' : 'rgba(20,28,28,.035)'; x.fillRect(rnd()*512, rnd()*512, 1+rnd()*4, 1+rnd()*3); }
      const rect=(color,left,top,width,height)=>{x.fillStyle=color;x.fillRect(left,top,width,height);};
      if (kind === 'shutter') {
        for(let y=0;y<512;y+=15){rect('#afb5aa',0,y,512,2);rect('#65736e',0,y+11,512,4);}
        rect('#4c5753',0,0,13,512);rect('#4c5753',499,0,13,512);rect('#39433f',0,499,512,13);
      } else if (kind === 'screen') {
        rect('#272d30',21,24,470,431);rect('#547f85',41,45,430,377);
        rect('#91b3ad',63,70,177,17);rect('#416771',66,115,143,251);
        for(let j=0;j<10;j++)rect('#84a8a6',237,120+j*22,60+rnd()*119,5);
        rect('#85ae71',433,471,17,8);
      } else if(kind==='books') {
        for(let shelf=0;shelf<3;shelf++){
          for(let col=8;col<497;){const w=10+rnd()*19,h=85+rnd()*46;
            rect(['#737b67','#4e636a','#916f56','#a28b60','#644d47'][Math.floor(rnd()*5)],col,(shelf+1)*168-h,w,h);
            rect('#bdb396',col+2,(shelf+1)*168-h+13,w-4,3);col+=w+3;}
          rect('#382e28',0,(shelf+1)*168,512,8);
        }
      } else if(kind==='print') {
        rect('#635447',0,0,512,512);rect('#d6d0bc',12,12,488,488);
        const horizon=190+rnd()*100;
        rect(['#688c9b','#91aca6','#ab9974'][Math.floor(rnd()*3)],33,36,446,horizon);
        for(let hill=0;hill<3;hill++){x.fillStyle=['#6a8075','#536756','#42534e'][hill];x.beginPath();x.moveTo(33,357);
          for(let j=0;j<=8;j++)x.lineTo(33+j*55.75,horizon-35+rnd()*65+hill*25);x.lineTo(479,357);x.fill();}
        rect('#91816b',36,402,200,9);rect('#b5ae98',36,432,310,4);
      } else if(kind==='file') {
        for(let i=0;i<3;i++){const y=i*170;rect('#5c655e',9,y+6,494,156);rect('#828a7d',13,y+9,486,147);rect('#404b48',183,y+73,145,13);rect('#d7ccad',219,y+34,69,18);}
      } else if(kind==='clock') {
        x.fillStyle='#ece6d7';x.beginPath();x.arc(256,256,223,0,Math.PI*2);x.fill();x.strokeStyle='#343c38';x.lineWidth=10;
        for(let j=0;j<12;j++){const a=j*Math.PI/6;x.beginPath();x.moveTo(256+190*Math.cos(a),256+190*Math.sin(a));x.lineTo(256+211*Math.cos(a),256+211*Math.sin(a));x.stroke();}
        x.beginPath();x.moveTo(172,188);x.lineTo(256,256);x.lineTo(358,141);x.stroke();
      } else if(kind==='ladder') {
        x.clearRect(0,0,512,512);for(const left of [31,445])rect('#515c59',left,0,36,512);
        for(let j=0;j<4;j++){rect('#75817a',41,j*128+48,422,23);rect('#4c5653',41,j*128+67,422,6);}
      } else if(kind==='sign') {
        x.strokeStyle='#dee4d6';x.lineWidth=7;x.strokeRect(15,20,482,472);
        x.fillStyle='#edf0dc';x.font='bold 100px sans-serif';x.textAlign='center';x.fillText(/^exit/i.test(texture)?'EXIT':'→',256,258);
        rect('#edf0dc',145,331,202,15);x.beginPath();x.moveTo(330,309);x.lineTo(377,338);x.lineTo(330,371);x.fill();
      } else if(kind==='ceiling') {
        for(let grid=0;grid<512;grid+=128){rect('#888f88',grid,0,3,512);rect('#90958d',0,grid,512,3);}
      } else if(kind==='carpet') {
        for(let row=0;row<512;row+=3){rect(row%2?'#697066':'#646c60',0,row,512,1);}
      }
      if (kind === 'wood') { x.strokeStyle='rgba(38,27,20,.5)'; x.lineWidth=5; for (let q=0;q<512;q+=64) { x.beginPath(); x.moveTo(q,0); x.lineTo(q,512); x.stroke(); } x.strokeStyle='rgba(230,201,150,.18)'; x.lineWidth=2; for(let q=20;q<512;q+=64){x.beginPath();x.moveTo(q,0);x.lineTo(q+18,512);x.stroke();} }
      if (kind === 'brick') { x.strokeStyle='rgba(50,35,35,.24)'; x.lineWidth=3; for(let y=0;y<512;y+=42){x.beginPath();x.moveTo(0,y);x.lineTo(512,y);x.stroke(); for(let q=(y/42%2)*64;q<512;q+=128){x.beginPath();x.moveTo(q,y);x.lineTo(q,y+42);x.stroke();}} }
      if (kind === 'door') { x.fillStyle='#526264'; x.fillRect(58,18,396,476); x.strokeStyle='#39494b'; x.lineWidth=8; x.strokeRect(58,18,396,476); x.fillStyle='#d1b466'; x.fillRect(382,242,18,24); }
      if (kind === 'metal') { x.strokeStyle='rgba(35,45,45,.35)'; x.lineWidth=4; for(let y=0;y<512;y+=36){x.beginPath();x.moveTo(0,y);x.lineTo(512,y);x.stroke();} }
      if (kind === 'glass') { x.fillStyle='rgba(106,145,154,.3)'; x.fillRect(38,38,436,436); x.strokeStyle='rgba(225,245,242,.55)'; x.lineWidth=7; x.strokeRect(38,38,436,436); x.beginPath(); x.moveTo(256,38);x.lineTo(256,474);x.moveTo(38,256);x.lineTo(474,256);x.stroke(); }
      if (kind === 'snow') { x.fillStyle='rgba(255,255,255,.6)'; for(let i=0;i<1800;i++)x.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*2); }
    }
    const tex = new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace; tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.repeat.set(...(chart?[1,1]:[.34,.34])); tex.anisotropy=4;
    const mat = new T.MeshStandardMaterial({map:tex,vertexColors:true,side:T.DoubleSide,transparent:!sourceOnly&&kind==='glass',opacity:!sourceOnly&&kind==='glass'?.34:1,depthWrite:sourceOnly||kind!=='glass',alphaTest:!sourceOnly&&kind==='ladder'?.5:0,roughness:kind==='metal'?.62:.9,metalness:['metal','door'].includes(kind)?.24:0,emissive:!sourceOnly&&kind==='lamp'?0xb1a98d:0,emissiveIntensity:kind==='lamp'?.5:0});
    mat.userData.officeSourceUV=chart; mat.name='office-'+kind; cache.set(key,mat); return mat;
  }
  return {get,stats:{procedural:true,sourceImagesUsed:false,sourceOnly,finish:'snowy office / glass / wood / painted metal'}};
}

export { createOfficeMaterials };
