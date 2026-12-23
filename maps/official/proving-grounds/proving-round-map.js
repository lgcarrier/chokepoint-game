import { createDefusalLocations } from '../../../engine/simulation/defusal.js';

// Both sides fight for the existing painted circle in the retake pit. Keep
// its two observation levels open, but only the arena floor accepts a plant.
export function createProvingRoundMap({ physics, level }) {
  const { floor, staging } = createDefusalLocations({ physics }, 'Proving Grounds');
  const center = floor(...level.layout.site);
  const { x, y, z } = center;
  function box(x, halfWidth, halfDepth) {
    return {
      min: { x: x - halfWidth, y: y - .15, z: z - halfDepth },
      max: { x: x + halfWidth, y: y + .45, z: z + halfDepth },
    };
  }
  const site = box(x, 6, 6);
  // The rules support convex cells within the bounding volume. Follow the
  // 6 m ring instead of allowing a plant in the corners of a square.
  site.cells = [Array.from({ length: 32 }, (_, i) => {
    const angle = i * Math.PI / 16, nx = Math.cos(angle), nz = Math.sin(angle);
    return [nx, 0, nz, x * nx + z * nz + 6 * Math.cos(Math.PI / 32)];
  })];
  function starts(entry, direction) {
    return [[0,-2.4],[0,2.4],[-1,0],[-1.8,-1.8],[-1.8,1.8]].map(([offset, lane]) => {
      const spawn = floor(entry + offset * direction, y, z + lane);
      const targetZ = z + (lane > 0 ? 5 : -5);
      return { ...spawn, yaw: Math.atan2(spawn.x - (entry + 3 * direction), spawn.z - targetZ) };
    });
  }
  return {
    spawns: { OPS: starts(81, 1), MRC: starts(112, -1) },
    buyZones: { OPS: [box(80, 3, 4)], MRC: [box(113, 3, 4)] },
    sites: { A: site }, siteGoals: { A: center }, staging,
    sitePositions: { A: [[87,90],[86,102],[96,105],[96,86],[104,98]].map(([x,z]) => floor(x,y,z)) },
  };
}
