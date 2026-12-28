import '../mods.js';
import { worlds } from '../maps/official/worlds.js';

window.CPGameplayBuild = 'chokepoint-1.0.0';
window.CPBotModelHash = 'b9d0b8fd9eaa6d3f190831f7600dea5e872e48ee5757b07afdec0c4f17b80328';

function worldFor([width, depth]) {
  const x = width / 2, z = depth / 2;
  return {
    bounds: [-x-2,x+2,-z-2,z+2],
    min: [-x-2,-6,-z-2], max: [x+2,30,z+2],
    shadow: [[-x,-1,-z],[x,12,z],[-x-6,-6,-z-6],[x+6,30,z+6]]
  };
}

async function officialPackage(map) {
  const response = await fetch('maps/official/'+map.id+'/'+map.id+'.cpmap');
  if (!response.ok) throw Error('Map unavailable / Carte indisponible');
  const text = await response.text();
  const data = ChokepointMods.parse(text);
  if (data.format!==map.package || data.id!=='mod-'+map.id ||
      data.version!==map.version || await ChokepointMods.digest(text)!==map.hash)
    throw Error('Map package mismatch / Version de carte incompatible');
  return data;
}

async function enter() {
  const query = new URLSearchParams(location.search);
  const id = query.get('map');
  const variant = query.get('variant');
  if (!id) return location.replace('./index.html');

  // Only official IDs from the built-in catalog select executable modules.
  const mod = id.startsWith('mod-');
  const installed = mod ? await ChokepointMods.get(id) : null;
  const catalog = !mod || installed?.format==='cpmap/2' ? await (await fetch('registry.json')).json() : [];
  if (installed) ChokepointMods.applyPresentation(installed,catalog);
  const map = mod ? installed : catalog.find(row=>row.id===id);
  const mission = map?.variants.find(row => row.id === variant);
  if (!mission || (!mod && !Object.hasOwn(worlds,id))) throw Error('Mission unavailable / Mission indisponible');
  const data = mod ? await ChokepointMods.load(id,map.hash) :
    map.package ? await officialPackage(map) : null;
  const v2 = data?.format==='cpmap/2';
  // Proving Grounds keeps its authored drills and adds a separate team session
  // on the same geometry. Only this built-in map accepts that switch.
  const scrimmage = id === 'proving-grounds' && variant === 'practice' && query.get('scrimmage') === '1';
  const mode = scrimmage ? 'defusal' : mission.objective || variant;
  window.__CHOKEPOINT_MAP = {
    ...mission, variant, id, mode, mapNames:map.names,
    ...(scrimmage && {scrimmage:true,objective:'defusal',defaultBots:'tactical',
      names:{en:'Retake pit · Bomb defusal',fr:'Fosse · Désamorçage'},
      briefing:{
        en:'Fight for the central floor mark in the retake pit. Mercs plant the C4 there. Spec-Ops defend it or defuse the bomb.',
        fr:'Prenez le contrôle du centre de la fosse. Les Mercs posent le C4 sur la marque au sol. Les Spec-Ops protègent le site ou désamorcent la bombe.'
      }}),
    mod, hash:map.hash, version:map.version,
    legacyBuild:map.legacyBuild,
    cellSize: data?.kit === 'harbor/1' ? .5 : .75,
    worldBox: v2 ? data.world : mod ? worldFor(data.size) : worlds[id]
  };
  CZMapLanguage.openMap(window.__CHOKEPOINT_MAP);
  if (!mod && CPMapLinks.isMission(map,mission) && !query.has('playback') && !query.has('localMatch')) {
    window.CPMissions = {
      nextMissionURL: () => CPMapLinks.nextMissionURL(catalog,window.__CHOKEPOINT_MAP,CZMapLanguage.language)
    };
  }
  await import('../crossing.js');
  await import('../game-bridge.js');

  // Initialize shared state before registering objective handlers.
  await import('./rules/simulation.js');
  const { startGame, communityServices } = await import('./runtime.js');
  const scene = data?.kit==='harbor/1' ?
    (await import('../maps/community/v2/harbor-scene.js')).createHarbor(data,variant) :
    data?.kit==='district/1' ?
    (await import('../maps/community/v2/district-scene.js')).createDistrict(communityServices(),data,variant) :
    data?.kit==='landscape/1' ?
    (await import('../maps/community/v2/landscape-scene.js')).createLandscape(communityServices(),data) :
    v2 ?
    (await import('../maps/community/v2/scene.js')).createScene(communityServices(),data,variant) :
    mod ?
    (await import('../maps/community/scene.js')).createScene(communityServices(),data,variant) :
    (await import('../maps/official/' + id + '/scene.js')).createScene(mode);
  await startGame(scene);
}

enter().catch(error => {
  window.__fatal = error?.stack || String(error);
  console.error(error);
  const boot = document.getElementById('boot');
  const message = document.createElement('p');
  message.textContent = error.message;
  const back = document.createElement('a');
  back.href = 'index.html';
  back.className = 'btn';
  back.textContent = CZMapLanguage.language === 'fr' ? 'Retour aux cartes' : 'Back to maps';
  boot.replaceChildren(message, back);
  boot.hidden = false;
  boot.className = '';
});
