
// The supplied de_furnace draft already uses metres, Y up and +Z south.
// One brush inventory drives drawing, collision, material response and crate support.
function createFurnaceBrushes(sourceOnly = false) {
  const brushes = [];
  function box(x0, y0, z0, x1, y1, z1, material, castShadow = true) {
    brushes.push({ min: [x0, y0, z0], max: [x1, y1, z1], material, castShadow });
  }

  // All three source flights have their high tread at the free end. Reverse
  // their order so both 1.6 m and 2 m decks are flush with their landings.
  function stairs(x0, z0, x1, z1, yStart, yEnd, count, material) {
    const base = Math.min(yStart, yEnd);
    const span = (z1 - z0) / count;
    const ascending = sourceOnly ? yEnd > yStart : yStart > yEnd;
    for (let i = 0; i < count; i++) {
      const step = ascending ? i + 1 : count - i;
      const top = base + Math.abs(yEnd - yStart) * step / count;
      box(x0, base - .1, z0 + i * span, x1, top, z0 + (i + 1) * span, material);
    }
  }

  const H = 6.0; // Standard perimeter/lane wall height

  // 1. BASE FLOOR & OUTER SEAL (56m x 52m: x in [-28, 28], z in [-26, 26])
  box(-28, -0.5, -26, 28, 0, 26, 'concreteFloor', false);
  box(-29, 0, -27, 29, H + 1, -26, 'concreteWall'); // North (CT back)
  box(-29, 0, 26, 29, H + 1, 27, 'concreteWall');   // South (T back)
  box(-29, 0, -26, -28, H + 1, 26, 'concreteWall'); // West (B outer)
  box(28, 0, -26, 29, H + 1, 26, 'concreteWall');   // East (A outer)

  // 2. FOUR-SQUARE SPINE WALLS (West spine x=-12..-11, East spine x=11..12)
  // West spine: gaps at MRC Yard (z=20..26), Mid-to-B (z=-3..3), CT-to-B (z=-24..-16)
  box(-12, 0, 3, -11, H, 20, 'concreteWall');
  box(-12, 0, -16, -11, H, -3, 'concreteWall');
  box(-12, 0, -26, -11, H, -24, 'concreteWall');

  // East spine: gaps at MRC Yard (z=20..26), Mid-to-A Catwalk (z=-1..5), CT-to-A (z=-24..-16)
  box(11, 0, 5, 12, H, 20, 'industrialBrick');
  box(11, 0, -16, 12, H, -1, 'industrialBrick');
  box(11, 0, -26, 12, H, -24, 'industrialBrick');

  // 3. LANE DIVIDERS
  // Slag Tunnel -> B-Site entry (doorway x=-22..-18.2 and sheet-metal panel)
  box(-28, 0, 2, -22, H, 3, 'concreteWall');
  box(-18.2, 0, 2.3, -15.2, 2.8, 2.7, 'sheetMetal'); // 0.4 m B-entry panel
  box(-18.2, 2.8, 2, -15.2, H, 3, 'concreteWall');
  box(-15.2, 0, 2, -12, H, 3, 'concreteWall');
  box(-22, 3.2, 2, -18.2, H, 3, 'concreteWall'); // Door lintel

  // Press Hall -> A-Site Long entry (doorway x=19..23 + offset press machine cover)
  if (sourceOnly) {
    box(12, 0, 2, 19, H, 3, 'industrialBrick');
  } else {
    // The draft wall crosses the whole stair flight. Retain the upper wall
    // and both jambs, leaving headroom only over the original tread width.
    box(12, 0, 2, 12.2, H, 3, 'industrialBrick');
    box(12.2, 3.4, 2, 14.6, H, 3, 'industrialBrick');
    box(14.6, 0, 2, 19, H, 3, 'industrialBrick');
  }
  box(23, 0, 2, 28, H, 3, 'industrialBrick');
  box(19, 3.2, 2, 23, H, 3, 'industrialBrick');
  box(16, 0, 10, 20, 2.2, 13.5, 'darkSteel'); // Breaks direct T-to-Long sightline

  // CT Mid Arch Divider (z=-15..-14): two peek windows (x=-7..-3.4 & x=3.4..7)
  box(-11, 0, -15, -7, H, -14, 'concreteWall');
  box(-3.4, 0, -15, 3.4, H, -14, 'concreteWall');
  box(7, 0, -15, 11, H, -14, 'concreteWall');
  box(-7, 3.4, -15, -3.4, H, -14, 'concreteWall');
  box(3.4, 3.4, -15, 7, H, -14, 'concreteWall');

  // 4. MID CONCOURSE AND CONTROL BOOTH
  box(-11, -0.05, -4, 11, 0.04, 4, 'metalGrate', false);
  // Mid Control Booth (open East/West walk-through; north/south walls are 0.4 m sheet metal)
  box(-2.8, 0, -2.2, 2.8, 2.8, -1.8, 'sheetMetal');
  box(-2.8, 0, 1.8, 2.8, 2.8, 2.2, 'sheetMetal');
  box(-2.8, 2.8, -2.2, 2.8, 3.2, 2.2, 'darkSteel');
  // Mid cover crates (1.8m tall for bot findCover eye-height clearance)
  box(-8.5, 0, 8, -6.5, 1.85, 10, 'steelCrate');
  box(6.2, 0, -10.5, 8.2, 1.85, -8.5, 'steelCrate');

  // 5. BOMBSITE B: COOLING VAT (x in [-28, -12], z in [-16, 2])
  box(-25, -0.05, -13, -15, 0.03, -3, 'hazardFloor', false);
  // Central Cooling Vat cover island (1.85m)
  box(-22, 0, -9.5, -18.5, 1.85, -6, 'darkSteel');
  // Staggered 1.8m steel cover crates with >= 1.8m peek lanes
  box(-25.8, 0, -2.6, -24.0, 1.8, -0.8, 'steelCrate');
  box(-16.2, 0, -13.8, -14.2, 1.8, -11.8, 'steelCrate');
  // Walkable inspection catwalk & stairs (bots can climb and hold B from elevation)
  stairs(-27.8, -11.5, -25.4, -6.0, 0, 2.0, 9, 'darkSteel');
  box(-27.8, 1.75, -15.8, -25.0, 2.0, -11.5, 'metalGrate');
  box(-25.2, 2.0, -15.8, -25.0, 3.05, -12.0, 'sheetMetal'); // 0.2 m parapet

  // 6. BOMBSITE A: SMELTER FLOOR (x in [12, 28], z in [-16, 2])
  box(15, -0.05, -13, 25, 0.03, -3, 'hazardFloor', false);
  // Smelter Hut (0.4m sheet-metal East/West walls, open North/South entries)
  box(14.5, 0, -8.5, 14.9, 2.7, -4.0, 'sheetMetal');
  box(18.1, 0, -8.5, 18.5, 2.7, -4.0, 'sheetMetal');
  box(14.5, 2.7, -8.5, 18.5, 3.0, -4.0, 'darkSteel');
  // Smelter Floor cover crates (1.85m tall)
  box(21.5, 0, -11.2, 23.8, 1.85, -8.8, 'steelCrate');
  box(24.8, 0, -2.5, 26.8, 1.8, -0.7, 'steelCrate');
  // Elevated Catwalk Overpass pinch from Mid-to-A connector (walkable stairs up & down)
  stairs(12.2, 0.5, 14.6, 4.8, 0, 1.6, 8, 'concreteFloor');
  box(12.2, 1.35, -3.5, 14.6, 1.6, 0.5, 'metalGrate');
  stairs(12.2, -7.0, 14.6, -3.5, 1.6, 0, 8, 'concreteFloor');

  // 7. SPAWN COVER & CT ROTATE PILLARS
  box(-14.5, 0, -21.2, -13.0, 2.2, -19.5, 'concreteWall'); // CT-to-B cover pillar
  box(13.0, 0, -21.2, 14.5, 2.2, -19.5, 'concreteWall');   // CT-to-A cover pillar
  box(-3.5, 0, 18.5, 3.5, 2.0, 19.8, 'steelCrate');        // MRC Yard staging cover

  return brushes;
}

function addFurnaceCollision(physics, brushes) {
  const surfaces = {
    concreteWall: 'concrete', concreteFloor: 'concrete', industrialBrick: 'concrete',
    sheetMetal: 'metal', metalGrate: 'grate', steelCrate: 'metal',
    hazardFloor: 'concrete', darkSteel: 'metal',
  };
  const crates = [];
  for (const brush of brushes) {
    const solid = physics.addBox(brush.min, brush.max, {
      surface: surfaces[brush.material], tag: 'furnace-' + brush.material,
    });
    if (brush.material === 'steelCrate') crates.push({min: solid.min, max: solid.max});
  }
  physics.build();
  return crates;
}

export { addFurnaceCollision, createFurnaceBrushes };
