
// Distance along the wind is measured in metres from the centre of the map.
// The same cross-section is sampled by the powder shader and bot sight tests.
function chasmFrontAt(front, x, z) {
  const along = (x - front.centerX) * front.headingX + (z - front.centerZ) * front.headingZ;
  const distance = Math.abs(along - front.offset) / front.halfWidth;
  const t = Math.max(0, Math.min(1, (distance - .22) / .78));
  return front.peak * (1 - t * t * (3 - 2 * t));
}

function createChasmWind(G, {centerX=50, centerZ=50, halfX=50, halfZ=50, climate='chasm'} = {}) {
  const requestedSeed = G.params?.seed;
  const seed = requestedSeed !== undefined && requestedSeed !== null && requestedSeed !== ''
    ? requestedSeed
    : globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ??
      (Date.now() ^ Math.floor(performance.now() * 1000));
  let state = 2166136261;
  for (const c of climate + '-wind:' + seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  // Weather owns its random stream. Sampling a frame never consumes a draw.
  function random() {
    state = (state + 0x6D2B79F5) >>> 0;
    let h = Math.imul(state ^ (state >>> 15), state | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  }
  const phase = random() * Math.PI * 2;
  function nextFront(start, previous) {
    const turn = previous ? (.22 + 1.22 * random()) * (random() < .5 ? -1 : 1) : 0;
    const heading = previous ? previous.heading + turn : random() * Math.PI * 2;
    const headingX = Math.cos(heading), headingZ = Math.sin(heading);
    const scale = (halfX + halfZ) / 100;
    const speed = (16 + 9 * random()) * scale, halfWidth = (43 + 17 * random()) * scale;
    // The leading and trailing edges clear even the upwind and downwind corners.
    const reach = halfX * Math.abs(headingX) + halfZ * Math.abs(headingZ) + halfWidth + 1;
    const peak = .92 + .08 * random();
    if (!previous) start = (random() * 6.6 + .15) - reach / speed;
    const end = start + 2 * reach / speed;
    return { start, end, next: end + .9 + 3.6 * random(), reach, halfWidth, speed, peak,
      heading, turn, headingX, headingZ, index: previous ? previous.index + 1 : 0 };
  }
  let event = nextFront(0);
  const wind = { time: 0, x: 0, z: 0, gust: 0, whiteout: 0 };
  const front = { centerX, centerZ, headingX: 0, headingZ: 0, offset: 0, halfWidth: 1, peak: 0, speed: 0, index: 0 };
  function update(dt) {
    if (Number.isFinite(dt) && dt > 0) wind.time += dt;
    const t = wind.time;
    while (t >= event.next) event = nextFront(event.next, event);
    front.headingX = event.headingX;
    front.headingZ = event.headingZ;
    front.offset = Math.max(-event.reach, Math.min(event.reach, (t - event.start) * event.speed - event.reach));
    front.halfWidth = event.halfWidth;
    front.peak = t >= event.start && t < event.end ? event.peak : 0;
    front.speed = event.speed;
    front.index = event.index;
    wind.whiteout = chasmFrontAt(front, centerX, centerZ);

    // Wind leads the dense powder. Between fronts the exposed summit still
    // has a crosswind, with smaller, continuous changes in speed and bearing.
    const lead = Math.max(0, 1 - Math.abs(front.offset) / (1.65 * event.halfWidth));
    const pressure = lead * lead * (3 - 2 * lead);
    const baseline = .44 + .055 * Math.sin(t * .74 + phase) + .043 * Math.sin(t * .29 - phase);
    wind.gust = baseline + (1 - baseline) * pressure;
    const speed = 3.9 + 5.9 * (wind.gust - .34) + .28 * event.speed * pressure;
    const turn = Math.min(1, Math.max(0, (t - event.start) / 3.4));
    const heading = event.heading - event.turn * (1 - turn * turn * (3 - 2 * turn))
      + .081 * Math.sin(t * .52 + phase) + .052 * Math.cos(t * .87 - phase);
    wind.x = Math.cos(heading) * speed;
    wind.z = Math.sin(heading) * speed;
  }
  update(0);
  return { seed, wind, front, update };
}

export { chasmFrontAt, createChasmWind };
