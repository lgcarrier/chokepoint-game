// The C preview uses its own atlas cache. First-person artwork stays shared.
import { createVintageAssets } from './atlas.js';
export const VintageAssets = createVintageAssets('/__tailored/');
