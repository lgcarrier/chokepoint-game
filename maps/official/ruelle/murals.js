// Original screen-print compositions. The paint inherits the actual wall's
// brick relief and mortar rather than hiding it behind a flat opaque panel.
export function murals({T,draw,k,note}){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d');
  const cream='#ffebba',sea='#217879',pine='#113e44',ink='#142a39',sky='#76b7a7';
  const red='#c6322a',coral='#f25a33',gold='#f6af38',wine='#802036';
  function fill(d,color){c.fillStyle=color;c.fill(new Path2D(d));}
  function line(d,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d));}
  function disc(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function leaf(x,y,angle,size,hue){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    fill('M0 3 Q-40 -41 0 -120 Q38 -68 0 3',hue);
    fill('M0 3 Q-40 -41 0 -120 Q-10 -49 0 3','#11273545');
    line('M0 6 Q-5 -42 0 -96',cream,1.8);
    c.restore();
  }
  c.save();c.translate(16,12);c.scale(2.1,2.1);
  // Cardinal and a mountain ash, in three staggered washes of cut colour.
  fill('M5 316 Q170 -10 434 44 Q730 -15 952 221 Q806 390 458 368 Q148 436 5 316',pine);
  fill('M5 316 Q170 3 451 68 Q338 82 288 190 Q146 150 5 316',sea);
  fill('M477 98 Q737 -30 953 221 Q784 108 679 234 Q529 182 477 98',sea);
  disc(553,192,167,cream);disc(553,192,156,gold);
  for(const [x,y,s] of [[96,316,-1],[735,328,1]]){
    c.save();c.translate(x,y);c.scale(s,1);
    line('M-185 43 Q-20 7 99 -185 M-13 -29 Q25 -152 -24 -208 M-60 19 Q91 3 143 -47',sky,5);
    for(let j=0;j<6;j++){
      const t=j/6;
      leaf(-36+129*t,-25-142*t,1.27-t*.8,.73,j%3?cream:gold);
      leaf(-8+120*t,3-32*t,1.84-t,.53,j%3?sea:sky);
      leaf(-11+15*Math.sin(3*t),-46-154*t,-1.1,.58,j%2?sky:sea);
    }
    for(const [a,b] of [[-42,-186],[83,-176],[105,-74]])for(let i=0;i<5;i++){
      const u=a+Math.cos(i*2.4)*13,v=b+Math.sin(i*2.4)*16;
      disc(u,v,10,i%2?coral:red);disc(u-2,v-3,2,cream);
    }
    c.restore();
  }
  line('M104 367 Q356 333 711 305 L839 211 M584 314 L788 323',cream,14);
  line('M102 375 Q356 341 713 313 L841 219 M584 320 L788 329',ink,8);
  for(const x of [495,550])line('M'+x+' 276 l-20 50 l19 -1',ink,8);
  fill('M491 249 Q373 329 95 366 L345 260 L262 267 L426 191 Z',wine);
  fill('M425 206 L82 326 Q292 308 473 229 Z',coral);
  fill('M340 276 Q435 217 496 129 Q527 77 573 80 L517 34 Q604 41 644 106 L646 137 Q666 280 541 306 Q443 321 340 276',red);
  fill('M560 61 Q644 87 637 173 Q641 274 557 291 L523 286 Q610 202 560 61',coral);
  fill('M280 286 Q412 195 472 163 Q522 142 548 178 Q566 262 451 276 Z',wine);
  for(let i=0;i<5;i++){
    const x=282+i*41,y=286-8*i;
    fill('M'+x+' '+y+' q84 -26 157 -98 Q498 257 '+x+' '+y,i%2?red:coral);
  }
  line('M292 286 Q423 232 498 170 M357 279 Q472 230 507 184 M417 275 Q493 242 519 205',gold,3);
  fill('M645 109 Q599 75 578 118 L596 119 L578 143 Q594 173 607 205 Q622 177 646 160 Z',ink);
  fill('M626 134 L655 109 L691 135 L653 156 Z',coral);
  fill('M626 134 L655 110 L691 135 Z',gold);
  disc(609,114,11,cream);disc(610,114,7,ink);disc(612,112,2.6,cream);
  // Cut-paper gusts.
  for(let i=0;i<4;i++){
    line('M149 '+(147+i*17)+' q100 -81 246 -53',i===1?cream:sky,i===1?5:2);
    line('M181 '+(292+i*11)+' q110 -91 166 -88',i===2?cream:sky,2.5);
  }
  c.restore();

  // A second wall overlooks the delivery lane: the cross on Mount Royal,
  // autumn hills, rows of walk-ups and a ribbon of river.
  c.save();c.translate(16,896);c.scale(2,2);
  c.beginPath();c.roundRect(4,4,998,430,78);c.clip();
  c.fillStyle=cream;c.fillRect(0,0,1008,448);
  c.beginPath();c.roundRect(15,15,976,407,70);c.clip();
  c.fillStyle=sky;c.fillRect(0,0,1008,448);
  disc(695,159,131,cream);disc(695,159,122,gold);
  for(const [x,y,r] of [[175,104,150],[94,132,133],[735,93,186],[792,116,232],[422,70,76]])
    line('M'+x+' '+y+' l'+r+' 0',cream,5);
  fill('M0 225 Q241 188 395 141 Q494 137 664 223 L1010 115 V420 H0',pine);
  fill('M0 211 Q170 194 431 130 L407 154 Q236 173 120 239 Z',sea);
  line('M422 143 V53 M399 79 H445',ink,9);
  line('M422 143 V53 M399 79 H445',cream,3);
  for(let i=0;i<53;i++){
    const x=13+19*i,y=240+19*Math.sin(i*.34);
    disc(x,y,21+12*Math.sin(i*3)**2,[red,gold,coral,wine][i%4]);
    line('M'+x+' '+(y-3)+' v55',ink,3);
  }
  for(let i=0;i<12;i++){
    const x=i*87-9,y=230+25*Math.cos(5*i);
    c.fillStyle=[wine,pine,red,sea][i%4];c.fillRect(x,y,87,128);
    c.fillStyle=ink;c.fillRect(x-3,y-4,92,9);c.fillRect(x+10,y-20,12,18);
    c.fillStyle=cream;c.fillRect(x,y+6,87,3);
    for(let a=0;a<3;a++)for(let b=0;b<3;b++){
      c.fillStyle=(a+2*b+i)%5?ink:gold;
      c.fillRect(x+9+a*25,y+18+b*30,16,24);
      c.fillStyle=cream;c.fillRect(x+7+a*25,y+16+b*30,20,3);
    }
  }
  fill('M0 323 Q295 278 490 340 T1010 293 V456 H0',sea);
  for(let j=0;j<6;j++)line('M0 '+(329+j*13)+' Q295 '+(284+j*12)+' 490 '+(346+j*11)+' T1010 '+(299+j*13),[cream,sky,pine][j%3],j%2?8:3);
  c.restore();

  // One frieze on each return of the south staircase.
  for(let i=0;i<2;i++){
    c.save();c.translate(0,1808+i*117);
    const hues=i?[gold,cream,coral,wine]:[pine,sea,sky,cream];
    for(let j=0;j<4;j++){
      const d='M0 '+(33+14*j)+' Q380 '+(115+12*j)+' 1024 '+(42+14*j)+' T2048 '+(36+13*j);
      line(d,hues[j],j===1?15:8);
    }
    c.restore();
  }
  const map=new T.CanvasTexture(sheet);
  map.name='ruelle-serigraphie';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const m=k.redBrick.clone();
  m.name='ruelle-murals';
  m.customProgramCacheKey=()=>'ruelle-mural';
  m.onBeforeCompile=shader=>{
    shader.uniforms.uPrint={value:map};
    shader.vertexShader='varying vec2 vPrint;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vPrint=uv;
      vec2 bond=position.zy/2.4;
      vNormalMapUv=bond;vMapUv=bond;vRoughnessMapUv=bond;vAoMapUv=bond;`);
    shader.fragmentShader='varying vec2 vPrint; uniform sampler2D uPrint;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        vec4 printInk=texture2D(uPrint,vPrint);
        if(printInk.a<.35)discard;
        float grain=texture2D(map,vMapUv).r;
        diffuseColor.rgb=mix(diffuseColor.rgb,printInk.rgb,printInk.a*.96)*(.31+grain*.97);`);
  };
  function paste(x,y,z,width,height,dir,top,bottom){
    const at=(u,v)=>[x+.006*dir,y+v*height,z-dir*u*width];
    const a=1-bottom/2048,b=1-top/2048;
    draw.polygon(m,[at(-.5,0),at(.5,0),at(.5,1),at(-.5,1)],[dir,0,0],1,
      [[.002,a],[.998,a],[.998,b],[.002,b]]);
    note('serigraphie');
  }
  paste(64.2,1.23,54,7.91,4.59,1,0,888);
  paste(66,3.66,23,5.9,2.93,-1,888,1792);
  paste(46,.64,78,3.99,1.66,1,1808,1923);
  paste(49.4,.64,78,3.99,1.66,-1,1925,2040);
}
