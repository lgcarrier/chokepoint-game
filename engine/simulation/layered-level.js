// Each room builds its own collision and navigation from the Solo layout.
export function layeredLevel(physics, buildLayout, addCollision) {
  const layout = buildLayout();
  const collision = addCollision(physics, layout);
  return { layout, crates: collision?.crates ?? layout.crates };
}
