// Cut shell and glazed tesserae on dark green stone. Both the compass and
// running border are drawn in physical units by the same map-local batch.
function marquetry(T,k,{face}){
  const page=document.createElement('canvas');
  page.width=1024;page.height=1280;
  const c=page.getContext('2d'),turn=Math.PI*2;
  const gold='#dca350',pale='#f9e4ae',deep='#123f44',jade='#237475',dark='#41281f';
  function line(fill,outline,width=3){
    c.fillStyle=fill;c.fill();
    if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke();}
  }
  function ring(radius,color,edge,width){
    c.beginPath();c.arc(0,0,radius,0,turn);line(color,edge,width);
  }
  function petals(n,base,tip,w,fill){
    c.save();
    for(let i=0;i<n;i++){
      c.rotate(turn/n);c.beginPath();c.moveTo(0,-base);
      c.quadraticCurveTo(-w,-.56*(base+tip),0,-tip);
      c.quadraticCurveTo(w,-.56*(base+tip),0,-base);
      line(fill,gold,4);
      c.beginPath();c.moveTo(0,-base);c.lineTo(0,12-tip);
      c.strokeStyle=gold;c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  c.save();c.translate(512,512);
  ring(508,dark);ring(499,deep,gold,9);ring(477,deep,pale,3);
  for(let i=0;i<80;i++){
    c.rotate(turn/80);c.beginPath();c.moveTo(0,416);c.lineTo(14,444);
    c.lineTo(0,471);c.lineTo(-14,444);line(i%4?jade:pale,gold);
  }
  ring(409,dark,gold,6);ring(389,deep,pale,4);
  c.rotate(turn/24);petals(12,118,374,132,jade);
  c.rotate(-turn/24);petals(12,82,365,105,pale);
  ring(137,jade,gold,8);petals(8,23,122,58,deep);ring(31,gold,pale,5);
  c.restore();
  c.fillStyle=deep;c.fillRect(0,1024,1024,256);
  for(const side of [-1,1]){
    c.fillStyle=gold;c.fillRect(0,1146+side*109,1024,12);
    c.fillStyle=pale;c.fillRect(0,1149+side*91,1024,6);
  }
  for(let i=0;i<8;i++){
    c.save();c.translate(64+i*128,1152);
    c.beginPath();c.moveTo(-62,0);c.lineTo(0,-79);c.lineTo(62,0);c.lineTo(0,79);c.closePath();
    line(i%2?jade:dark,gold,5);
    c.scale(.52,.77);petals(4,4,80,49,i%2?pale:jade);c.restore();
  }
  // Dapple individual chips. Keep the substrate dark at every grout joint.
  let seed=719;
  for(let y=0;y<1280;y+=16)for(let x=0;x<1024;x+=16){
    seed=Math.imul(1664525,seed)+1013904223>>>0;
    c.globalCompositeOperation='source-atop';
    c.fillStyle=seed&16?'#ffefbf':'#080f13';c.globalAlpha=(seed>>>24)*.00052;
    c.fillRect(x,y,16,16);c.strokeStyle='#060c14';c.globalAlpha=.37;c.lineWidth=1;
    c.strokeRect(x,y,16,16);
  }
  const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=T.RepeatWrapping;tex.anisotropy=8;
  const inset=new T.MeshStandardMaterial({name:'monsoon-marquetry',map:tex,alphaTest:.5,
    vertexColors:true,roughness:.43,metalness:.12,normalMap:k.tile.normalMap,normalScale:new T.Vector2(.24,.24)});
  for(const [x,y,z,r] of [[47,1.5,48,2.34],[47,2.5,19.34,2.13],[42,0,89.7,1.28]]){
    const p=(a,b)=>[x+r*a,y+.007,z+r*b];
    face(inset,[p(-1,1),p(1,1),p(1,-1),p(-1,-1)],[0,1,0],.87,[[0,.201],[1,.201],[1,1],[0,1]]);
  }
  function border(a,b,d,normal=[0,1,0]){
    const add=p=>p.map((q,i)=>q+d[i]);
    const u=Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])/(4*Math.hypot(...d)));
    face(inset,[a,b,add(b),add(a)],normal,1,[[0,.005],[u,.005],[u,.195],[0,.195]]);
  }
  for(const [x,z,X,Z,y] of [[44,36,50,44,1.5],[44,52,50,60,1.5],[8,46,24,76,1.5],
    [16,21,32,33,3],[39,91,45,101,0],[60,18,64,24,2.5],[38,9,54,24,2.5]]){
    const h=y+.006;
    for(const u of [x+.34,X-.64])border([u,h,z],[u,h,Z],[.3,0,0]);
  }
  for(const [x,y,z,w] of [[44,1.5,30],[44,1.5,35.69],[44,1.5,60],[39,0,83.65],
    [39,0,90.95],[13,1.5,46.1],[14,1.5,75.6],[62,1.5,44.08],[43,1.5,43.99,8],[43,1.5,51.68,8]]){
    border([x,y+.009,z],[x+(w??6),y+.009,z],[0,0,.29]);
  }
  for(const x of [43.22,50.48])border([x,1.508,44.28],[x,1.508,51.68],[.29,0,0]);
  // The height of the water and the underside of the glass curb differ
  // between A and Mid. Return these bands around the actual waterline.
  border([15.905,2.89,21],[15.905,2.89,33],[0,.397,0],[-1,0,0]);
  for(const z of [21.096,32.904])border([8,2.88,z],[16,2.88,z],[0,z<22?.27:.397,0],[0,0,z<22?1:-1]);
  for(const x of [43.9,50.1])for(const z of [36,52])
    border([x,1.347,z],[x,1.347,z+8],[0,.34,0],[x<47?-1:1,0,0]);
}

function columns(layout,k,{box,face}){
  for(const {kind,x,y,z,h} of layout.props){
    if(kind!=='post')continue;
    const stone=z<17.5&&x>=41&&x<=57;
    const collar=(m,r,v,H)=>box(m,x-r,y+v,z-r,x+r,y+v+H,z+r);
    collar(k.enamel,.192,.298,.14);collar(k.brass,.196,.435,.026);
    collar(k.enamel,.183,h-.418,.096);collar(k.brass,.188,h-.445,.028);
    for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
      if(stone&&v===1)continue;
      const p=(a,b,d)=>[x+d*u-a*v,y+b,z+d*v+a*u],n=[u,0,v];
      const panel=(m,r,l,t,d)=>face(m,[p(-r,l,d),p(r,l,d),p(r,t,d),p(-r,t,d)],n);
      panel(k.brass,.086,.49,h-.49,.163);
      panel(k.enamel,.075,.52,h-.52,.166);
      const mid=h*.5;
      for(const s of [-1,1]){
        const tip=mid+s*(mid-.58);
        face(k.brass,[p(0,mid+s*.124,.17),p(-.047,mid+s*.23,.17),p(0,tip,.17),p(.047,mid+s*.23,.17)],n);
      }
      face(k.canvas,[p(0,mid-.112,.17),p(-.054,mid,.17),p(0,mid+.112,.17),p(.054,mid,.17)],n);
    }
  }
}

// The underside and running trim follow the twenty-four individual chords.
// Working in the local grade avoids flat rails and floating fretwork.
function arches(layout,k,{beam,face}){
  for(const {id,top} of layout.slabs){
    if(id!=='arch')continue;
    for(const s of [1,-1]){
      const [x,y]=top[0],[X,Y]=top[3];
      const p=(t,h,d=0)=>[x+t*(X-x),y+t*(Y-y)+h,48+s*(2+d)];
      for(const [m,l,r,d] of [[k.brass,-.34,.018,.138],[k.enamel,-.23,.075,.137],[k.brass,-.14,.014,.139]]){
        face(m,[p(0,l-r,d),p(1,l-r,d),p(1,l+r,d),p(0,l+r,d)],[0,0,s]);
      }
      for(const t of [0,1]){
        if(t===1&&X!==43&&X!==62)continue;
        const [u,h,z]=p(t,0);
        beam(k.enamel,[u,h+1.048,z],[u,h+1.154,z],.088);
        beam(k.brass,[u,h+1.034,z],[u,h+1.06,z],.093);
        beam(k.brass,[u,h+.84,z],[u,h+.875,z],.081);
      }
      for(const side of [-1,1]){
        const b=side*.047;
        const edge=[p(.35,.58,b),p(.5,.415,b),p(.65,.58,b),p(.5,.745,b)];
        for(let j=0;j<4;j++){
          const a=edge[j],c=edge[(j+1)%4],back=([x,y])=>[x,y,48+s*2];
          face(k.wood,[a,c,back(c),back(a)],[c[1]-a[1],a[0]-c[0],0]);
        }
        const diamond=(m,xr,yr,d)=>face(m,[p(.5-xr,.58,d),p(.5,.58-yr,d),p(.5+xr,.58,d),p(.5,.58+yr,d)],[0,0,s*side]);
        diamond(k.brass,.15,.165,b);diamond(k.enamel,.107,.127,b*1.08);
        diamond(k.brass,.044,.061,b*1.12);
      }
    }
  }
}

// The lagoon faces the back of the exit to Lower Mid. Stop a stepped
// teak screen at the planter on the roof and the adjacent planting bed.
function lagoonScreen(k,{box,beam}){
  const crown=z=>4.99-.4*(z-50);
  for(let j=0;j<51;j++){
    const z=50.07+.171*j,h=crown(z);
    box(k.wood,62.752,1.412,z-.063,62.85,h-.051,z+.063,{shade:.72+.18*Math.sin(37*j)});
    if(j%5===0){
      box(k.enamel,62.693,1.40,z-.08,62.765,h-.036,z+.08);
      box(k.brass,62.69,h-.271,z-.084,62.762,h-.222,z+.084);
    }
  }
  for(const h of [-.1,-.19])
    beam(h===-.1?k.wood:k.brass,[62.74,crown(50)+h,50],[62.74,crown(58.6)+h,58.6],.102,h===-.1?.083:.021);
}

function pier(k,{lathe,beam,face}){
  // The pilings occur at sixths on each 10 m side of the jetty.
  for(const x of [39,45])for(const j of [1,2,4,5]){
    const z=91+j*10/6;
    for(let row=0;row<4;row++){
      const h=.52+row*.036;
      lathe(k.canvas,x,h,z,[[0,.118],[.014,.135],[.034,.123]],9);
    }
    if(j!==1&&j!==5)continue;
    const orient=x===39?1:-1;
    // Ring life buoys with reflective bands. A fork on the post
    // supports the rim, leaving the centre open against the ocean.
    const u=x+orient*.184;
    for(const d of [-.124,.124])
      beam(k.iron,[x,1.165,z],[u,1.165,z+d],.021);
    const at=(i,j)=>{
      const a=i*Math.PI/16,b=j*Math.PI/3,r=.321+.084*Math.cos(b);
      return [u+.084*Math.sin(b),.81+r*Math.sin(a),z+r*Math.cos(a)];
    };
    for(let i=0;i<32;i++)for(let j=0;j<6;j++){
      const a=(i+.5)*Math.PI/16,b=(j+.5)*Math.PI/3;
      face((i+1)%8<2?k.canvas:k.tomato,[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],
        [Math.sin(b),Math.cos(b)*Math.sin(a),Math.cos(b)*Math.cos(a)]);
    }
  }
}

export function deckDetails(T,layout,k,mesh){
  marquetry(T,k,mesh);
  columns(layout,k,mesh);
  arches(layout,k,mesh);
  lagoonScreen(k,mesh);
  pier(k,mesh);
}
