export function createGameplayClearance(G) {
  const { Vector3 } = G.THREE;
  const direction = new Vector3(), rayStart = new Vector3();
  const round = n => Math.round(n * 1000) / 1000;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let rays;
  // Map-only chest-height rays, left to right over 180 degrees. Cache briefly
  // while stationary and rescan on a turn, change of stance or displacement.
  return function clearance(human,eyeHeight,time) {
    const p = human.position;
    rayStart.set(p.x,p.y+eyeHeight*.7,p.z);
    if (!rays || time-rays.at >= .0625 || Math.abs(wrap(human.yaw-rays.yaw)) > .09 ||
        rayStart.distanceTo(rays.origin) > .2) {
      const distances = [];
      for (let i=4; i>=-4; i--) {
        const yaw = human.yaw+i*Math.PI/8;
        direction.set(Math.sin(yaw),0,Math.cos(yaw));
        distances.push(round(G.physics.raycast(rayStart,direction,8)?.dist ?? 8));
      }
      rays = {distances,origin:rayStart.clone(),yaw:human.yaw,at:time};
    }
    return {clearance:rays.distances,clearanceAge:round(time-rays.at)};
  };
}
