import { layeredLevel } from './layered-level.js';
import { addBayouCollision, createBayouLayout } from '../../maps/official/bayou/bayou-layout.js';
import { createBayouHostageBots, createBayouRoundMap } from '../../maps/official/bayou/bayou-round-map.js';
import { addIsotopeCollision, createIsotopeLayout } from '../../maps/official/isotope/isotope-layout.js';
import { createIsotopeRoundMap } from '../../maps/official/isotope/isotope-round-map.js';
import { addNightshiftCollision, createNightshiftLayout } from '../../maps/official/nightshift/nightshift-layout.js';
import { createNightshiftHostageBots, createNightshiftRoundMap } from '../../maps/official/nightshift/nightshift-round-map.js';
import { addNocturneCollision, createNocturneLayout } from '../../maps/official/nocturne/nocturne-layout.js';
import { createNocturneHostageBots, createNocturneRoundMap } from '../../maps/official/nocturne/nocturne-round-map.js';
import { addSwitchbackCollision, createSwitchbackLayout } from '../../maps/official/switchback/switchback-layout.js';
import { createSwitchbackHostageBots, createSwitchbackRoundMap } from '../../maps/official/switchback/switchback-round-map.js';

// Only the local renderer installs movable panes and doors. Snapshot clients
// open those fittings so every seat sees the same passages as this host.
export const interactiveScenarios = {
  bayou: {
    level: physics => layeredLevel(physics, createBayouLayout, addBayouCollision),
    round: createBayouRoundMap,
    rescueBots: createBayouHostageBots,
  },
  isotope: {
    level: physics => layeredLevel(physics, createIsotopeLayout, addIsotopeCollision),
    round: createIsotopeRoundMap,
  },
  nightshift: {
    level: physics => layeredLevel(physics, createNightshiftLayout, addNightshiftCollision),
    round: createNightshiftRoundMap,
    rescueBots: createNightshiftHostageBots,
  },
  nocturne: {
    level: physics => layeredLevel(physics, createNocturneLayout, addNocturneCollision),
    round: createNocturneRoundMap,
    rescueBots: createNocturneHostageBots,
  },
  switchback: {
    level: physics => layeredLevel(physics, createSwitchbackLayout, addSwitchbackCollision),
    round: createSwitchbackRoundMap,
    rescueBots: createSwitchbackHostageBots,
  },
};
