import { groundPlacement } from './ground-placement.js';
import { createGrenadeFlight } from './grenade-flight.js';

// Width of each painted profile in metres, relief and (for the pair)
// local X, Z and yaw. Vertical artwork, e.g. the shield, uses its short axis.
// A suppressor extends the barrel without resizing the rest of the weapon.
export const groundProfiles = {
  volk_9x19: {length:.277, thickness:.036},
  rh_45_covert: {length:.292, thickness:.038},
  'rh_45_covert-suppressed': {length:.441, thickness:.038},
  kron_p28: {length:.286, thickness:.037},
  falcon_50: {length:.337, thickness:.044},
  moretti_twin_40: {length:.302, thickness:.038, poses:[[-.05,-.122,.12],[.05,.122,-.07]]},
  arden_57: {length:.28, thickness:.036},
  moretti_12g: {length:1.06, thickness:.054},
  moretti_auto12: {length:1.01, thickness:.057},
  m10_micro: {length:.43, thickness:.049},
  bauer_s9: {length:.54, thickness:.05},
  rh_sub5: {length:.68, thickness:.051},
  rh_u45: {length:.69, thickness:.054},
  arden_r90: {length:.57, thickness:.062},
  sentinel_556: {length:.85, thickness:.054},
  rafale_556: {length:.81, thickness:.055},
  kz_47: {length:.96, thickness:.052},
  kestrel_m4: {length:.88, thickness:.054},
  // The illustrated silencer replaces most of the exposed barrel. Match
  // the magazine and receiver scale of the bare M4 across both cutouts.
  'kestrel_m4-suppressed': {length:.91, thickness:.054},
  kron_552: {length:.79, thickness:.053},
  bauer_a77: {length:.82, thickness:.056},
  bauer_recon: {length:1.09, thickness:.061},
  apex_338: {length:1.23, thickness:.068},
  rh_308_auto: {length:1.13, thickness:.063},
  kron_550_dmr: {length:1.08, thickness:.06},
  arden_saw249: {length:1.08, thickness:.094},
  ballistic_shield: {length:.58, thickness:.048},
  combat_knife: {length:.35, thickness:.024},
  defusal_kit: {length:.29, thickness:.086},
  c4: {length:.38, thickness:.097},
  frag_grenade: {length:.099, thickness:.088, flight:true},
  stun_grenade: {length:.079, thickness:.074, flight:true},
  smoke_grenade: {length:.086, thickness:.079, flight:true},
};
const base = new URL('../../assets/vintage/ground/', import.meta.url);

// The coloured stripe wraps around each canister at the same two heights
// as the source painting, including on a single long straight contour.
const canisters = {
  frag_grenade: {band:[.637,.68],stripe:0xad2822,metal:0x4b493e},
  stun_grenade: {band:[.48,.72],stripe:0x2869a8,metal:0xc4ae94},
  smoke_grenade: {band:[.30,.41],stripe:0xd6c7ad,metal:0x435868},
};

function edgeTint(key,s,t) {
  const can = canisters[key];
  if (can) return t > can.band[0] && t < can.band[1] ? can.stripe : can.metal;
  switch (key) {
    case 'kz_47': if (s < .27 || (s < .35 && t > .42) || (s > .54 && s < .76)) return 0x924721; break;
    case 'moretti_twin_40': if (t < .45) return 0xbfad88; break;
    case 'c4': case 'defusal_kit': return 0x635b45;
    case 'ballistic_shield': return 0x41494e;
  }
  return 0x69645b;
}

const restingEdge = [[0,.16],[.78,.8],[.94,1.52],[1,.35]];

// Revolve each centred silhouette along the neck, shoulders and body. The
// paintings wrap around opposing halves. A slightly inset metal shell closes
// the two caps and fills the seam when small mip levels lose their alpha.
function grenadeGeometry(T,key,profile,length,depth,thickness) {
  const {width,height,shapes} = profile;
  const path = shapes[0].outer;
  const levels = new Set(path.map(([,z])=>z));
  for (const t of canisters[key].band) {
    levels.add(t*height-.25);
    levels.add(t*height+.25);
  }
  const rings = [];
  for (const z of [...levels].sort((a,b)=>a-b)) {
    let left = width, right = 0;
    let [x,y] = path.at(-1);
    for (const [u,v] of path) {
      if (y!==v && z>=Math.min(y,v) && z<=Math.max(y,v)) {
        const cut = x+(u-x)*(z-y)/(v-y);
        left=Math.min(left,cut);
        right=Math.max(right,cut);
      }
      x=u; y=v;
    }
    if (right-left>1) rings.push(new T.Vector2((right-left)*.5*length/width,(z/height-.5)*depth));
  }
  const shape = geometry => geometry.scale(1,1,thickness/length)
    .rotateX(Math.PI/2).translate(0,thickness/2,0);
  const face = shape(new T.LatheGeometry(rings,12,Math.PI/2,Math.PI));
  const points = face.getAttribute('position'), uv = face.getAttribute('uv');
  // Keep the outer ink contour out of the join. At grazing angles the two
  // painted halves would otherwise meet in a wide black vertical stripe.
  for (let i=0;i<points.count;i++) {
    uv.setXY(i,.5+.86*points.getX(i)/length,.5-points.getZ(i)/depth);
  }

  const closed = [new T.Vector2(0,rings[0].y),...rings,new T.Vector2(0,rings.at(-1).y)];
  const rim = shape(new T.LatheGeometry(closed,24).scale(.985,1,.985));
  const shell = rim.getAttribute('position'), colors = [], color = new T.Color();
  for (let i=0;i<shell.count;i++) {
    const t = .5+shell.getZ(i)/depth;
    color.setHex(edgeTint(key,0,t)).multiplyScalar(.86-.32*shell.getX(i)/length);
    colors.push(color.r,color.g,color.b);
  }
  rim.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return {face,rim};
}

// The original profile is the upper face. Follow its cutouts around the
// trigger, sights and stock so oblique views show a rim, never a solid card.
function rimGeometry(T, key, profile, length, height) {
  const points = [], colors = [], indices = [];
  const scale = length / profile.width;
  const layers = restingEdge;
  const color = new T.Color();
  for (const {outer, holes} of profile.shapes) for (const path of [outer,...holes]) {
    let [x,z] = path.at(-1);
    for (const [u,v] of path) {
      const dx = u-x, dz = v-z, side = (.4*dx-.8*dz)/(Math.hypot(dx,dz) || 1);
      const s = (u+x)*.5/profile.width, t = (v+z)*.5/profile.height;
      color.setHex(edgeTint(key,s,t)).multiplyScalar(.77+.36*side);
      const start = points.length/3;
      for (const [a,b] of [[x,z],[u,v]]) {
        const X = (a-profile.width/2)*scale, Z = (b-profile.height/2)*scale;
        for (const [level,light] of layers) {
          points.push(X,level*height,Z);
          colors.push(color.r*light,color.g*light,color.b*light);
        }
      }
      for (let i=start;i<start+layers.length-1;i++) {
        const next = i+layers.length;
        indices.push(i,next,i+1,next,next+1,i+1);
      }
      x=u; z=v;
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return geometry;
}

// Precompute a contact shadow from the actual silhouette. One soft outer
// shadow, one narrow core. No live shadow camera or per-frame canvas work.
function contactShadow(T, image, length, depth) {
  const w = Math.min(256,Math.round(256*length/depth)), h = Math.round(w*depth/length), pad = 26;
  const canvas = document.createElement('canvas');
  canvas.width = w+pad*2;
  canvas.height = h+pad*2;
  const ctx = canvas.getContext('2d');
  ctx.shadowOffsetX = canvas.width+2;
  ctx.shadowOffsetY = 3;
  for (const [blur,alpha] of [[13,.46],[4,.66]]) {
    ctx.shadowBlur = blur;
    ctx.shadowColor = 'rgba(0,0,0,'+alpha+')';
    ctx.drawImage(image,pad-canvas.width,pad,w,h);
  }
  const map = new T.CanvasTexture(canvas);
  const material = new T.MeshBasicMaterial({map, transparent:true, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-1, toneMapped:false});
  const geometry = new T.PlaneGeometry(length*canvas.width/w,depth*canvas.height/h).rotateX(-Math.PI/2);
  return {map,geometry,material};
}

function prepareModel(G,key,profile,map) {
  const T = G.THREE;
  const {length,thickness,poses=[[0,0,0]]} = groundProfiles[key];
  const depth = length*profile.height/profile.width;
  const {face,rim} = groundProfiles[key].flight ? grenadeGeometry(T,key,profile,length,depth,thickness) : {
    face:new T.PlaneGeometry(length,depth).rotateX(-Math.PI/2).translate(0,thickness,0),
    rim:rimGeometry(T,key,profile,length,thickness),
  };
  const contact = contactShadow(T,map.image,length,depth);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = Math.min(8,G.renderer.capabilities.getMaxAnisotropy());
  G.renderer.initTexture(map);
  G.renderer.initTexture(contact.map);
  const width = Math.max(...poses.map(([x,,a])=>2*Math.abs(x)+length*Math.cos(a)+depth*Math.abs(Math.sin(a))));
  const span = Math.max(...poses.map(([,z,a])=>2*Math.abs(z)+depth*Math.cos(a)+length*Math.abs(Math.sin(a))));
  return {
    width,depth:span,thickness,contact,
    mount(root,{flight=false}={}) {
      // Lighting tints each drop at its own position. Only the pair shares
      // materials. Geometry and maps stay resident across round resets.
      const paint = new T.MeshBasicMaterial({map,alphaTest:.32,toneMapped:false});
      const edge = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
      for (const [x,z,yaw] of poses) {
        const piece = new T.Group();
        piece.position.set(x,0,z);
        piece.rotation.y = yaw;
        const top = new T.Mesh(face,paint), wall = new T.Mesh(rim,edge);
        top.name = 'Profile'; wall.name = 'Relief';
        // Keep small, dark metal details readable against shaded pavement.
        G.visual?.equipment?.trackProp(top,.74);
        G.visual?.equipment?.trackProp(wall,.74);
        piece.add(top,wall);
        if (flight) {
          const back = new T.Mesh(face,paint);
          back.name = 'Reverse';
          back.scale.y = -1;
          back.position.y = thickness;
          G.visual?.equipment?.trackProp(back,.74);
          piece.add(back);
        } else {
          const shade = new T.Mesh(contact.geometry,contact.material);
          shade.name = 'Contact';
          piece.add(shade);
        }
        root.add(piece);
      }
      return () => { paint.dispose(); edge.dispose(); };
    },
    dispose() {
      for (const resource of [map,face,rim,contact.geometry,contact.map,contact.material]) resource.dispose();
    },
  };
}

export async function prepareGroundWeapons(G) {
  const T = G.THREE, models = new Map(), reserved = new Set();
  const response = await fetch(new URL('profiles.json',base));
  if (!response.ok) throw Error('Missing ground profiles');
  const manifest = await response.json();
  const loader = new T.TextureLoader();
  await Promise.all(Object.keys(groundProfiles).map(async key => {
    let map;
    try {
      map = await loader.loadAsync(new URL(key+'.webp',base).href);
      models.set(key,prepareModel(G,key,manifest[key],map));
    } catch (error) {
      map?.dispose();
      console.warn('Using original ground sprite for '+key,error);
    }
  }));
  return {
    has: key => models.has(key),
    createProjectile(type) {
      const model = models.get(type);
      if (model && groundProfiles[type].flight) return createGrenadeFlight(G,type,model);
    },
    create(drop,{drops,players}={},seed) {
      const key = drop.ammo?.silenced && groundProfiles[drop.item+'-suppressed']
        ? drop.item+'-suppressed' : drop.item;
      const model = models.get(key);
      if (!model) return;
      const {width,depth} = model;
      const pose = groundPlacement({drop,drops,players,physics:G.physics,width,depth,seed,
        network:!!G.params?.localMatch,reserved:[...reserved]});
      const root = new T.Group(), normal = new T.Vector3(...pose.normal).normalize();
      root.name = 'Ground '+key;
      root.position.set(pose.x,pose.y,pose.z).addScaledVector(normal,.009);
      root.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
      root.rotateY(pose.yaw);
      const release = model.mount(root);
      const footprint = {...pose,width,depth};
      reserved.add(footprint);
      return {root,grounded:true,ready:Promise.resolve(),dispose() {
        reserved.delete(footprint);
        release();
      }};
    },
    dispose() {
      for (const model of models.values()) model.dispose();
      models.clear();
      reserved.clear();
    },
  };
}
