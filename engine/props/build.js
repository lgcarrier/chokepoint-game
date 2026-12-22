// Construct a catalogue recipe at its native origin, shared by review and gameplay.
window.buildPortInventoryProp = function (g, entry, environment) {
  if (entry.family) return window.buildLandscapeProp(g,entry,environment);
  if (entry.layout) return window.buildYardProp(g,entry,environment);
  let item;
  if (entry.helper) {
    const fixtures = window.portFixtures;
    const ctx = fixtures.context(g);
    const args = entry.helper === 'Sf' ? [0, 0, 'YARD', 'z+']
      : entry.helper === 'Lr' ? [[[-1.8, 0], [0, .36], [1.8, 0]]] : [0, 0];
    fixtures[entry.helper](ctx, ...args);
    item = ctx.staticRoot;
  } else {
    item = g.props.build(entry.model, {seed: 7, ...entry.options});
    if (entry.attachment) {
      const attachment = g.props.build(entry.attachment, {seed: 3});
      attachment.position.set(-item.userData.size[0] / 2 - .2, .14, 0);
      item.add(attachment);
    }
  }
  return item;
};
