
// Silhouette beyond the trails. Each buttress rises from the surveyed rim,
// and the last course carries a broken cornice. No caps over the river pass.
function whiteoutSkyline(layout,kit,draw) {
  const {face}=draw,trees=[];
  const hash=(a,b)=>{
    const h=Math.sin(a*138.47+b*84.33)*31554.295;
    return h-Math.floor(h);
  };
  let crags=0;
  for(let side=0;side<4;side++){
    const at=(s,h,t)=>side===0?[t,h,s]:side===1?[100-t,h,s]:side===2?[s,h,t]:[s,h,100-t];
    const ground=(s,t)=>{const [x,,z]=at(s,0,t);return layout.groundAt(x,z);};
    for(let i=0;i<42;i++){
      const s=2.8+i*2.29+hash(side,i),key=side*100+i;
      if(side>=2 && Math.abs(s-53)<(side===2?15:21))continue;
      const base=ground(s,1.35);
      if(base<8.3||Math.sin(s*.29+side*2.1)+hash(key,11)<.14)continue;
      const h=1.3+3.3*hash(key,86)+6.2*Math.sin(.22*s+side)**4;
      const lean=4.2*(hash(key,214)-.5),w=2.4+hash(key,374)*2.51;
      const rot=hash(key,77)*2.83;
      const corners=Array.from({length:8},(_,j)=>{
        const a=rot+j*Math.PI/4,k=.82+.37*hash(j,key);
        return [k*Math.cos(a),k*Math.sin(a)];
      });
      let last;
      for(const [row,f,r,out] of [[0,-1.36,1.21,1.48],[1,-.31,1.12,1.25],
        [2,-.23,.95,1.1],[3,.37,.86,.7],[4,.42,.72,.57],[5,.94,.54,.24],[6,1,.45,.19]]){
        const loop=corners.map(([u,v],j)=>{
          const t=out+r*(v*1.63+.41*hash(key+j,row));
          const x=s+w*r*u+lean*f+.45*(hash(row+j,key)-.5);
          const y=base+h*f+w*(u*(hash(key,9)-.5)+v*.15+hash(j,key)*.38);
          return at(x,row===0?Math.min(y,ground(x,Math.max(0,t))-1):y,t);
        });
        if(last)for(let j=0;j<8;j++){
          const k=(j+1)%8,n=at(corners[j][0],.07,corners[j][1]),origin=at(0,0,0);
          const norm=n.map((v,k)=>v-origin[k]);
          const cover=row===6||((row===2||row===4)&&hash(j,key+row)>.69);
          const mat=cover?kit.snow:kit.canyonGranite;
          face(mat,[last[j],last[k],loop[k]],norm);
          face(mat,[last[j],loop[k],loop[j]],norm);
        }
        last=loop;
      }
      face(kit.snow,last,[0,1,0]);
      crags++;
    }
    // Small firs only on the high benches, away from the existing tree hulls.
    for(let i=0;i<130;i++){
      const s=4+92*hash(i,side+48),t=2.7+2.45*hash(i,side+10);
      if(side>=2&&Math.abs(s-53)<18||Math.cos(s*.39+side)<-.35)continue;
      const y=ground(s,t),[x,,z]=at(s,y,t);
      if(y<9.7||Math.abs(y-ground(s,t+.5))>1.37||Math.abs(ground(s+.43,t)-y)>.83)continue;
      if(trees.some(v=>Math.hypot(x-v.x,z-v.z)<1.42))continue;
      trees.push({x,y:y-.35,z,h:2.3+3.6*hash(i,side+93),angle:6.28*hash(i,side+143),v:1});
    }
  }
  return {crags,trees};
}

// Details follow the existing cable sag and the grade of every plank.
// Floor and rope collision remain the survey's independent, continuous mesh.
function whiteoutBridge(layout,kit,draw) {
  const {box,beam,lathe}=draw,d=layout.bridgeAt;
  const steel=kit.charcoal,bronze=kit.bronze,red=kit.red;
  for(const side of [-1,1]){
    const z=40+side*1.77;
    for(let i=0;i<=14;i++){
      const x=34+i*2.5,y=d(x),high=y+1.12+2.2*(i/7-1)**2;
      for(const h of [high,y+1.04,y+.46]){
        const r=h===high?.092:.055;
        box(steel,x-.064,h-r,z-r,x+.064,h+r,z+r);
        beam(bronze,[x,h,z-side*r],[x,h,z-side*(r+.025)],.034,.034,6);
      }
      if(i%2===0){
        for(const h of [.05,.85]){
          box(steel,x-.094,y+h,z-.102,x+.094,y+h+.089,z+.102);
          beam(bronze,[x,y+h+.045,z-side*.09],[x,y+h+.045,z-side*.12],.028,.028,6);
        }
        box(red,x-.09,y+.65,z-.092,x+.09,y+.79,z+.092);
        box(kit.snow,x-.092,y+1.11,z-.101,x+.092,y+1.14,z+.101);
      }
      if(i<14){
        const xb=x+2.5,yb=d(xb);
        beam(steel,[x,y-.26,z],[xb,yb-.26,z-side*3.54],.035,.035,5);
        beam(steel,[x,y-.26,z],[xb,yb-.26,z],.063,.068,5);
        for(let k=0;k<5;k++){
          const a=x+.26+k*.5,j=side*1.36+40;
          lathe(steel,a,d(a)+.002,j,[[0,.046],[.013,.039]],6);
        }
      }
    }
    for(const x of [34,69]){
      const y=d(x),dir=x===34?1:-1;
      box(steel,x-.196,y-.12,z-.20,x+.196,y+.38,z+.20);
      for(const v of [.42,.58,2.63,3.15])box(red,x-.176,y+v,z-.178,x+.176,y+v+.103,z+.178);
      lathe(steel,x,7.45,z,[[0,.243],[.09,.243],[.12,.16]],8);
      lathe(kit.snow,x,7.56,z,[[0,.19],[.06,.12]],8);
      // Electrical junction and a small hooded lamp on the inner face.
      const a=x-dir*.19;
      beam(steel,[a,6.74,z],[a-dir*.28,6.74,z],.044);
      lathe(steel,a-dir*.28,6.65,z,[[0,.16],[.1,.08]],10);
      lathe(kit.lamplight,a-dir*.28,6.46,z,[[0,.065],[.19,.089]],8);
      lathe(steel,a-dir*.28,6.41,z,[[0,.091],[.05,.1]],8);
      for(const k of [-1,1])beam(steel,[a-dir*.28,6.43,z+k*.09],[a-dir*.28,6.66,z+k*.09],.011);
    }
  }
}

export { whiteoutBridge, whiteoutSkyline };
