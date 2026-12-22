import { Mn, Pr, en, skySource } from '../../engine/world.js';

/* Late afternoon over a desert freight depot. The sun, fill and haze follow
 * the reviewed spec; the horizon and the lamps are authored presentation and
 * add no colliders. */
function drydockConfigure() {
  Mn.dir.set(.65, .55, -.52).normalize();
  Mn.color.setRGB(1, .84, .6);
  Mn.intensity = 5.2;
  en.zenith.setRGB(.32, .38, .46);
  en.horizon.setRGB(.86, .72, .52);
  en.horizonAway.setRGB(.58, .57, .55);
  en.fog.setRGB(.76, .6, .42);
  skySource.fragment = `
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.);
      float s = max(dot(d, uSunDir), 0.);
      float towards = dot(normalize(d.xz + vec2(.0001)), normalize(uSunDir.xz)) * .5 + .5;
      vec3 horizon = mix(uHorAway, uHor, towards * towards);
      vec3 sky = mix(horizon, uZen, pow(smoothstep(0., .9, h), .46));
      sky += uSunCol * (.14 * pow(s, 9.) + .45 * pow(s, 120.));
      sky += uSunCol * (1. - uEnv) * 36. * smoothstep(.99993, .99998, s);
      gl_FragColor = vec4(mix(sky, vec3(.42, .34, .24), smoothstep(0., .5, -d.y)), 1.);
    }`;
  for (const preset of Object.values(Pr)) preset.rain = 0;
}

// The base desert configuration is also used by Sandstone. Install the
// afternoon sky only for this map, before generating its reflection probe.
function drydockSky() {
  en.zenith.setRGB(.146,.269,.45);
  en.horizonAway.setRGB(.51,.58,.63);
  en.horizon.setRGB(.92,.70,.43);
  Mn.color.setRGB(1,.815,.575);
  skySource.fragment=skySource.fragment.replace('void main()', `
    float threadHash(vec2 p){
      vec3 r=fract(p.xyx*vec3(.1031,.11369,.13787));
      r+=dot(r,r.yzx+19.19);
      return fract((r.x+r.y)*r.z);
    }
    float thread(vec2 p) {
      vec2 a=floor(p),s=fract(p); s=s*s*(3.-2.*s);
      return mix(mix(threadHash(a),threadHash(a+vec2(1.,0.)),s.x),
        mix(threadHash(a+vec2(0.,1.)),threadHash(a+vec2(1.)),s.x),s.y);
    }
    void main()`).replace('sky += uSunCol * (.14',`
      vec2 plane=d.xz*vec2(1.1,3.1)/max(.095,h+.065);
      float strands=thread(plane)*.56+thread(plane*2.36)*.27+thread(plane*6.7)*.17;
      sky=mix(sky,vec3(1.,.94,.84),.32*smoothstep(.51,.78,strands)*smoothstep(.08,.32,h));
      sky += uSunCol * (.14`);
}

function drydockGround(i) {
  return {
    stub: false, kind: 'dry-depot', wetnessAt: () => 0, isPuddle: () => false,
    surfaceAt: (x, z) => i.level?.groundSurfaceAt(x, z) || 'concrete',
    update() { i.render.post.wet = 0; i.mats.uniforms.wet.value = 0; },
  };
}

function drydockLighting(i, root, mesher) {
  const T = i.THREE;
  i.render.post.wet = 0;
  i.mats.uniforms.wet.value = 0;
  Object.assign(i.render.tune, { volSigma: .0012, volInteriorDustDensity: 1.2, volFarHaze: .2, aoRadius: .42,
    aoIntensity: .84, aoStrength: .68, grain: .004, ca: .00012, bloom: .036, vignette: .12, lookSat: 1.065 });
  // Service lamps keep every covered route readable. Each is a bulkhead
  // fitting under the soffit, drawn in the shared static batches.
  const group = new T.Group();
  group.name = 'drydock-service-lighting';
  root.add(group);
  const lamps = [];
  for (const [x, y, z, power, reach] of [
    [75, 6.5, 46, 37, 15], [88, 6.5, 28, 37, 15], [81, 2.85, 24.2, 7, 10], [70.6, 2.85, 46.4, 6, 9],
    [14, 3.45, 52, 24, 12], [14, 4.05, 66, 24, 12], [14, 5.3, 78, 24, 12],
    [29, 1.95, 59, 8, 11], [49, .15, 44, 9, 12], [64, .85, 46.375, 5, 7],
  ]) {
    mesher.box('steelBar', x - .16, y, z - .1, x + .16, y + .12, z + .1);
    mesher.box('lamp', x - .13, y - .07, z - .07, x + .13, y, z + .07, { castShadow: false });
    const lamp = new T.PointLight(0xffe6bf, power, reach, 2);
    lamp.position.set(x, y - .25, z);
    lamp.name = 'drydock-service-lamp';
    group.add(lamp);
    lamps.push(lamp);
  }
  for (const x of [70.3,74.8]) {
    const lamp = new T.PointLight(0xffc080, 22, 6.5, 2);
    lamp.name = 'drydock-mezzanine-light';
    lamp.position.set(x,6.38,53.54);
    group.add(lamp); lamps.push(lamp);
  }
  // Sun through the two skylights: sheared shafts along the sun's own bearing.
  const fall = Mn.dir.clone().multiplyScalar(-6.7 / Mn.dir.y), position = [];
  for (const [x0, z0, x1, z1] of [[73, 28, 79, 38], [83, 36, 89, 46]]) {
    const top = [[x0, 6.7, z0], [x1, 6.7, z0], [x1, 6.7, z1], [x0, 6.7, z1]];
    const foot = top.map(([x, , z]) => [x + fall.x, .02, z + fall.z]);
    for (let k = 0; k < 4; k++) {
      const a = top[k], b = top[(k + 1) % 4], c = foot[(k + 1) % 4], d = foot[k];
      position.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const beams = new T.BufferGeometry();
  beams.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  const shafts = new T.Mesh(beams, new T.MeshBasicMaterial({ color: 0xffd699, transparent: true, opacity: .04,
    blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
  shafts.name = 'drydock-skylight-shafts';
  shafts.renderOrder = 3;
  group.add(shafts);
  return { lamps, stats: { serviceLamps: lamps.length, weather: 'dry', sunDirection: Mn.dir.toArray(), sunIntensity: Mn.intensity } };
}

// Long windward slopes and shorter slip faces meet at a wandering crest.
// Shared vertices keep the lighting continuous along each ridge.
function drydockDesertRidges(T) {
  const positions=[], colors=[], indices=[];
  const dune=[[-1,0],[-.67,.13],[-.35,.42],[-.08,.83],[.06,1],[.16,.92],[.43,.28],[.72,.07],[1,0]];
  const mesa=[[-1,0],[-.68,.16],[-.48,.32],[-.39,.68],[-.32,.91],[-.15,.97],[.22,.98],[.34,.88],[.42,.41],[.64,.16],[1,0]];
  const sand=new T.Color(0xc7a26d), stone=new T.Color(0xa98765), crest=new T.Color(0xe0bb83);
  function ridge(cx,cz,length,width,height,bearing,phase,profile) {
    const first=positions.length/3, rows=profile.length, segments=30;
    const cos=Math.cos(bearing), sin=Math.sin(bearing);
    for(let i=0;i<=segments;i++) {
      const t=i/segments, along=(t-.5)*length;
      const fade=Math.min(1,5*t,5*(1-t));
      const taper=fade*fade*(3-2*fade);
      const wave=Math.sin(t*8.1+phase), swell=Math.cos(t*13.5-phase);
      const shift=width*(.14*wave+.052*swell);
      for(const [u,level] of profile) {
        const cross=shift+width*.5*u*(.93+.09*Math.sin(t*7+phase+u));
        const lift=height*taper*level*(.85+.12*wave+.075*swell);
        positions.push(cx+along*cos-cross*sin,lift-.35,cz+along*sin+cross*cos);
        const tint=sand.clone().lerp(profile===mesa?stone:crest,level*(profile===mesa?.72:.39))
          .multiplyScalar(1-.045*level*(1+Math.cos(t*11+phase+u)));
        colors.push(tint.r,tint.g,tint.b);
      }
      if(i===0)continue;
      for(let j=1;j<rows;j++) {
        const a=first+(i-1)*rows+j-1, b=a+rows;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  for(const args of [[-82,-54,156,62,9,-.68,.8],[-99,49,194,79,15,1.28,2.3],
    [29,-91,220,64,12,.12,3.3],[152,-69,159,61,10,.63,1.4],[185,51,178,81,14,1.32,2.7],
    [145,172,187,82,11,-.38,4.5],[17,187,214,73,14,.17,.4],[-99,146,178,57,9,.71,2.1]])
    ridge(...args,dune);
  for(const args of [[-208,-121,236,119,37,-.52,4.1],[270,245,254,127,39,-.71,1.9],
    [94,-249,233,116,28,.18,.3],[-99,294,264,111,28,.26,3.6]])
    ridge(...args,mesa);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const ridges=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  ridges.name='drydock-sand-ridges';
  return ridges;
}

function drydockBackdrop(i) {
  const T = i.THREE, root = new T.Group();
  root.name = 'drydock-desert-horizon';
  i.scene.add(root);
  const result = { stub: false, root, skyline: root, boat: null, crane: null, ship: null, gulls: null, update() {} };
  // One instanced draw per primitive, coloured per part. Every part stands
  // clear of the playable square and none of it casts into the depot.
  const parts = [], matrix = new T.Object3D();
  function box(x, y, z, w, h, d, color) {
    matrix.position.set(x, y, z);
    matrix.scale.set(w, h, d);
    matrix.updateMatrix();
    parts.push([matrix.matrix.clone(), color]);
  }
  const SAND = 0xc7a26d;
  // Desert floor as four aprons around the depot: the sunken mid stays open.
  box(50, -.4, -180, 760, .7, 360, SAND); box(50, -.4, 280, 760, .7, 360, SAND);
  box(-180, -.4, 50, 360, .7, 100, SAND); box(280, -.4, 50, 360, .7, 100, SAND);
  root.add(drydockDesertRidges(T));
  // A power line marches off to the north-east.
  for (let k = 0; k < 6; k++) {
    const x = 118 + k * 34, z = -18 - k * 20;
    box(x, 11, z, .5, 22, .5, 0x5a554d); box(x, 20, z, 7, .3, .4, 0x5a554d); box(x, 17.5, z, 5, .3, .4, 0x5a554d);
  }
  const material = new T.MeshStandardMaterial({ roughness: .9, metalness: .06 });
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, parts.length);
  for (let k = 0; k < parts.length; k++) {
    mesh.setMatrixAt(k, parts[k][0]); mesh.setColorAt(k, new T.Color(parts[k][1]));
  }
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere(); root.add(mesh);
  return result;
}

// Distances along an edge and away from its outer wall are in metres. All
// building fronts face the depot; all four facades and roofs are visible in
// free flight. These meshes share the level's material batches.
function drydockPerimeter(mesher) {
  const frontages = [
    { origin: [0,0], along: [1,0], away: [0,-1], compound: [18,2,30,9], hangar: [65,7,36,12], vents: 'stacks', dome: true, rocks: [[39,9,8],[96,14,12]] },
    { origin: [100,0], along: [0,1], away: [1,0], compound: [78,4,27,10], hangar: [37,2,37,13], rocks: [[10,14,9],[61,8,12],[98,10,11]] },
    { origin: [0,100], along: [1,0], away: [0,1], compound: [79,2,35,10], hangar: [20,6,31,13], vents: 'stacks', rocks: [[47,15,13],[104,9,11]] },
    { origin: [0,0], along: [0,1], away: [-1,0], compound: [30,3,34,10.5], hangar: [85,6,26,11], rocks: [[6,11,9],[57,16,13]] },
  ];
  for (const {origin, along, away, compound, hangar, vents, dome, rocks} of frontages) {
    const point = (u,y,v) => [origin[0]+u*along[0]+v*away[0], y, origin[1]+u*along[1]+v*away[1]];
    const normal = (u,y,v) => [u*along[0]+v*away[0],y,u*along[1]+v*away[1]];
    const box = (mat,u0,y0,v0,u1,y1,v1,options) => {
      const a=point(u0,y0,v0), b=point(u1,y1,v1);
      mesher.box(mat,Math.min(a[0],b[0]),y0,Math.min(a[2],b[2]),Math.max(a[0],b[0]),y1,Math.max(a[2],b[2]),options);
    };
    const face = (mat,coords,n,options) => mesher.poly(mat,coords.map(p=>point(...p)),normal(...n),options);

    // Three adjoining masonry volumes share a stepped courtyard. Recessed
    // shutters, deep lintels, and cooling slots give the upper storey scale.
    const [centre,front,width,eaves]=compound;
    const left=centre-width/2, right=centre+width/2;
    function building(a,b,near,far,height,mat) {
      box('ashlar',a,-.1,near,b,.35,far,{shade:.58});
      box(mat,a,.35,near,b,height,far,{topMaterial:'roofMembrane'});
      for (const v of [near,far-.35]) box('ashlar',a,height,v,b,height+.48,v+.35);
      for (const u of [a,b-.35]) box('ashlar',u,height,near+.35,u+.35,height+.48,far-.35);
      box('ashlar',a-.12,height-.6,near-.16,b+.12,height-.36,near+.02);
      for (let u=a+1.8;u<b-1;u+=3.8) {
        box('steelBar',u-.55,height-2.55,near-.05,u+.55,height-1.16,near);
        box('crateFrame',u-.47,height-2.47,near-.07,u+.47,height-1.24,near-.05);
        box('ashlar',u-.70,height-1.16,near-.21,u+.70,height-.94,near+.04);
      }
    }
    building(left,centre,front,front+12,eaves,'ashlar');
    building(centre,right,front+2,front+15,eaves-2,'plaster');
    const tower=left+width*.30;
    building(tower-3.4,tower+3.4,front+4,front+12,eaves+5.2,'plaster');
    for (const v of [front+4,front+11.75]) box('ashlar',tower-3.6,eaves+5.66,v-.14,tower+3.6,eaves+5.83,v+.4);

    if (dome) {
      const capHeight=eaves+5.2, radius=2.8, centreV=front+8;
      mesher.cylinder('ashlar','y',point(tower,capHeight+.45,centreV),radius,.90,16);
      const crown=(band,i)=>{
        const tilt=band/5*Math.PI/2, theta=i/16*Math.PI*2;
        return [tower+Math.cos(theta)*Math.cos(tilt)*radius,capHeight+.90+Math.sin(tilt)*2.65,
          centreV+Math.sin(theta)*Math.cos(tilt)*radius];
      };
      for (let band=0;band<5;band++) for (let i=0;i<16;i++) {
        const skirt=[crown(band,i),crown(band,i+1),crown(band+1,i+1)];
        if (band<4) skirt.push(crown(band+1,i));
        face('plaster',skirt,[Math.cos((i+.5)*Math.PI/8),1,Math.sin((i+.5)*Math.PI/8)]);
      }
    }

    // The long elevation carries a clerestory ribbon and sliding loading
    // doors. A ventilated monitor sits astride the ridge of each pitched roof.
    const [mid,near,span,wall]=hangar, a=mid-span/2, b=mid+span/2, far=near+14, ridge=near+7;
    box('concreteWall',a,-.1,near,b,1.45,far);
    box('corrugated',a,1.45,near,b,wall,far);
    for (let u=a+.7;u<b-2.5;u+=3.15) {
      box('steelBar',u,wall-2.12,near-.07,u+2.62,wall-.82,near);
      box('cabGlass',u+.10,wall-2.02,near-.11,u+2.52,wall-.92,near-.07);
      box('steelDeck',u+1.28,wall-2.04,near-.15,u+1.34,wall-.90,near-.10);
    }
    for (const u of [mid-5.96,mid+.06]) box('shutter',u,.08,near-.10,u+5.9,wall-3.42,near);
    box('rust',mid-6.3,wall-3.42,near-.29,mid+6.3,wall-3.15,near+.02);
    for (const end of [a,b]) face('corrugated',[[end,wall,near],[end,wall,far],[end,wall+3.3,ridge]], [end===a?-1:1,0,0]);
    for (const edge of [near-.4,far+.4]) {
      face('roofSheet',[[a-.35,wall,edge],[b+.35,wall,edge],[b+.35,wall+3.3,ridge],[a-.35,wall+3.3,ridge]],[0,1,0],
        {uv:p=>[p[0]*away[0]+p[2]*away[1],p[0]*along[0]+p[2]*along[1]]});
      box('steelDeck',a-.4,wall-.23,edge-.095,b+.4,wall+.05,edge+.095);
    }
    box('steelDeck',a-.36,wall+3.21,ridge-.19,b+.36,wall+3.35,ridge+.19);
    // The condenser and separate hood sit on flashed, level curbs on the front roof pitch.
    const serviceU=mid+(along[0] ? 2.6 : -3.2), serviceV=near+2.8;
    const pitch=3.3/(ridge-near+.4);
    function curb(u,v,halfW,halfD) {
      const slopeY = d => wall+(d-near+.4)*pitch;
      const top=slopeY(v+halfD)+.13;
      box('steelDeck',u-halfW,slopeY(v-halfD)-.04,v-halfD,u+halfW,top,v+halfD);
      return top;
    }
    const base=curb(serviceU,serviceV,1.75,.91);
    box('steelBar',serviceU-1.61,base,serviceV-.79,serviceU+1.61,base+.12,serviceV+.79);
    box('steelDeck',serviceU-1.53,base+.12,serviceV-.73,serviceU+1.53,base+1.16,serviceV+.73);
    for (const du of [-.79,.79]) {
      mesher.cylinder('steelBar','y',point(serviceU+du,base+1.19,serviceV),.51,.06,20);
      for (let j=-3;j<=3;j++) {
        const off=j*.12, half=Math.sqrt(.48**2-off**2);
        box('steelDeck',serviceU+du-half,base+1.218,serviceV+off-.016,serviceU+du+half,base+1.242,serviceV+off+.016);
      }
    }
    for (let k=0;k<5;k++)
      box('steelBar',serviceU-1.37,base+.24+k*.15,serviceV-.755,serviceU+1.37,base+.30+k*.15,serviceV-.73);
    const ventU=serviceU+3.15, ventBase=curb(ventU,serviceV,.55,.52);
    box('steelBar',ventU-.43,ventBase,serviceV-.40,ventU+.43,ventBase+.57,serviceV+.40);
    for (let k=0;k<3;k++)
      box('steelDeck',ventU-.48,ventBase+.12+k*.13,serviceV-.45,ventU+.48,ventBase+.17+k*.13,serviceV+.45);
    box('steelDoor',ventU-.62,ventBase+.57,serviceV-.57,ventU+.62,ventBase+.68,serviceV+.57);
    if (vents==='stacks') {
      for (const offset of [-.24,.04,.32]) {
        const u=mid+span*offset;
        box('steelDeck',u-.75,wall+2.90,ridge-.68,u+.75,wall+3.49,ridge+.68);
        mesher.cylinder('rust','y',point(u,wall+4.01,ridge),.43,1.10,12);
        mesher.cylinder('steelBar','y',point(u,wall+4.61,ridge),.70,.16,12);
      }
    } else {
      box('steelBar',mid-span*.30,wall+2.88,ridge-.85,mid+span*.30,wall+4.22,ridge+.85);
      for (const v of [ridge-.87,ridge+.86]) {
        for (let y=wall+3.36;y<wall+4.19;y+=.26)
          box('steelDeck',mid-span*.30,y,v-.04,mid+span*.30,y+.10,v+.04);
      }
      box('corrugated',mid-span*.30-.22,wall+4.22,ridge-1.06,mid+span*.30+.22,wall+4.41,ridge+1.06);
    }

    // Uneven ledges and tilted strata tie the exposed rock to the sand apron.
    // The smallest ring tapers into the neighboring layer to leave an undercut.
    function outcrop(u,v,rx,rz,height,seed) {
      const count=9, rings=[];
      for (const [scale,lift] of [[1,0],[.88,.34],[.74,.50],[.78,.55],[.61,.88],[.45,1]]) {
        const ring=[];
        for (let i=0;i<count;i++) {
          const t=i*2*Math.PI/count+.13*Math.sin(seed+i*3);
          const r=scale*(.91+.09*Math.sin(i*4.4+seed));
          ring.push([u+rx*r*Math.cos(t)+rx*.10*lift,
            -.16+height*lift*(.94+.07*Math.sin(t*2+seed)+.055*Math.cos(t)),v+rz*r*Math.sin(t)]);
        }
        rings.push(ring);
      }
      for (let j=1;j<rings.length;j++) for (let i=0;i<count;i++) {
        const k=(i+1)%count, t=(i+.5)*2*Math.PI/count;
        const [p,q,r,s]=[rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]];
        const side=[Math.cos(t),0,Math.sin(t)], options={shade:[.9,.85,.7,.97,.92][j-1]};
        face('quarryRock',[p,q,r],side,options);
        face('quarryRock',[p,r,s],side,options);
      }
      const cap=rings[rings.length-1];
      for (let i=0;i<count;i++) face('quarryRock',[[u+rx*.14,height*.99,v],cap[i],cap[(i+1)%count]],[0,1,0]);
    }
    for (const [u,spread,h] of rocks) {
      outcrop(u,6.8,spread,6.7,h,u);
      outcrop(u-spread*.65,4.1,spread*.55,4.0,h*.59,u+2);
      outcrop(u+spread*.62,3.0,spread*.43,2.9,h*.38,u+5);
    }
  }
}

export { drydockBackdrop, drydockConfigure, drydockDesertRidges, drydockGround, drydockLighting, drydockPerimeter, drydockSky };
