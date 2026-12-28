import { streetPrint } from './street-print.js';

// Narrow patches of damp leaves collect against obstructions. The first
// two groups follow the gutters and yard edge. Shorter patches wrap around
// the crates, grates and tree pits, leaving the centre of each route clear.
export function gutterLeaves(draw,litter,ground,boxes,range,note){
  const solids=boxes.filter(b=>b.min[1]===0);
  const paved=(x,z)=>ground.some(({min,max})=>x>=min[0]&&x<=max[0]&&z>=min[2]&&z<=max[2]);
  function drift(x,z,dx,dz,count){
    for(let i=0;i<count;i++){
      const along=range(-1,1)+range(-.22,.22),spread=range(.08,.67)*(1-.39*Math.abs(along));
      const bend=.135*Math.sin(along*4.61+z);
      const px=x+dx*along+range(-spread,spread)+(dz?bend:0);
      const pz=z+dz*along+range(-spread,spread)+(dx?bend:0);
      const r=range(.069,.135),half=r*1.415;
      if(!paved(px-half,pz-half)||!paved(px+half,pz-half)||!paved(px+half,pz+half)||!paved(px-half,pz+half))continue;
      if(solids.some(({min,max})=>px+half>min[0]&&px-half<max[0]&&pz+half>min[2]&&pz-half<max[2]))continue;
      const a=range(0,2*Math.PI),c=r*Math.cos(a),s=r*Math.sin(a);
      const height=range(.007,.022),tilt=range(.002,.006);
      const p=(u,v)=>[px+c*u-s*v,height+u*tilt,pz+s*u+c*v];
      const u=i%2?.753:.503,v=i%4<2?.003:.253;
      draw.polygon(litter,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[0,1,0],range(.37,.97),
        [[u,v],[u+.244,v],[u+.244,v+.244],[u,v+.244]]);
      note('gutter-leaf');
    }
  }
  for(const [x,z,l] of [[16.35,55,1.8],[16.36,63,1.57],[23.66,73,1.72],[74.33,58,2.1],
    [81.61,59,1.9],[81.64,68,1.72],[81.66,73,1.64],[8.48,37,2.96],[8.46,41,1.3],
    [31.66,44,2.39],[26.1,32.5,1.22],[45.89,36,1.21],[53.34,42,1.38],[36.7,47,1.82]])
    drift(x,z,0,l,135);
  for(const [x,z,l] of [[16.38,50.42,1.73],[23.46,50.45,1.05],[16.21,49.41,1.4],[25.34,49.43,2.35],
    [14.75,41.16,1.55],[27.43,43.87,1.69],[28.85,36.05,1.94],[31,15.8,1.17],[37.8,9.86,1.08],
    [54.71,13.65,1.64],[14,93.64,2.43],[30.1,82.46,1.84],[65.3,93.69,2.89],[85.7,82.37,1.86],
    [72.48,46.25,1.22],[76.03,49.47,.76],[81.34,46.67,1.18],[71,52.07,1.08],[44.65,31.08,.93]])
    drift(x,z,l,0,l<1.2?64:116);
}

// Montréal street furniture. Keep the road paint on the same plane as
// the asphalt and leave both cellar wells and the shop threshold clear.
function markings({k,cub,draw,lathe},stripe){
  for(const x of [20,78]){
    for(let i=0;i<9;i++)stripe(x,83.44+i*1.1,4.3,.54);
    for(const z of [82.35,93.35])stripe(x,z,4.3,.123);
    for(const z of [53.5,76.8]){
      for(let i=0;i<8;i++)stripe(x-3.5+i,z,.54,2.72);
      stripe(x,z+1.87,7.75,.18);
    }
    for(const z of [58.7,63.5,68.3,73.1])stripe(x,z,.093,2.5,true);
  }
  for(let x=10;x<91;x+=6)if(x<17||x>24&&x<75||x>81)stripe(x,87.95,3.54,.112,true);
  for(const z of [82.08,93.8]){
    for(const [x,X] of [[8,16],[24,76],[80,92]])stripe((x+X)/2,z,X-x,.094);
  }
  const curb=(x,z,X,Z)=>{
    const n=Math.round(Math.hypot(X-x,Z-z)/1.22);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n;
      cub(k.limestone,x+t*(X-x),.001,z+t*(Z-z),X===x?.22:(X-x)/n-.016,.047,Z===z?.22:(Z-z)/n-.016,.92);
    }
  };
  for(const x of [16,24,74,82])curb(x,53,x,78);
  for(const [x,X] of [[8,16],[24,45.7],[49.7,74],[82,92]])curb(x,82,X,82);
  curb(8,94,92,94);
  for(const [x,z] of [[18.6,57],[22.5,75],[75.9,49],[80.4,72],[46.6,36.4],[47.3,62],[55.8,86.5]]){
    lathe(k.iron,x,.009,z,[[.001,0],[.465,0],[.46,.008],[.439,.013],[.436,.006],[.001,.006]],24);
    for(let i=-5;i<=5;i++){
      const d=Math.sqrt(.1444-i*i*.0049);
      cub(k.shadow,x,.014,z+i*.07,2*d,.009,.034,.5);
    }
    for(const a of [-1,1])cub(k.iron,x+a*.082,.016,z,.022,.009,.75);
  }
  for(const [x,z] of [[24.3,67],[16.28,58],[73.67,69],[82.3,59],[44.1,32],[38,58],[41,82.33],[68,93.65]]){
    cub(k.iron,x,.008,z,.54,.008,.88);
    for(let i=0;i<11;i++)cub(k.shadow,x,.016,z-.373+i*.075,.445,.01,.046,.31);
    for(const s of [-1,1])cub(k.iron,x+s*.104,.025,z,.021,.003,.78);
  }
  // The yard's stone strip and boardwalk stop at the driveway.
  for(const [x,z,X,Z] of [[9,28,9,48],[32,28,32,48],[10,48.5,17.85,48.5],[22.4,48.5,32,48.5]])curb(x,z,X,Z);
  for(const [x,z] of [[30.2,15.4],[59.3,21.1],[43,47],[45.6,62.9],[68.6,53.5],[27.5,82.4]]){
    draw.beam(k.iron,[x-.275,.008,z],[x+.275,.008,z],.78,.008);
    for(let j=0;j<11;j++)cub(k.shadow,x,.011,z-.34+j*.066,.48,.007,.032,.17);
  }
}

function municipal({layout,k,draw,cub,lathe,lampSites,paint,sign},poster){
  const {beam}=draw;
  for(const {kind,x,z} of layout.props){
    if(kind==='lamp'){
      lathe(k.iron,x,0,z,[[.21,0],[.21,.08],[.147,.14],[.127,.65],[.074,.82],[.057,3.51],[.114,3.59],
        [.207,3.64],[.207,3.71],[.092,3.73]],10);
      lathe(k.lantern,x,3.71,z,[[.123,0],[.204,.489],[.012,.49]],6);
      lathe(k.iron,x,4.17,z,[[.25,0],[.244,.055],[.062,.21],[.052,.27],[.001,.327]],6);
      for(let j=0;j<6;j++){
        const t=j*Math.PI/3;
        beam(k.iron,[x+.135*Math.cos(t),3.698,z+.135*Math.sin(t)],[x+.215*Math.cos(t),4.19,z+.215*Math.sin(t)],.021);
      }
      for(const y of [.67,3.57])lathe(k.brass,x,y,z,[[.102,0],[.145,.013],[.142,.048],[.095,.054]],10);
      lampSites.push({x,y:3.66,z,color:0xffcb8b,power:1.48});
    }
    if(kind==='bin'){
      const green=paint(x<40?'#376448':'#486748');
      cub(green,x,.048,z,.702,1.066,.776);
      cub(k.shadow,x,1.065,z,.739,.071,.813);
      cub(green,x,1.11,z,.78,.06,.864,1.37);
      cub(green,x,1.16,z,.651,.029,.654,1.21);
      cub(green,x,1.1,z-.411,.571,.048,.056);
      cub(green,x,.005,z+.334,.61,.079,.103,.69);
      cub(k.shadow,x,1.113,z+.434,.295,.032,.012);
      cub(green,x,1.134,z+.426,.318,.027,.032,1.66);
      for(let i=-2;i<=2;i++)cub(green,x+i*.138,1.187,z,.025,.012,.575,1.44);
      for(const s of [-1,1]){
        const X=x+s*.334,n=[s,0,0];
        // Recessed axle, rubber tread and moulded hub.
        const rim=(i,r,d)=>[x+s*d,.139+r*Math.sin(i*Math.PI/6),z-.279+r*Math.cos(i*Math.PI/6)];
        for(let i=0;i<12;i++){
          draw.polygon(k.shadow,[rim(i,.139,.3),rim(i,.139,.39),rim(i+1,.139,.39),rim(i+1,.139,.3)],
            [0,Math.sin(i*Math.PI/6),Math.cos(i*Math.PI/6)],.56);
        }
        for(const [m,r,d] of [[k.iron,.139,.39],[green,.085,.392],[k.pipe,.033,.394]])
          draw.polygon(m,Array.from({length:12},(_,i)=>rim(i,r,d)),n);
        for(const i of [-1,0,1])cub(green,x+s*.355,.265,z+i*.189,.026,.758,.04,1.32);
        for(const y of [.22,.98])cub(green,x+s*.356,y,z,.029,.049,.635,1.26);
        for(const t of [-1,1])cub(green,X,.114,z+.392*t,.051,.977,.041,1.2);
        cub(k.iron,X,1.127,z-.404,.149,.073,.153);
        cub(green,x+s*.236,.107,z+.39,.036,.931,.037,1.23);
        poster(3,x,.678,z+s*.391,.294,.557,s,0,1.12);
      }
    }
  }
  for(const [x,z] of [[16,81],[82,82],[42,16],[74,71]]){
    const name=z===16?'av. du Parc':z===71?'rue des Érables':'rue des Ormes';
    cub(k.iron,x,2.82,z,2.12,.376,.156);
    for(const s of [-1,1])sign(name,x,3.01,z+s*.081,2.08,.335,s===1?0:Math.PI,'#164535','#f5f2dd');
  }
  // A loose cluster on each side of the driveway. Leave the site sign
  // and both passage jambs clear. The remaining notices face the yard.
  for(const [i,x,y,s,a,w] of [[0,14.13,1.41,1,.06,.57],[1,14.81,1.28,1,-.12,.44],
    [2,23.65,1.48,1,.04,.39],[1,25.06,1.29,-1,-.07,.51],[2,11.25,1.39,-1,.14,.38]]){
    poster(i,x,y,49.9+.113*s,w,w*1.49,s,a);
    for(const edge of [-1,1])cub(k.pipe,x+s*w*(edge*.38-.64*a),y+w*(.64+edge*.38*a),
      49.9+.118*s,.029,.009,.012);
  }
}

function bridge({k,draw,cub,lamp,sign}){
  for(const s of [-1,1]){
    const front=s>0,z=front?50:44,at=(m,x,y,w,h,d=.11,offset=.016)=>cub(m,x,y,z+s*offset,w,h,d);
    at(k.iron,50,3.04,28.17,.145,.32);
    at(k.limestone,50,3.17,28.2,.24,.28);
    at(k.iron,50,6.53,28.23,.112,.42);
    at(k.limestone,50,6.648,28.21,.173,.328);
    at(k.iron,50,6.822,28.32,.091,.51);
    for(const x of front?[39,45,54]:[40,49]){
      const door=x===45;
      at(k.limestone,x+1.5,6.025,3.38,.215,.21);
      if(!door)at(k.limestone,x+1.5,4.225,3.29,.114,.293);
      for(const dx of [-.043,3.043]){
        at(k.cedar,x+dx,door?3.4:4.3,.105,door?2.65:1.72,.129);
        at(k.iron,x+dx,5.975,.179,.098,.17);
      }
      if(!door){
        at(k.wood,x+1.5,5.91,3,.115,.14);
        for(const dx of [.15,2.85])at(k.wood,x+dx,4.34,.308,1.56,.103);
      }
    }
    for(const x of [38,52.9]){
      at(k.iron,x,3.32,.106,3.27,.123,.117);
      for(const y of [3.5,5,6.3])at(k.pipe,x,y,.149,.055,.163,.117);
    }
    const center=front?50.63:47.05;
    at(k.iron,center,4.23,3.89,.834,.177,.12);
    sign('RUELLE VERTE',center,4.655,z+s*.215,3.77,.739,front?0:Math.PI);
  }
  for(const x of [36.45,39,42,45,48,51,53.5])cub(k.iron,x,2.95,47,.14,.18,6);
  for(const x of [38.5,46.5,52])lamp([x,2.74,47]);
  // From the north spawn, players face south with the yard on their right.
  for(const [x,z,yaw,text] of [[42.95,17.93,Math.PI,'A →'],[49.73,17.93,Math.PI,'← B'],
    [16.66,50.08,0,'A'],[30.7,80.07,0,'← A'],[57.97,80.07,0,'B →']]){
    const face=Math.cos(yaw);
    const height=z>50.1||z<18?3.15:1.544;
    cub(k.iron,x,height-.389,z,1.29,.77,.09);
    sign(text,x,height,z+face*.052,1.21,.704,yaw,'#943723','#ffefcb');
  }
  for(const [x,y,z,yaw] of [[47.7,1.55,72.7,0],[41.6,1.43,60.3,Math.PI],[66.6,1.43,62.3,Math.PI]]){
    // Only the south stair has a tall screen. The service exits use their rail.
    const Y=yaw ? .61 : y;
    cub(k.iron,x,Y-.246,z,2.05,.497,.129);
    sign('SOUS-SOL',x,Y,z+.07*Math.cos(yaw),1.97,.42,yaw);
  }
  // The wrought iron landings have solid bolted knee braces.
  for(const [x,z] of [[46.5,50],[86.4,44]]){
    for(const s of [-1,1]){
      const u=x+s*1.35;
      draw.beam(k.iron,[u,2.45,z+.035],[u,3.1,z+2.28],.096,.109);
      cub(k.iron,u,3.03,z+1.2,.11,.104,2.42);
    }
  }
}

// House service drops run between roof-mounted porcelain insulators. Keep
// even their lowest sag above the gallery, the bridge and every playable rail.
function serviceDrops({draw,cub,k,lampSites,note}){
  const routes=[
    [[42.9,10.6,26.1],[54.4,9.7,33.8],[54.8,10.2,59.2]],
    [[36.25,9.7,67.2],[53.98,10.4,77.2]],
    [[63.42,6.88,56.8],[83.8,10.6,57.3],[84.1,10.6,73]],
    [[13.25,10.6,54.8],[28.71,9.7,58.8]]
  ];
  for(const route of routes){
    for(const [i,[x,y,z]] of route.entries()){
      cub(k.iron,x,y,z,.116,1.48,.116);
      cub(k.darkStone,x,y,z,.348,.213,.348);
      cub(k.iron,x,y+1.31,z,.145,.071,1.16);
      for(const s of [-1,1])cub(k.marble,x,y+1.38,z+s*.42,.09,.147,.114);
      if(!i)continue;
      const [a,b,c]=route[i-1];
      for(const s of [-1,1]){
        const at=t=>[a+t*(x-a),b+t*(y-b)+1.5-(3.6+.52*s)*t*(1-t),c+t*(z-c)+s*.42];
        for(let j=0;j<15;j++)draw.beam(k.iron,at(j/15),at((j+1)/15),.022);
      }
      note('service-drop');
    }
  }
  // Hooded downlights on the mural, with their conduit and folded coping.
  for(const [y,w,h,d,m] of [[6.28,.16,.22,8,k.iron],[6.46,.25,.135,8.13,k.limestone],
    [6.594,.31,.08,8.21,k.iron]])cub(m,64.2,y,54,w,h,d);
  for(const z of [51.68,56.32]){
    cub(k.iron,64.47,6.18,z,.61,.05,.05);
    cub(k.iron,64.78,6.03,z,.094,.185,.094);
    cub(k.shutter,64.78,5.963,z,.27,.154,.82);
    cub(k.lantern,64.78,5.93,z,.206,.049,.71);
    lampSites.push({x:64.87,y:5.71,z,power:.69,color:0xffdbb5});
  }
  // Outward-facing luminaires on the blind faces of the underpass.
  for(const [x,z,s] of [[36.2,46.5,1],[53.8,47.6,-1],[53.8,55.57,-1]]){
    const y=x<40?1.91:2.33;
    cub(k.iron,x+s*.039,y,z,.105,.328,.583);
    cub(k.lantern,x+s*.105,y+.048,z,.109,.213,.488);
    for(const u of [-.147,0,.147])cub(k.iron,x+s*.161,y+.041,z+u,.027,.237,.021);
    lampSites.push({x:x+s*.33,y:y+.054,z,power:.61,color:0xffda9d});
  }
}

export function street(api){
  const {stripe,poster}=streetPrint(api);
  markings(api,stripe);municipal(api,poster);bridge(api);
  serviceDrops(api);
}
