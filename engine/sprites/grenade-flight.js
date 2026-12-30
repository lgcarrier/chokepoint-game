// Both the local projectile and the guest's reconstruction own their motion.
// This prop only reads a pose. In particular, a guest needs no projectile ID,
// camera angle or extra random numbers to reproduce the same tumble.
export function createGrenadeFlight(G, type, model) {
  const T = G.THREE;
  const {width,depth,thickness,contact} = model;
  const root = new T.Group(), body = new T.Group(), profile = new T.Group();
  root.name = 'Thrown ' + type;
  body.name = 'Tumble';
  // Dropped profiles rest on y=0. Spin the two-sided version about its centre.
  profile.position.y = -thickness/2;
  const release = model.mount(profile,{flight:true});
  body.add(profile);

  // The projected silhouette stays on the surface during bounces. Share its
  // texture and buffer with pickups, but fade each throw independently.
  const shadow = new T.Mesh(contact.geometry,contact.material.clone());
  shadow.name = 'Contact';
  shadow.visible = false;
  root.add(body,shadow);
  const up = new T.Vector3(0,1,0), down = new T.Vector3(0,-1,0);
  const axis = new T.Vector3(), face = new T.Vector3(), local = new T.Vector3();
  const turn = new T.Quaternion(), landing = new T.Quaternion();
  const fade = T.MathUtils.smoothstep;
  let lastBounce, spin;

  function updateFlight({position,velocity,bounces=0}, dt=0) {
    root.position.copy(position);
    const {x,y,z} = velocity;
    const speed = Math.hypot(x,y,z);
    if (lastBounce !== bounces) {
      const yaw = x || z ? Math.atan2(-x,-z) : 0;
      if (lastBounce === undefined) {
        const pitch = Math.atan2(y,Math.hypot(x,z));
        body.rotation.set(Math.PI/2+pitch,yaw,0,'YXZ');
        body.rotateY(-.24);
      }
      // End-over-end rotation with a little side spin. Use the outgoing
      // direction and the energy remaining after each simulated collision.
      axis.set(-1,.28,.19).normalize().applyAxisAngle(up,yaw);
      spin = bounces ? Math.min(10,speed*1.6) : Math.min(13,6+speed*.4);
      lastBounce = bounces;
    }
    const hit = G.physics.raycast(position,down,.8);
    shadow.visible = !!hit && hit.normal.y >= .65;
    const resting = shadow.visible && bounces > 0 && speed <= 1 && hit.dist <= .12;
    if (!resting && dt > 0) body.quaternion.premultiply(turn.setFromAxisAngle(axis,spin*dt)).normalize();
    body.position.y = 0;
    if (!shadow.visible) return;

    // Settle onto the nearer of the two painted faces. In solo the smoke
    // canister stops receiving updates as soon as the cloud starts, so its
    // last slow contact already needs to lie flat, including on ramps.
    const {normal,dist} = hit;
    face.copy(up).applyQuaternion(body.quaternion);
    const reversed = face.dot(normal) < 0;
    if (reversed) face.negate();
    landing.setFromUnitVectors(face,normal).multiply(body.quaternion);
    if (resting) body.quaternion.copy(landing);
    else if (bounces && dt > 0) {
      const damping = (1-fade(speed,1,4)) * (1-fade(dist,.12,.24));
      body.quaternion.slerp(landing,1-Math.exp(-24*damping*dt));
    }

    // The physics radius is smaller than a tumbling canister. Lift the
    // visible shell just enough to keep its lowest corner above the floor.
    local.copy(normal).applyQuaternion(turn.copy(body.quaternion).invert());
    const radius = (width*Math.abs(local.x)+thickness*Math.abs(local.y)+depth*Math.abs(local.z))/2;
    const lift = (radius+.005)/normal.y-dist;
    body.position.y = resting ? lift : Math.max(0,lift);
    shadow.position.y = .003/normal.y-dist;
    shadow.quaternion.copy(landing);
    shadow.scale.set(1,reversed ? -1 : 1,Math.max(width/depth,Math.sqrt(Math.max(0,1-local.z*local.z))));
    shadow.material.opacity = 1-fade(dist,.045,.8);
  }

  return {root,ready:Promise.resolve(),updateFlight,dispose() {
    release();
    shadow.material.dispose();
  }};
}
