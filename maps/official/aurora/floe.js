import { chasmMountainRelief, chasmTriplanarReliefShader } from '../../shared/chasm-environment.js';

// Wind-packed snow and blue ice. Clamp the shelf to the actual surveyed
// floor planes. The extra rail/sidewall lines let the drifts rise again on
// the far side of a buried corridor without breaching its interior.
function iceShelf(layout,sea,positions,indices) {
  const xs=new Set([-24,116]),zs=new Set([-11,110]),grades=[];
  for(const {kind,id,top,material} of layout.slabs) {
    if(kind!=='floor'||id==='span')continue;
    const [[x,y,z],b,[X,,Z],d]=top;
    const underground=material==='pipe'||material==='tunnel';
    xs.add(x);xs.add(X);zs.add(z);zs.add(Z);
    if(underground) {
      xs.add(x-.29);xs.add(X+.29);zs.add(z-.29);zs.add(Z+.29);
    }
    grades.push({x,z,X,Z,y,underground,sx:(d[1]-y)/(X-x),sz:(b[1]-y)/(Z-z)});
  }
  function refine(lines){
    const ordered=[...lines].sort((a,b)=>a-b),grid=[ordered[0]];
    for(let i=1;i<ordered.length;i++){
      const a=ordered[i-1],b=ordered[i],n=Math.ceil((b-a)/.89);
      for(let j=1;j<n;j++)grid.push(a+(b-a)*j/n);
      grid.push(b);
    }
    return grid;
  }
  const columns=refine(xs),rows=refine(zs);
  const {sin,cos,max,min,abs}=Math;
  const mound=(x,z,a,b)=>Math.exp(-((x/a)**2+(z/b)**2));
  function elevation(x,z) {
    const wave=sin(.67*x+.29*z)+.7*cos(.92*z-.46*x)+.33*sin(1.83*x+1.31*z);
    const fracture=abs(sin(1.4*x+.32*z+.95*wave));
    const rock=sin(.26*x+.31*z)+.58*cos(.58*z-.34*x)-.54*fracture;
    const left=x+14+4.6*cos(.22*z);
    const right=96-x+4.5*cos(.125*z)+3.9*sin(.052*z);
    const front=104-z+5*cos(.107*x)+.19*(62-x);
    const rear=z+3+3.75*sin(.16*x);
    const coast=min(left,right,front,rear,22+.34*x+.48*(89-z),131-.63*x-z)+.98*wave;
    // Two sliced-out blue crevasses between the garage and the east hall.
    const crack=(cx,cz,angle,width,depth)=>{
      const s=x-cx+(z-cz)*angle+.61*wave;
      const depthMask=mound(s,z-cz,width,depth);
      return -7.9*Math.min(1,depthMask**2*1.73);
    };
    // Wind-carved chutes between tilted blocks of pressure ice. Taper the
    // cuts into the low snow so they don't corrugate the playable edges.
    const channel=abs(sin(.61*x+.27*z+.42*wave));
    const split=1.18*(.94-channel)-1.36*(1-channel)**5-.58*fracture;
    let h=.57+.26*wave+.40*rock;
    h+=mound(x+5,z-44,7,33)*(5.6+1.27*rock+.69*wave+1.7*split);
    h+=mound(x-8,z-98,15,11)*(4.9+1.46*rock+.78*wave+1.2*split);
    h+=mound(x-30,z-59,9,11)*(4.2+rock+.78*wave+1.15*split);
    h+=mound(x-62,z-55,9,8)*(3.9+rock+.5*wave+1.15*split);
    h+=mound(x-86,z-84,14,7)*(3.8+rock+.8*wave+1.24*split);
    h+=crack(70,52,.39,2.7,9)+crack(76,78,-.47,3.6,5.3);
    // The excavated corridor walls hold back the glacier. The air above
    // each entrance is kept clear by the adjacent exposed floor limit.
    let limit=50,backfill=-20;
    for(const c of grades){
      const a=max(c.x,min(c.X,x)),b=max(c.z,min(c.Z,z));
      const r=max(abs(x-a),abs(z-b));
      if(r>4)continue;
      const y=c.y+c.sx*(a-c.x)+c.sz*(b-c.z);
      if(r<1e-6)return y-.085;
      if(c.underground) {
        const cap=y+4.66+.21*wave;
        backfill=max(backfill,cap-.62*r);
        limit=min(limit,y+4.55+.35*r);
      } else limit=min(limit,y-.085+r*(.21+.15*r));
    }
    h=min(limit,max(h,backfill));
    // Freeze a ragged ledge around the base before the cliff drops into
    // the sea. Do not cut into the retaining walls beside the playable pad.
    return min(h,max(-10.7,coast*3.78-5.4+rock));
  }
  const hidden=[];
  for(let j=0;j<rows.length;j++)for(let i=0;i<columns.length;i++) {
    const x=columns[i],z=rows[j],y=elevation(x,z);
    const k=positions.length/3;
    positions.push(x,y,z);
    hidden.push(y<sea);
    if(!i||!j)continue;
    const a=k-1,b=k-columns.length,c=b-1;
    if(hidden[k]&&hidden[a]&&hidden[b]&&hidden[c])continue;
    const cx=(columns[i-1]+x)*.5,cz=(rows[j-1]+z)*.5;
    if(grades.some(r=>cx>r.x&&cx<r.X&&cz>r.z&&cz<r.Z))continue;
    if((j+i)%2)indices.push(c,a,k,c,k,b);
    else indices.push(a,k,b,b,c,a);
  }
}

// Scour the centre of the low utility roofs and roll a cornice over their
// edges. The cap follows each actual roof pitch. No slab crosses a stairwell.
function cornices(layout,positions,indices) {
  const {sin,cos,ceil}=Math;
  for(const {kind,id,top} of layout.slabs) {
    const [[x,y,z],,[X,Y,Z]]=top;
    const vent=id==='vent';
    if(!vent&&(kind!=='roof'||z<42))continue;
    const nx=ceil((X-x)*1.8),nz=ceil((Z-z)*1.8);
    const start=positions.length/3;
    const at=(i,j)=>start+j*(nx+1)+i;
    const height=b=>y+(Y-y)*(b-z)/(Z-z);
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const a=x+(X-x)*i/nx,b=z+(Z-z)*j/nz;
      const drift=.104*sin(1.84*a+.94*b)+.13*cos(.53*a-.84*b)+.03*sin(3.16*a+2.74*b);
      const frost=vent?.135+.38*drift:.37+drift+.052*sin(a-3.81*b);
      positions.push(a,height(b)+frost,b);
      if(i&&j)indices.push(at(i-1,j-1),at(i-1,j),at(i,j),at(i-1,j-1),at(i,j),at(i,j-1));
    }
    const edges=[
      [nz,-1,0,j=>at(0,j)],[nx,0,1,i=>at(i,nz)],
      [nz,1,0,j=>at(nx,nz-j)],[nx,0,-1,i=>at(nx-i,0)]
    ];
    for(const [n,dx,dz,edge] of edges){
      for(let j=0;j<=n;j++){
        const u=edge(j),a=positions[3*u],b=positions[3*u+2],base=height(b);
        const g=sin(3.91*a+2.61*b)+.4*cos(.8*a-1.3*b);
        const out=(vent?.075:.168)+.036*g;
        const v=positions.length/3;
        positions.push(a+dx*out,base+.08+.034*g,b+dz*out,a+dx*.01,base-.081-.045*g,b+dz*.01);
        if(!j)continue;
        const prev=edge(j-1);
        indices.push(prev,v-2,v,prev,v,u,v-2,v-1,v+1,v-2,v+1,v);
      }
      // Only the outside lips, well above the garage and trench openings.
      if(!dz||vent||!(dz>0&&[76,84].includes(Z)||dz<0&&z===61))continue;
      for(let i=0;i<n*6;i++) {
        const t=(i+.5)/(n*6),b=dz>0?Z:z;
        const a=x+(X-x)*t+.027*sin(i*56);
        const h=.16+.23*cos(a*.91)**4+.17*sin(i*41.45);
        if(h<.135)continue;
        const k=positions.length/3,r=.018+.035*h;
        const tip=height(b)-h;
        positions.push(a,tip,b+dz*.079);
        for(let s=0;s<5;s++){
          const turn=s*2*Math.PI/5;
          positions.push(a+r*cos(turn),height(b)+.044,b+dz*.082+r*sin(turn));
          indices.push(k,k+1+s,k+1+(s+1)%5);
        }
      }
    }
  }
}

function driftIce(sea,positions,indices) {
  let seed=78272;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // Calved slabs cluster along opposing sides of the fjord.
  for(let j=0;j<162;j++){
    const angle=random()*Math.PI*2,r=67+71*random();
    const x=50+r*Math.cos(angle),z=50+r*Math.sin(angle);
    if(x>-22&&x<109&&z>-4&&z<112)continue;
    const major=1.1+10*random()**2,minor=major*(.43+.42*random());
    const n=6+Math.floor(4*random()),shape=Array.from({length:n},()=>.68+.52*random());
    const yaw=random()*Math.PI,s=Math.sin(yaw),c=Math.cos(yaw);
    const h=.11+.12*major*random(),bank=.064*random();
    for(const [ring,radius,y] of [[0,1.07,-.4],[1,.99,h],[2,.91,h+.18]]) {
      const first=positions.length/3;
      for(let i=0;i<n;i++){
        const theta=i*2*Math.PI/n;
        const u=major*shape[i]*radius*Math.cos(theta),v=minor*shape[i]*radius*Math.sin(theta);
        positions.push(x+c*u-s*v,sea+y+u*bank,z+s*u+c*v);
        const a=first+i,b=first+(i+1)%n;
        if(ring)indices.push(a-n,a,b,a-n,b,b-n);
        if(ring===2&&i>0&&i<n-1)indices.push(first,b,a);
      }
    }
  }
}

export function buildFloe(G,sea) {
  const T=G.THREE,positions=[],indices=[];
  iceShelf(G.level.layout,sea,positions,indices);
  cornices(G.level.layout,positions,indices);
  driftIce(sea,positions,indices);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({name:'aurora-glacial-shelf',roughness:.93});
  material.onBeforeCompile=shader=>{
    shader.uniforms.mineralRelief={value:chasmMountainRelief(G)};
    shader.vertexShader='varying vec3 polarPoint,slope;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\npolarPoint=position;slope=normal;');
    shader.fragmentShader='varying vec3 polarPoint,slope;\n'+chasmTriplanarReliefShader+'\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 faceN=normalize(slope);
        vec3 w=pow(abs(faceN),vec3(3.));
        w/=max(.001,w.x+w.y+w.z);
        vec4 veins=strata(polarPoint/12.4,w);
        vec4 frost=strata(polarPoint/3.1+.089*veins.w,w);
        vec3 fissure=polarPoint*vec3(.68,.19,.47);
        vec4 cracks=strata(fissure+vec3(.12,.036,.09)*frost.w,w);
        float ice=clamp(.48*veins.w+.36*frost.w+.16*cracks.w,0.,1.);
        float fold=dot(polarPoint,vec3(.79,6.4,-1.02))+6.*veins.w+2.2*frost.w;
        float layers=.55*sin(fold)+.29*sin(2.7*fold+frost.w)+.16*sin(7.*fold+cracks.w);
        float fault=1.-smoothstep(.19,.47,cracks.w+.14*frost.w);
        float ridge=faceN.y+.71*(ice-.55)-.24*fault+.034*layers;
        float bank=smoothstep(.65,.86,ridge);
        float body=smoothstep(-9.,.5,polarPoint.y);
        vec3 deep=mix(vec3(.013,.054,.096),vec3(.018,.198,.37),body);
        vec3 frozen=mix(deep,vec3(.29,.81,.91),smoothstep(.31,.84,ice+.057*layers));
        frozen*=.62+.38*body+.085*layers-.38*fault;
        vec3 snow=vec3(.75,.843,.945)*(.46+.91*ice-.14*fault);
        diffuseColor.rgb=mix(frozen,snow,bank);
      `)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        roughnessFactor=mix(.23+.23*ice,.94,bank);
        vec3 relief=veins.xyz+.82*frost.xyz+.61*cracks.xyz;
        normal=normalize(normal-mat3(viewMatrix)*relief*mix(.89,.29,bank));`);
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.name='aurora-shelf-and-drift-ice';
  mesh.receiveShadow=true;
  return mesh;
}
