import {streetPrint} from '../ruelle/street-print.js';
import {shrine} from './shrine.js';
import {upperPrint,shopPrint} from './street-print.js';
import {dressBay,streetEntrances} from './shopfronts.js';

const neon={amber:0xff9f44,pink:0xff2887,cyan:0x2cdfff,mint:0x34ffac,white:0xceeeff};
const tenants=[
  ['@bowl/一番亭/RAMEN','amber',2],['横丁タクシー','cyan',5],['@tea/星空/COFFEE','pink',6],
  ['お好み焼き','amber',1],['レコード','pink',4],['@fish/海の幸/SUSHI','cyan',2],
  ['ホテル新月','pink',5],['@leaf/みどり薬局/PHARMACY','mint',7],['夜間書店','white',4],
  ['ライム','mint',3],['@bowl/金の麺/SOBA','cyan',2],['写真館','amber',5],['ブルームーン','pink',0],
];
const blades=[['喫茶つばめ','amber'],['スナック','pink'],['本と珈琲','cyan'],['ラーメン','amber'],
  ['カラオケ','cyan'],['夜市横丁','pink'],['焼き鳥','amber'],['旅館','cyan'],['クラブ夜空','pink']];

function lanterns({draw,kit:k,lamps,glow},chart){
  // Two prints around the circumference. A wide shoulder softens into the
  // lacquered cap at either end, with the wire above grounded on a bracket.
  return function lantern(x,y,z,size,pattern,angle=0,power=.49){
    const half=.31*size,r=.207*size;
    const uv=(u,v)=>chart.point(512*pattern+3+u*506,1027+(1-v)*250);
    const rings=[[0,.5],[.14,.9],[.36,1],[.64,1],[.86,.9],[1,.5]];
    for(let i=0;i<10;i++){
      const at=(j,[v,w])=>[x+r*w*Math.sin(angle+j*Math.PI/5),y+half*(v*2-1),z+r*w*Math.cos(angle+j*Math.PI/5)];
      const dir=[Math.sin(angle+(i+.5)*Math.PI/5),0,Math.cos(angle+(i+.5)*Math.PI/5)];
      const u=(i%5)/5;
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],b=rings[j];
        draw.polygon(chart.paper,[at(i,a),at(i+1,a),at(i+1,b),at(i,b)],dir,1,
          [uv(u,a[0]),uv(u+.2,a[0]),uv(u+.2,b[0]),uv(u,b[0])]);
      }
    }
    for(const s of [-1,1]){
      const h=y+s*half;
      draw.box(k.iron,[x-r*.56,h-.033,z-r*.56],[x+r*.56,h+.033,z+r*.56]);
    }
    const tint=pattern===1?0xffb255:0xff5f29;
    glow(x,y,z,tint,size*1.55);
    if(power)lamps.push([x,y,z,tint,power,6.4]);
  };
}

// A local façade frame. Positive u always reads left-to-right from the road.
// One continuous kickplate remains exposed below the shop sill and shutter.
function frame({a,b,depth,inward}){
  const [nx,,nz]=inward,length=Math.hypot(b[0]-a[0],b[2]-a[2]);
  const [x,y,z]=nz-nx>0?a:b;
  const p=(u,h,d=0)=>[x+u*nz+(d+.5*depth)*nx,y+h,z-u*nx+(d+.5*depth)*nz];
  function box(batch,m,u,h,d,w,H,D,tone=1){
    const [X,Y,Z]=p(u,h,d),rx=(nx?D:w)*.5,rz=(nx?w:D)*.5;
    batch.box(m,[X-rx,Y,Z-rz],[X+rx,Y+H,Z+rz],tone);
  }
  function panel(batch,m,u,h,d,w,H,uv,shade=1){
    const l=u-w/2,r=u+w/2;
    batch.polygon(m,[p(l,h,d),p(r,h,d),p(r,h+H,d),p(l,h+H,d)],inward,shade,uv);
  }
  return {length,p,box,panel,nx,nz};
}
const whole=[[0,0],[1,0],[1,1],[0,1]];

function shops(ctx,chart,apartments,lantern,random){
  const {draw,high,kit:k,layout,sign,glow,lamps}=ctx;
  const screens=['kitchen','snack','deliveries'];
  let number=0;
  function shopWall(wall,twoSided=false){
    const facade=frame(wall),{length,p,box,panel,nx,nz}=facade;
    const {height,id}=wall;
    const street=(...args)=>box(draw,...args),upper=(...args)=>box(high,...args);
    const alley=wall.zone==='west_izakaya_backstreet';
    const shrine=wall.zone==='spawn_spec_ops_shrine_alley'||wall.zone==='north_torii_connector';
    const arch=id.startsWith('north-')||id.startsWith('crosswalk-z');
    const bays=Math.max(1,Math.round(length/(alley?5.1:5.9))),bay=length/bays;
    for(let i=0;i<bays;i++,number++){
      const u=(i+.5)*bay,front=bay-.19,l=u-front/2,r=u+front/2;
      const old=alley||shrine&&number%3!==2;
      const index=(number+Math.floor(number/4))%4;
      const closed=number%7===4&&!twoSided;
      const [label,tone,tenant]=tenants[(number*7+3)%tenants.length];
      const frameMat=old?k.wood:k.iron,sill=closed?.36:.68;
      street(old?k.wood:k.steel,u,.35,.016,front,2.69,.03,old?.47:.44);
      const display=old&&number%3!==1?[0,1,2,1][index]:tenant;
      const door=closed||twoSided?0:Math.min(1.3,front*.26);
      const windowL=l+door;
      const chartY=(display>>1)*512+(display>3?1024:0);
      panel(draw,closed?chart.print:chart.glass,u+door*.5,sill,.042,front-door-.06,2.58-sill,closed?
        chart.uv(512,1792,512,256):chart.uv(display%2*1024,chartY,1024,512),.55);
      // Real mullions cast shadows across the print and polished sill.
      for(const t of [l,r])street(frameMat,t,.35,.062,.141,2.74,.126,.8);
      for(const y of [.35,sill,2.53])street(frameMat,u,y,.064,front,.081,.115,.62);
      if(!closed){
        const n=old?5:3;
        for(let j=1;j<n;j++)street(frameMat,windowL+(front-door)*j/n,sill,.068,.063,2.56-sill,.087,.55);
        street(frameMat,u,2.11,.072,front,.061,.091,.68);
        if(door){
          const center=l+door*.5;
          street(frameMat,windowL,.35,.08,.093,2.22,.105,.6);
          street(frameMat,center,.36,.068,door-.14,1.77,.089,.45);
          panel(draw,chart.print,center,.9,.119,door-.24,1.16,chart.uv(1152,1792,256,256),.75);
          street(k.chrome,windowL-.145,.94,.147,.034,.49,.051);
        }
        lamps.push([...p(u,1.68,.39),old?0xffaf56:0x8dcffe,old?.37:.53,6.7]);
      }
      if(old&&!closed){
        const start=l+front*.09;
        for(let j=0;j<4;j++){
          const center=start+front*.069*(j+.5);
          panel(draw,chart.print,center,1.71+.018*Math.sin(j),.149,front*.069-.014,.764,chart.uv(index*512+j*128,1280,128,256));
        }
        street(k.wood,start+front*.138,2.47,.148,front*.3,.061,.052);
      }
      const awningWidth=front-.22;
      const [X,,Z]=p(u,0,.8);
      const nearTorii=Math.abs(Z-16)<1.5&&Math.abs(X-59)<4;
      const span=id.startsWith('crosswalk-z')?.21:twoSided?.46:arch||nearTorii?.59:old?.93:1.05+random()*.38;
      const l0=u-awningWidth/2,r0=u+awningWidth/2;
      const roof=[p(l0,3.07),p(r0,3.07),p(r0,2.72,span),p(l0,2.72,span)];
      const canvas=old?k.iron:[k.red,k.green,k.canvas,k.steel][index];
      layout.rainFaces.push(roof);
      draw.polygon(canvas,roof,[0,1,0]);
      if(canvas===k.iron)draw.polygon(k.wood,roof,[0,-1,0],.58);
      street(canvas,u,2.57,span,awningWidth,.16,.059);
      street(old?k.wood:k.chrome,u,2.53,span,awningWidth,.052,.064);
      for(const t of [l0+.04,r0-.04]){
        draw.beam(frameMat,p(t,3.03,.06),p(t,2.678,span),.063);
        draw.beam(frameMat,p(t,2.26,.076),p(t,2.647,span),.045);
      }
      if(old){
        for(let j=0;j<=12;j++){
          const t=l0+(r0-l0)*j/12;
          draw.beam(k.steel,p(t,3.081),p(t,2.737,span),.041,.045);
        }
        if(!twoSided){
          const count=number%3===0?5:2;
          for(let j=0;j<count;j++){
            const t=l0+(r0-l0)*(count===2?(j?.8:.51):(.11+.195*j));
            const pos=p(t,2.36,span+.116);
            draw.beam(k.iron,p(t,2.67,span),p(t,2.67,span+.116),.036);
            lantern(...pos,.91,(index+j)%4,nx?0:Math.PI/2,.32);
          }
        }
      }else street(k.white,u,2.62,span*.55,front*.65,.041,.092);
      const fascia=twoSided?.59:.99,top=twoSided?2.8:3.09;
      const width=Math.min(front*.88,fascia*(twoSided?4.8:3.38));
      street(frameMat,u,top-.054,.132,width+.11,fascia+.107,.253);
      if(old&&number%3!==1){
        panel(draw,chart.print,u,top,.263,width,fascia,chart.uv(index*512,1536,512,256));
        lamps.push([...p(u,top+.12,.71),neon.amber,1.04,9]);
        street(k.amber,u,top+fascia-.031,.276,width,.026,.067);
      }else{
        panel(draw,sign(label,tone),u,top,.263,width,fascia,whole);
        lamps.push([...p(u,top+.29,.68),neon[tone],1.52,9.34]);
        glow(...p(u,top+.44,.38),neon[tone],width*.83);
      }
      const house=old&&number%4!==2;
      const start=house?6.86:4.24;
      const levels=Math.max(1,Math.round((height-start)/3.15));
      const balcony=!arch&&number%3!==0;
      const condenser=balcony&&levels>1&&number%2===1;
      dressBay(ctx,facade,{u,front,l,r,number,old,closed,door,span,twoSided,alley,index,
        start,levels,height,display,balcony,condenser});
      if(twoSided)continue;
      // Long timber shop houses stand between the taller rental blocks.
      if(house){
        upper(k.wood,u,4.15,.024,bay-.023,2.73,.046,.62);
        panel(high,chart.glass,u,4.71,.058,bay*.83,1.66,chart.uv(1024,0,1024,512),.78);
        for(let j=0;j<=9;j++)upper(k.wood,u+bay*.83*(j/9-.5),4.61,.114,.067,1.93,.142,.7);
        for(const h of [4.58,5.94,6.34])upper(k.wood,u,h,.109,bay*.89,.094,.157);
        const eave=[p(l,6.82),p(r,6.82),p(r,6.41,.97),p(l,6.41,.97)];
        layout.rainFaces.push(eave);
        high.polygon(k.iron,eave,[0,1,0]);high.polygon(k.wood,eave,[0,-1,0]);
        upper(k.steel,u,6.32,.98,front,.14,.145);
        for(let j=0;j<14;j++){
          const t=l+(j+.5)*front/14;
          high.beam(k.iron,p(t,6.83),p(t,6.42,.99),.095,.11);
        }
      }
      const x=(random()*8|0)/8,y=(random()*4|0)/4;
      panel(high,apartments,u,start,.013,bay,height-start,[[x,y],[x+.25,y],[x+.25,y+levels/4],[x,y+levels/4]],.65+random()*.37);
      upper(k.stone,l,4.15,.036,.125,height-4.15,.17,.86);
      for(let j=0;j<levels;j++){
        const level=start+(height-start)*j/levels;
        upper(k.concrete,u,level,.073,bay,.13,.175,.85);
      }
      upper(k.steel,r-.07,.35,.092,.076,height-.35,.078,.83);
      if(condenser){
        const v=r-.69,h=start+.23;
        upper(k.steel,v,h,.252,.971,.61,.45);
        panel(high,chart.print,v,h+.02,.48,.928,.563,chart.uv(0,1792,512,256));
        high.beam(k.iron,p(v+.48,h+.29,.14),p(r-.07,h+.29,.14),.064);
      }
      if(!arch&&!nearTorii&&number%2===1){
        const [label,tone]=blades[Math.floor(number/2)%blades.length],sheet=sign(label,tone,true);
        const t=l+.48,h=4.5+random()*1.05,w=1.34,H=w*(2.61+random()*.59);
        const projection=house?1.82:1.28;
        for(const level of [h+.31,h+H-.31])upper(k.iron,t,level,projection*.5,.152,.145,projection);
        upper(k.iron,t,h-.07,projection,.213,H+.14,w+.148);
        upper(k[tone],t,h,projection+w/2+.08,.154,H,.025);
        for(const s of [-1,1]){
          const left=projection+s*w/2,right=projection-s*w/2;
          const point=(q,v)=>p(t+.115*s,v,q);
          high.polygon(sheet,[point(left,h),point(right,h),point(right,h+H),point(left,h+H)],[s*nz,0,-s*nx],1,whole);
          glow(...point(projection,h+H*.48),neon[tone],3.65);
        }
        lamps.push([...p(t,h+.39,projection+.08),neon[tone],2.47,11.6]);
      }
    }
  }
  for(const wall of layout.walls){
    if(wall.kind==='shop')shopWall(wall);
    else if(screens.includes(wall.id))for(const s of [-1,1]){
      const inward=wall.a[0]===wall.b[0]?[s,0,0]:[0,0,s];
      shopWall({...wall,inward},true);
    }
  }
}

// Building masses sit behind the shop walls. Their secondary walls, lift
// towers, radio aerials and staggered roofs are visible from the fire stairs.
function city({high,kit:k},apartments,random){
  function block(x,z,w,d,h,base=-1){
    const col=(m,X,Z,W,D,y,v)=>high.box(m,[X-W/2,y,Z-D/2],[X+W/2,y+v,Z+D/2]);
    const shade=.48+random()*.36;
    for(const s of [-1,1])for(const side of [false,true]){
      const p=(u,y)=>side?[x+s*w/2,y,z+u*d]:[x+u*w,y,z+s*d/2];
      const a=(random()*8|0)/8,b=(random()*4|0)/4;
      const end=a+Math.max(1,Math.round((side?d:w)/3))/8,rise=b+Math.round((h-base)/3.14)/4;
      high.polygon(apartments,[p(-.5,base),p(.5,base),p(.5,h),p(-.5,h)],side?[s,0,0]:[0,0,s],shade,
        [[a,b],[end,b],[end,rise],[a,rise]]);
    }
    col(k.concrete,x,z,w+.142,d+.142,h-.04,.28);
    col(k.stone,x-w*.19,z+d*.19,w*.48,d*.34,h+.23,1.89);
    const height=2.4+random()*4.6;
    const a=x-w*.21,b=z+d*.12;
    col(k.steel,a,b,.106,.106,h+2.1,height);
    for(let j=0;j<3;j++)col(k.iron,a,b,1.26-j*.19,.072,h+2.12+height-.27*j,.064);
    if(h>34)col(k.pink,a,b,.226,.223,h+2.14+height,.26);
    col(k.steel,x+w*.23,z-d*.19,w*.24,d*.25,h+.24,.98);
    for(let i=0;i<5;i++)col(k.iron,x+w*.23,z-d*(.09+.05*i),w*.24,d*.025,h+1.22,.035);
  }
  // Infill lots around the cutaway entrances. Leave the subway void, the
  // karaoke stair roof, the arcade exterior stair and the shrine garden clear.
  for(const lot of [[6,58,11.41,32,14.24],[6,83,11.3,17,19.3],[17,90,9.3,11,12.3],
    [32,60,11.28,43,18.8],[42,74.9,5.76,15.6,15.8],[64.4,71,16.21,25,17.7,.72],
    [65,48,8.8,16,18.2],[63,36,5.4,7.39,18.4],[43,27,5.4,9.42,18.28],[53.2,27,4.89,9.38,15.42],
    [29,8,16.92,15,18.91],[65,7.4,17,8,17.56],[85,6,17,10,15.5],
    [87,90,17.21,11,18.6],[24,102,18,11,15.95],[41,102,15,11,18.1],[56,102,14,11,17.15],
    [72,102,16,11,22.01]])block(...lot);
  for(const side of [true,false])for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const u=-34+18*i,v=50+s*(72+random()*11);
      block(side?u:v,side?v:u,13+random()*4,13+random()*4,23+3.13*Math.floor(random()*11));
    }
  }
}

function catenary({draw,kit:k},lantern){
  const {beam}=draw;
  for(const [j,z] of [45.87,51.22,58.73,66.9,74.56,80.4].entries()){
    const lean=j%2?.84:-.71;
    const at=(t,h=0,offset=0)=>[12.16+t*13.68,5.19-4.94*t*(1-t)+h,z+t*lean+offset];
    for(let i=0;i<12;i++){
      beam(k.rubber,at(i/12),at((i+1)/12),.033);
      const t=(i+.5)/12;
      beam(k.iron,at(t),at(t,-.157),.018);
      lantern(...at(t,-.452),.94,(j+i)%5===0?1:2,Math.PI/2,i%2?.51:0);
    }
    if(j%2===1)for(let i=0;i<8;i++)for(const d of [-.18,.18])
      beam(k.iron,at(i/8,2.8,d),at((i+1)/8,2.8,d),.031);
  }
}

function roadwork(ctx){
  const {stripe}=streetPrint(ctx),{draw,kit:k,place,lamps,glow,cuboid:c}=ctx;
  // Markings use Ruelle's worn and chipped crossing paint, rotated with
  // the lane. Leave the bridge and both subway stair mouths unpainted.
  for(const [x,z,count,along] of [[26.66,89.9,10,false],[50.61,89.86,10,false],[73.22,89.8,10,false],
    [42.88,36.4,6,false],[51.12,48.4,7,true],[48.15,33.45,5,true],[48.2,18.9,6,false],[19.3,79,8,true]]){
    for(let n=0;n<count;n++){
      const t=(n-(count-1)*.5)*.78;
      stripe(x+(along?t:0),z+(along?0:t),along?.414:3.12,along?3.12:.414);
    }
  }
  for(const x of [31.8,36.2,40.6,45,55.9,60.3,64.7,69.1])stripe(x,90,2.35,.147);
  for(const z of [84.9,87.83,92.16,95.08])for(const x of [32.4,38.45,44.5,56.65,62.7,68.75])stripe(x,z,6.025,.102,true);
  for(const z of [86.36,93.62])for(const x of [29.4,35.5,41.52,47.5,53.64,59.73,65.71,71.74])stripe(x,z,.13,2.79);
  for(const x of [13.4,24.6])for(let j=0;j<8;j++)stripe(x,45.36+j*5.02,.128,4.89,true);
  for(const [x,z] of [[21.5,80.5],[16,64.3],[22.5,50.6],[47.82,42.8],[51.9,16.1],[65.2,89],[40.5,91.3]])
    place('round-manhole-cover',x,-.022,z,.11*x,[.9,.057,.9]);
  for(const [x,z,side] of [[40.7,84.98,0],[47.3,94.93,0],[66.93,94.92,0],
    [12.9,49,1],[25.1,63,1],[12.9,78,1],[40.7,44.25,1],[55.1,10,1]]){
    // Set the channel above the two-centimetre edging, with the slots
    // open to a dark trough instead of the pale stones underneath.
    const grate=(m,u,y,w,h,d,tone=1)=>c(m,x+(side?0:u),y,z+(side?u:0),side?d:w,h,side?w:d,tone);
    grate(k.iron,0,0,1.17,.027,.47,.59);
    grate(k.rubber,0,.027,1.11,.002,.409,.31);
    for(let i=-6;i<=6;i++)grate(k.steel,.086*i,.029,.037,.005,.415,.63);
    ctx.inventory['storm-drain-grate']=(ctx.inventory['storm-drain-grate']||0)+1;
  }
  // Utility poles flush with the walls carry the lamps and city cabling.
  const poles=[[22.27,87.04,1,0],[77.72,92,-1,0],[30.74,95.71,0,-1],[53.79,95.71,0,-1],
    [39.87,84.29,0,1],[66.9,84.29,0,1],[38.29,14.45,1,0],[55.7,9.48,-1,0],[40.3,44.1,1,0],
    [59.71,37.5,-1,0],[65.71,29,-1,0]];
  const insulators=[];
  for(const [x,z,nx,nz] of poles){
    const at=(u,h,d)=>[x+nx*u+nz*d,h,z+nz*u-nx*d];
    c(k.iron,x,0,z,.163,6.29,.163);c(k.steel,x,.022,z,.235,.82,.235);
    for(let i=0;i<4;i++)c(k.yellow,x,.74+i*.13,z,.244,.056,.244);
    insulators.push([at(.12,6.272,-.65),at(.12,6.272,.65)]);
    for(const a of [1,-1]){
      draw.beam(k.iron,at(.12,6,a*.71),at(.12,6,0),.083);
      draw.beam(k.steel,at(.12,5.94,a*.65),at(.12,6.31,a*.65),.056);
    }
    draw.beam(k.steel,at(0,4.13,0),at(2.08,4.88,0),.091);
    draw.beam(k.iron,at(0,3.67,0),at(1.12,4.52,0),.083);
    draw.beam(k.iron,at(1.8,4.9,0),at(2.79,4.9,0),.43,.159);
    draw.beam(k.white,at(1.88,4.8,0),at(2.67,4.8,0),.34,.071);
    lamps.push([...at(2.26,4.66,0),0xbfeaff,2.14,11.4]);
    glow(...at(2.26,4.68,0),0xbfeaff,2.35);
  }
  for(const [i,j] of [[0,2],[2,4],[4,3],[3,5],[5,1],[6,7]]){
    for(let side=0;side<2;side++){
      const [x,h,z]=insulators[i][side],[X,,Z]=insulators[j][side];
      const cable=t=>[x+t*(X-x),h-(2.63+.5*side)*t*(1-t),z+t*(Z-z)];
      for(let n=0;n<12;n++)draw.beam(k.rubber,cable(n/12),cable((n+1)/12),.028);
    }
  }
}

export function dressStreets(ctx){
  let state=81948;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const chart=shopPrint(ctx.T,random),apartments=upperPrint(ctx.T,random);
  const lantern=lanterns(ctx,chart);
  city(ctx,apartments,random);
  shrine(ctx,chart);
  shops(ctx,chart,apartments,lantern,random);
  catenary(ctx,lantern);
  roadwork(ctx);
  streetEntrances(ctx);
}
