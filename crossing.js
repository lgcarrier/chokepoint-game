// Shared by the launcher during its existing music fade and by the selected
// map before the engine starts. No renderer, audio context or load gate of its own.
(() => {
  'use strict';
  const rainy = {rainstorm:'rain'};
  const wintry = {...rainy, winter:'snow', snow:'snow', snowstorm:'snow'};
  const scenes = {
    "sandstone": {
      "ops": "sonder_9",
      "mrc": "free_rifles",
      "weather": "none", "weatherByLayer": {sandstorm:'sand'},
      "haze": "#21140a",
      "landmark": [
        "Pont de pierre",
        "Stone bridge"
      ],
      "poster": "backgrounds/sandstone.webp",
      "deck": "loading/sandstone.webp"
    },
    "beton": {
      "ops": "navtac", "mrc": "red_cell", "weather": "none", "weatherByLayer": wintry, "haze": "#484238",
      "landmark": ["Jardin sur le toit · Site A", "Rooftop garden · Site A", "A"],
      "hostage": "janitor", "exit": ["Quai du fleuve", "Riverfront quay"],
      "poster": "vintage-maps/beton.jpg", "deck": "loading/decks/beton.webp"
    },
    "ruelle": {
      "ops": "gi_7", "mrc": "red_cell", "weather": "none", "weatherByLayer": rainy, "haze": "#36201a",
      "landmark": ["Cour arrière · Site A", "Backyard · Site A", "A"],
      "hostage": "janitor", "exit": ["Intersection sud", "South intersection"],
      "poster": "vintage-maps/ruelle.jpg", "deck": "loading/decks/ruelle.webp"
    },
    "sugar-shack": {
      "ops": "navtac", "mrc": "free_rifles", "weather": "none", "weatherByLayer": wintry, "haze": "#423527",
      "landmark": ["Salle à manger", "Dining hall"],
      "hostage": "quebec_guide", "exit": ["Fourgonnettes", "Grove vans"],
      "poster": "vintage-maps/sugar-shack.jpg", "deck": "loading/decks/sugar-shack.webp"
    },
    "caldera": {
      "ops": "navtac", "mrc": "free_rifles", "weather": "none", "haze": "#21364a",
      "weatherByLayer": {"rainstorm":"rain", "coastal-rain":"rain"},
      "landmark": ["Terrasse de la chapelle · Site A", "Chapel terrace · Site A", "A"],
      "rescueLandmark": ["Place du village", "Village square"],
      "hostage": "marina", "exit": ["Quai du port", "Harbor landing"],
      "poster": "loading/posters/caldera.webp", "deck": "loading/decks/caldera.webp"
    },
    "monsoon": {
      "ops": "navtac", "mrc": "free_rifles", "weather": "rain", "haze": "#123337",
      "weatherByLayer": {"coastal-wind":"none", "heat-wave":"none"},
      "landmark": ["Bungalows du spa · Site B", "Spa bungalows · Site B", "B"],
      "rescueLandmark": ["Bungalows du spa", "Spa bungalows"],
      "hostage": "marina", "exit": ["Quai d’arrivée", "Arrival pier"],
      "poster": "loading/posters/monsoon.webp", "deck": "loading/decks/monsoon.webp"
    },
    "medina": {
      "ops": "sonder_9", "mrc": "free_rifles", "weather": "none", "haze": "#492916",
      "weatherByLayer": {"rainstorm":"rain", "tropical-storm":"rain", "coastal-rain":"rain"},
      "landmark": ["Toits de la tannerie · Site A", "Tannery rooftops · Site A", "A"],
      "rescueLandmark": ["Cour du riad", "Riad courtyard"],
      "hostage": "marina", "exit": ["Porte sud", "South gate"],
      "poster": "loading/posters/medina.webp", "deck": "loading/decks/medina.webp",
      "views": {"hostage":"riad", "medina_gallery_hold":"gallery", "medina_rooftop_sweep":"roofs"}
    },
    "gorge": {
      "ops": "navtac", "mrc": "free_rifles", "weather": "none", "weatherByLayer": rainy, "haze": "#16302b",
      "landmark": ["Parvis de l’église", "Church courtyard"],
      "hostage": "brother_matteo", "exit": ["Quai d’extraction", "Extraction dock"],
      "poster": "vintage-maps/gorge.jpg", "deck": "loading/decks/gorge.webp"
    },
    "spillway": {
      "ops": "c_squadron",
      "mrc": "jackal_crew",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#132c32",
      "landmark": ["Pont de service", "Service bridge"],
      "hostage": "janitor",
      "exit": ["Poste de commande", "Control station"],
      "poster": "vintage-maps/spillway.jpg",
      "deck": "loading/decks/spillway.webp"
    },
    "abyss": {
      "ops": "navtac", "mrc": "red_cell", "first": "OPS",
      "weather": "bubbles", "haze": "#062b44",
      "landmark": ["Restaurant panoramique", "Reef restaurant", "B"],
      "hostage": "field_biologist", "exit": ["Billetterie", "Ticket atrium"],
      "poster": "vintage-maps/abyss.jpg", "deck": "loading/decks/abyss.webp"
    },
    "line42": {
      "ops": "gi_7", "mrc": "red_cell", "weather": "none", "weatherByLayer": rainy, "hour": 19, "haze": "#162635",
      "landmark": ["Quai ouest", "West platform", "B"],
      "hostage": "janitor", "exit": ["Poste de contrôle", "Transit Control"],
      "poster": "vintage-maps/line42.jpg", "deck": "loading/decks/line42.webp"
    },
    "dry-dock": {
      "ops": "navtac",
      "mrc": "jackal_crew",
      "weather": "embers",
      "haze": "#10202a",
      "landmark": [
        "Viaduc de pierre",
        "Stone viaduct"
      ],
      "poster": "loading/posters/dry-dock.webp",
      "deck": "loading/decks/dry-dock.webp"
    },
    "chasm": {
      "ops": "c_squadron",
      "mrc": "cold_front",
      "weather": "snow",
      "haze": "#1c2337",
      "landmark": [
        "Sanctuaire de la cloche",
        "Bell sanctuary"
      ],
      "first": "MRC",
      "poster": "loading/posters/chasm.webp",
      "deck": "loading/decks/chasm.webp"
    },
    "aurora": {
      "ops": "c_squadron", "mrc": "cold_front", "weather": "none", "hour": 0, "haze": "#18283b",
      "weatherByLayer": {"rainstorm":"rain","coastal-rain":"rain","tropical-storm":"rain","tropical-rainstorm":"rain",
        "winter":"snow","snow":"snow","snowstorm":"snow"},
      "landmark": ["Dôme de cryogénie · Site A", "Cryo dome · Site A", "A"],
      "rescueLandmark": ["Aire des chenillettes", "Snowcat pad"],
      "hostage": "field_biologist", "exit": ["Bunker nord", "North bunker"],
      "poster": "loading/posters/aurora.webp", "deck": "loading/decks/aurora.webp"
    },
    "whiteout": {
      "ops": "c_squadron",
      "mrc": "cold_front",
      "weather": "none", "weatherByLayer": {snowstorm:'snow'},
      "haze": "#18283b",
      "landmark": [
        "Épave du cargo",
        "Cargo plane wreck"
      ],
      "poster": "backgrounds/whiteout.webp",
      "deck": "loading/decks/whiteout.webp"
    },
    "isotope": {
      "ops": "sonder_9",
      "mrc": "red_cell",
      "weather": "rain",
      "haze": "#0b292c",
      "landmark": [
        "Cour des silos",
        "Silo yard"
      ],
      "first": "MRC",
      "poster": "loading/posters/isotope.webp",
      "deck": "loading/decks/isotope.webp"
    },
    "bayou": {
      "ops": "gi_7",
      "mrc": "free_rifles",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#070e0d",
      "landmark": [
        "Scierie des cyprès",
        "Cypress sawmill"
      ],
      "hostage": "field_biologist",
      "exit": [
        "Quai des hydroglisseurs",
        "Airboat landing"
      ],
      "poster": "backgrounds/bayou.webp",
      "deck": "loading/bayou.webp"
    },
    "nocturne": {
      "ops": "gi_7",
      "mrc": "jackal_crew",
      "weather": "embers",
      "haze": "#211325",
      "landmark": [
        "Manoir du vigneron",
        "Winemaker’s manor"
      ],
      "hostage": "vera_vesper",
      "exit": [
        "Pont du village",
        "Village bridge"
      ],
      "first": "MRC",
      "poster": "loading/posters/nocturne.webp",
      "deck": "loading/decks/nocturne.webp"
    },
    "nightshift": {
      "ops": "navtac",
      "mrc": "cold_front",
      "weather": "snow",
      "haze": "#111932",
      "landmark": [
        "Atrium vitré",
        "Glass atrium"
      ],
      "hostage": "janitor",
      "exit": [
        "Parvis sud",
        "South plaza"
      ],
      "poster": "loading/posters/nightshift.webp",
      "deck": "loading/decks/nightshift.webp"
    },
    "switchback": {
      "ops": "c_squadron",
      "mrc": "free_rifles",
      "weather": "rain",
      "haze": "#16211e",
      "landmark": [
        "Véranda du manoir",
        "Manor veranda"
      ],
      "hostage": "quebec_guide",
      "exit": [
        "Stationnement",
        "Road turnout"
      ],
      "first": "MRC",
      "poster": "loading/posters/switchback.webp",
      "deck": "loading/decks/switchback.webp"
    },
    "marquee": {
      "ops": "c_squadron",
      "mrc": "jackal_crew",
      "weather": "embers",
      "haze": "#260c12",
      "landmark": [
        "Grand foyer",
        "Grand foyer"
      ],
      "hostage": "magician",
      "exit": [
        "Limousine du théâtre",
        "Theatre limousine"
      ],
      "poster": "backgrounds/marquee.webp",
      "deck": "loading/decks/marquee.webp"
    },
    "canopy": {
      "ops": "navtac",
      "mrc": "free_rifles",
      "weather": "none", "weatherByLayer": {...rainy, 'tropical-rainstorm':'rain', tropical_rainstorm:'rain'},
      "haze": "#10281f",
      "landmark": [
        "Hangar radio",
        "Radio hangar"
      ],
      "hostage": "professor_hawthorne",
      "exit": [
        "Clairière sud",
        "Southern clearing"
      ],
      "first": "MRC",
      "poster": "backgrounds/canopy.webp",
      "deck": "loading/decks/canopy.webp"
    },
    "cloister": {
      "ops": "gi_7",
      "mrc": "free_rifles",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#262416",
      "landmark": [
        "Cour du clocher",
        "Bell courtyard"
      ],
      "hostage": "brother_matteo",
      "exit": [
        "Porte du village",
        "Village gate"
      ],
      "poster": "loading/posters/cloister.webp",
      "deck": "loading/decks/cloister.webp"
    },
    "bastion": {
      "ops": "navtac",
      "mrc": "red_cell",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#0d2430",
      "landmark": [
        "Pont de la citerne",
        "Cistern bridge"
      ],
      "hostage": "marina",
      "exit": [
        "Parapet nord",
        "North parapet"
      ],
      "first": "MRC",
      "poster": "loading/posters/bastion.webp",
      "deck": "loading/decks/bastion.webp"
    },
    "basilique": {
      "ops": "gi_7",
      "mrc": "red_cell",
      "weather": "none", "weatherByLayer": wintry,
      "haze": "#301914",
      "landmark": [
        "Parvis du sanctuaire",
        "Sanctuary steps"
      ],
      "exit": [
        "Fourgons du boulevard",
        "Boulevard vans"
      ],
      "poster": "loading/posters/basilique.webp",
      "deck": "loading/decks/basilique.webp"
    },
    "frontenac": {
      "ops": "c_squadron",
      "mrc": "free_rifles",
      "weather": "none", "weatherByLayer": {...wintry, autumn:'leaves'},
      "haze": "#151b2f",
      "landmark": [
        "Terrasse des Flocons",
        "Terrasse des Flocons"
      ],
      "art": "frimas",
      "hostage": "quebec_guide",
      "exit": [
        "P’tit Grelot",
        "P’tit Grelot"
      ],
      "poster": "backgrounds/frimas.webp",
      "deck": "loading/frimas.webp"
    },
    "tarmac": {
      "ops": "c_squadron",
      "mrc": "jackal_crew",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#15162b",
      "landmark": [
        "Passerelle vitrée",
        "Glass jetway"
      ],
      "hostage": "tourist_handbag",
      "exit": [
        "Fourgons du débarcadère",
        "Curbside vans"
      ],
      "first": "MRC",
      "poster": "backgrounds/tarmac.webp",
      "deck": "loading/decks/tarmac.webp"
    },
    "ferry": {
      "ops": "navtac", "mrc": "jackal_crew", "weather": "none", "weatherByLayer": wintry, "haze": "#172c43",
      "landmark": ["Cafétéria · Site A", "Passenger lounge · Site A", "A"],
      "hostage": "janitor", "exit": ["Poupe", "Stern apron"],
      "poster": "vintage-maps/ferry.jpg", "deck": "loading/decks/ferry.webp"
    },
    "rig09": {
      "ops": "navtac",
      "mrc": "cold_front",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#111e2a",
      "landmark": [
        "Tour de forage",
        "Derrick"
      ],
      "hostage": "sleep_deprived_technician",
      "exit": [
        "Quai de ravitaillement",
        "Supply dock"
      ],
      "first": "MRC",
      "poster": "loading/posters/rig09.webp",
      "deck": "loading/decks/rig09.webp"
    },
    "yokocho": {
      "ops": "gi_7", "mrc": "jackal_crew", "first": "MRC",
      "weather": "rain", "weatherByLayer": {...wintry, 'coastal-wind':'none'}, "hour": 0, "haze": "#28152e",
      "landmark": ["Passerelle du Shōtengai","Shotengai Bridge"], "hostage": "dr_nakamura",
      "exit": ["Station de taxis","Taxi stand"],
      "poster": "vintage-maps/yokocho.jpg", "deck": "loading/decks/yokocho.webp"
    },
    "kowloon": {
      "ops": "gi_7",
      "mrc": "red_cell",
      "weather": "rain", "weatherByLayer": {'coastal-wind':'none','maritime-wind':'none'}, "hour": 0,
      "haze": "#071a1e",
      "landmark": [
        "Marché de nuit",
        "Night market"
      ],
      "hostage": "dr_nakamura",
      "exit": [
        "Intersection sud",
        "South junction"
      ],
      "poster": "backgrounds/kowloon.webp",
      "deck": "loading/kowloon.webp"
    },
    "proving-grounds": {
      "ops": "sonder_9",
      "mrc": "cold_front",
      "weather": "none", "weatherByLayer": rainy,
      "haze": "#152126",
      "landmark": [
        "Rotonde de l’arsenal",
        "Armoury rotunda"
      ],
      "poster": "loading/posters/proving-grounds.webp",
      "deck": "loading/decks/proving-grounds.webp"
    }
  };
  // A solo briefing can take the squad along a different route on the same map.
  const routes = {
    caldera_rooftop_watch:['Cave à vin · Site B','Wine cellar · Site B','B'],
    caldera_cliff_breach:['Terrasse de la chapelle · Site A','Chapel terrace · Site A','A'],
    spillway_penstock_watch:['Pont de service','Service bridge'],
    spillway_powerhouse_breach:['Salle des machines · Site B','Turbine hall · Site B','B'],
    sandstone_mid_control:['Doubles portes','Double gates'],
    sandstone_desert_split:['Belvédère · Site A','Overlook · Site A','A'],
    medina_gallery_hold:['Galerie de cèdre · Site B','Cedar gallery · Site B','B'],
    medina_rooftop_sweep:['Toits de la tannerie · Site A','Tannery rooftops · Site A','A'],
    aurora_skybridge_hold:['Passerelle vitrée','Glass skybridge'],
    aurora_blackout_breach:['Dôme de cryogénie · Site A','Cryo dome · Site A','A'],
    whiteout_blackbox:['Pont suspendu','Suspension bridge'],
    whiteout_ice_breach:['Grottes de glace · Site B','Ice caves · Site B','B'],
    'vent-blitz':['Conduit du réacteur · Site B','Reactor vent · Site B','B'],
    'core-retake':['Enceinte inférieure · Site B','Lower chamber · Site B'],
    bayou_silent_extract:['Passerelle de la scierie','Sawmill boardwalk'],
    bayou_culvert_ambush:['Sous le pont couvert','Under the covered bridge'],
    nocturne_night_extract:['Ruelle des Oliviers','Olive lane'],
    nocturne_manor_siege:['Balcon du manoir','Manor balcony'],
    beton_skybridge_watch:['Passerelle vitrée','Glass skybridge'],
    beton_garage_breach:['Duplex · Site B','Duplex · Site B','B'],
    ruelle_balcony_watch:['Passerelle · Site A','Apartment bridge · Site A','A'],
    ruelle_cellar_infil:['Sous-sol · Site A','Cellar · Site A','A'],
    sugar_boiler_hold:['Évaporateurs · Site A','Boiler barn · Site A','A'],
    sugar_forest_flank:['Érablière · Site A','Maple grove · Site A','A'],
    gorge_church_siege:['Pont nord','North arch bridge'],
    gorge_high_ground_hold:['Clocher','Bell tower'],
    monsoon_service_intercept:['Ponts du lagon','Lagoon bridges'],
    monsoon_bungalow_sweep:['Bungalows du spa · Site B','Spa bungalows · Site B','B'],
    abyss_pipe_extract:['Restaurant panoramique','Reef restaurant'],
    abyss_catwalk_lockdown:['Passerelle de filtration','Filtration catwalk'],
    line42_platform_hold:['Passerelle · Site B','Footbridge · Site B','B'],
    line42_turnstile_breach:['Quai ouest · Site B','West platform · Site B','B'],
    nightshift_after_hours:['Bureau de la direction','Executive suite'],
    nightshift_hostile_takeover:['Aile de la direction','Executive wing'],
    switchback_sewer_breach:['Collecteur pluvial','Storm drain'],
    switchback_glass_siege:['Véranda du manoir','Manor veranda'],
    marquee_encore_escape:['Atelier de décors','Scenery workshop'],
    marquee_box_seat:['Passerelle des cintres','Fly tower catwalk'],
    canopy_hangar_snatch:['Poste radio','Radio station'],
    canopy_aqueduct_hold:['Portes de l’aqueduc','Aqueduct gates'],
    cloister_vintage_hold:['Portes du chai','Cellar doors'],
    cloister_abbey_split:['Clocher · Site A','Bell tower · Site A','A'],
    bastion_courtyard_hold:['Passerelle de la citerne','Cistern walkway'],
    bastion_zodiac_assault:['Tour de guet · Site A','Watchtower · Site A','A'],
    basilique_dome_hold:['Portique de la basilique','Basilica portico'],
    basilique_autumn_assault:['Nef · Site B','Nave · Site B','B'],
    frontenac_crypt_read:['Terrasse des Flocons','Terrasse des Flocons'],
    frontenac_funicular_breach:['Funiculaire · Site B','Funicular · Site B','B'],
    tarmac_jetway_hold:['Rampe de l’avion','Boarding ramp'],
    tarmac_conveyor_breach:['Convoyeurs · Site B','Baggage belts · Site B','B'],
    ferry_bridge_watch:['Pont-garage · Site B','Vehicle deck · Site B','B'],
    ferry_stern_breach:['Salle des machines','Engine room','B'],
    rig09_helipad_defense:['Tour de contrôle','Control tower'],
    rig09_rhib_assault:['Galerie de conduites · Site B','Pipe gallery · Site B','B'],
    yokocho_rain_sweep:['Karaoké · Site B','Karaoke hall · Site B'],
    yokocho_neon_breach:['Salle d’arcade · Site A','Arcade · Site A','A'],
    kowloon_catwalk_watch:['Passerelle du marché','Market catwalk'],
    kowloon_subway_breach:['Métro · Site B','Subway · Site B','B']
  };
  // Default art remains available for packages without a custom loading scene.
  const community = {
    ops:'gi_7', mrc:'red_cell', weather:'embers', haze:'#1d2622',
    landmark:['Préparation du terrain','Preparing the field'],
    hostage:'field_biologist', exit:['Zone de sauvetage','Rescue zone'],
    poster:'vintage-squad.jpg', deck:scenes.cloister.deck
  };
  const sceneFor = id => id?.startsWith('mod-') ? community : scenes[id];
  const assets = new URL('assets/launcher/', document.baseURI);
  const language = window.CZMapLanguage;
  const t = (fr, en) => language.language === 'fr' ? fr : en;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const percentKey = 'chokepoint.crossing-percent.v1';
  function showPercent() {
    try { return localStorage.getItem(percentKey) !== '0'; }
    catch { return true; }
  }
  const preference = document.getElementById('crossing-percent');
  if (preference) {
    const sync = () => { preference.checked = showPercent(); };
    sync();
    addEventListener('pageshow', sync);
    addEventListener('storage', event => {
      if (!event.key || event.key === percentKey) sync();
    });
    preference.addEventListener('change', () => {
      const status = document.getElementById('status');
      try {
        localStorage.setItem(percentKey, preference.checked ? '1' : '0');
        status.textContent = '';
      } catch {
        sync();
        status.textContent = t('Impossible de sauvegarder ce choix dans votre navigateur.', 'Could not save this preference in your browser.');
      }
    });
  }

  function element(parent, className, text) {
    const el = document.createElement('div');
    el.className = className;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }

  function crossingSide(map, mode, params, entering, scene) {
    if (map.side) return map.side;
    if (mode === 'practice' || mode === 'uplink') return 'OPS';
    const team = params.get('team')?.toUpperCase();
    if (team === 'MRC') return 'MRC';
    if (team === 'OPS' || team === 'VIP') return 'OPS';
    // Show the opening lineup while a private room connects. A custom seat
    // can still change sides in the lobby, before the host starts play.
    const match = params.get('localMatch'), access = params.get('private');
    if (match === 'coop' || match === 'versus') {
      if (access === 'host') {
        try {
          if (JSON.parse(sessionStorage.getItem('frimas.setup'))?.team === 'MRC') return 'MRC';
        } catch { /* Storage is optional. */ }
        return 'OPS';
      }
      if ((access === 'join' || access === 'guest') && !params.has('slot'))
        return match === 'versus' ? 'MRC' : 'OPS';
    }
    // Before team selection, alternate the illustrated perspective per match.
    // The menu only reads it. Commit on map entry, never on a cancelled fade.
    const key = 'chokepoint.crossing-side.v1.' + map.id + '.' + mode;
    const first = mode === 'defusal' && scene.first === 'MRC' ? 'MRC' : 'OPS';
    let previous;
    try { previous = sessionStorage.getItem(key); }
    catch { return first; }
    const side = previous === 'MRC' ? 'OPS' : previous === 'OPS' ? 'MRC' : first;
    if (entering) {
      try { sessionStorage.setItem(key, side); }
      catch { /* Storage may be full. Keep the side already shown in the menu. */ }
    }
    return side;
  }

  function mapTitle(title, label) {
    const name = element(title, 'cp-crossing-name');
    name.setAttribute('role', 'img');
    name.setAttribute('aria-label', label);
    const words = label.toUpperCase().split(' ');
    const lines = [words.join(' ')];
    if (label.length > 12 && words.length > 1) {
      const middle = Math.ceil(words.length / 2);
      lines.splice(0, 1, words.slice(0, middle).join(' '), words.slice(middle).join(' '));
    }
    const longest = Math.max(...lines.map(line => line.length));
    name.classList.toggle('cp-short', longest <= 6 && lines.length === 1);
    name.classList.toggle('cp-double', lines.length === 2);
    name.classList.toggle('cp-wide', longest > 11);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', lines.length === 2 ? '0 0 660 246' : '0 0 660 164');
    svg.setAttribute('aria-hidden','true');
    lines.forEach((line,i) => {
      const text = document.createElementNS(ns, 'text');
      text.setAttribute('y', lines.length === 2 ? 104 + i * 136 : 159);
      text.setAttribute('textLength', 655 * line.length / longest);
      text.setAttribute('lengthAdjust','spacingAndGlyphs');
      text.textContent = line;
      svg.append(text);
    });
    name.append(svg);
  }

  function crossingHour(params, fallback) {
    const raw = params.get('hour') ?? params.get('timeOfDay');
    return /^(?:[01]?\d|2[0-3])$/.test(raw ?? '') ? Number(raw) : fallback;
  }

  // The launcher and boot both choose a single poster before requesting art.
  // Keep the hour separate from precipitation so a storm can continue after dark.
  function atmosphere(root, map, scene, params) {
    const id = map.presentation || map.id;
    const layer = params.get('layer') ?? params.get('weather');
    const selected = crossingHour(params, null);
    const layers = scene.weatherByLayer;
    const fixed = !layers;
    // Fixed environments retain their own weather and illustration. Local time
    // only colours the light passing through the scene, never the simulation.
    const hour = selected ?? scene.hour ?? (fixed ? new Date().getHours() : 12);
    const night = hour < 6 || hour > 18;
    const phase = night ? 'night' : hour === 6 ? 'dawn' : hour === 18 ? 'dusk' : 'day';
    const twilight = phase === 'dawn' || phase === 'dusk';
    const weather = map.loading?.arid && layer === 'sandstorm' ? 'sand' :
      layers && Object.hasOwn(layers, layer) ? layers[layer] : scene.weather;
    const shower = layer === 'coastal-rain';
    let sky = weather === 'rain' ? (shower ? 'rain' : 'storm') :
      weather === 'snow' && layer === 'snowstorm' ? 'blizzard' :
      weather === 'none' ? 'wind' : weather;
    let light = twilight ? 'twilight' : phase;
    let poster = scene.poster;
    let deck = scene.deck;
    if (fixed) {
      root.dataset.ambient = 'true';
    } else if (scene === scenes.monsoon) {
      sky = layer === 'coastal-wind' ? 'day' : layer === 'heat-wave' ? 'heat' :
        shower ? 'rain' : 'storm';
      if (phase === 'day') light = sky;
      if (light !== 'storm') poster = 'loading/posters/monsoon-' + light + '.webp';
    } else if (scene === scenes.aurora) {
      // Heavy cloud hides the northern lights. Light winter flurries do not.
      const storm = sky === 'blizzard' || sky === 'storm';
      if (layer === 'heat-wave' || layer === 'summer') sky = 'heat';
      if (storm || (!night && weather === 'rain')) light = night ? 'storm' : 'overcast';
      else if (phase === 'day' && sky === 'heat') light = 'heat';
      if (light !== 'night') poster = 'loading/posters/aurora-' + light + '.webp';
    } else if (scene === scenes.caldera || scene === scenes.medina) {
      if (layer === 'heat-wave' || (scene === scenes.caldera && layer === 'summer')) sky = 'heat';
      if (!night && weather === 'rain') light = 'rain';
      else if (phase === 'day' && sky === 'heat') light = 'heat';
      const view = scene.views?.[map.variant];
      const suffix = (view ? '-' + view : '') + (light === 'day' ? '' : '-' + light);
      poster = scene.poster.replace('.webp', suffix + '.webp');
    } else {
      // Keep the original key art for the authored setting. The alternate
      // views are photographed in the map with its own lights and reflections.
      const season = scene === scenes.frontenac && (layer === 'summer' || layer === 'autumn');
      if (season) sky = layer;
      if (phase === 'day') {
        if (season) light = layer;
        else if (weather !== 'none') light = weather;
      }
      // Rain in Québec City uses the summer landscape, including after dark.
      if (scene === scenes.frontenac && (season || weather === 'rain')) {
        deck = 'loading/decks/frimas-terrace.webp';
        if (phase !== 'day') light = (layer === 'autumn' ? 'autumn-' : 'summer-') + light;
      }
      if (selected !== null || season || weather !== scene.weather) {
        poster = 'loading/posters/' + id + '-' + light + '.webp';
      }
    }
    Object.assign(root.dataset, {phase, light, sky, weather});
    // Carry the sun (or moon) across the frame between the fixed camera takes.
    const angle = (hour - (night ? 0 : 12)) * Math.PI / 12;
    root.style.setProperty('--azimuth', (62 + 34 * Math.sin(angle)).toFixed(1) + '%');
    const prefix = map.loading ? '' : assets;
    root.style.setProperty('--poster', 'url("' + prefix + poster + '")');
    root.style.setProperty('--deck', 'url("' + prefix + deck + '")');
    element(root, 'cp-air');
    if (weather !== 'none') {
      root.style.setProperty('--weather', 'url("' + assets + 'loading/' + weather + '.webp")');
      element(root, 'cp-sky');
    }
  }

  function create(parent, map, params) {
    // Loading data comes from the same validated entry on departure and boot.
    const scene = map.loading ? {...community, ...map.loading} : sceneFor(map.presentation || map.id);
    const solo = map.group === 'solo', variant = map.variant;
    const mode = map.objective || (solo && variant !== 'practice' && scene.relays ? 'uplink' : variant);
    const side = crossingSide(map, mode, params, parent !== document.body, scene);
    const merc = side === 'MRC';
    const vip = mode === 'vip';
    const rescue = mode === 'hostage';
    const task = vip ? merc ? 'intercept' : 'escort' :
      rescue ? merc ? 'guard' : 'rescue' :
      mode !== 'defusal' ? mode : merc ? 'deliver' :
      solo && variant !== 'core-retake' ? 'hold' : 'disarm';
    const follower = merc ? null : vip ? 'vip' : rescue ? scene.hostage : null;
    const landmark = routes[variant] || (rescue && scene.rescueLandmark) || scene.landmark;
    const backup = !!map.side || (!!scene.backup && variant === scene.backup);
    const cat = map.id === 'kowloon' && !merc;
    const root = element(parent, 'cp-crossing');
    root.dataset.scene = scene.art || map.presentation || map.id;
    root.dataset.mode = mode;
    root.dataset.side = side;
    root.dataset.task = task;
    root.dataset.variant = variant;
    if (scene.signal) root.dataset.signal = scene.signal;
    root.style.setProperty('--haze', scene.haze);
    atmosphere(root, map, scene, params);
    const logo = element(root, 'cp-crossing-logo');
    logo.innerHTML = '<svg viewBox="0 0 750 136" aria-label="Chokepoint" role="img"><text y="131" textLength="750" lengthAdjust="spacingAndGlyphs">CHOKE<tspan>POINT</tspan></text></svg>';
    const title = element(root, 'cp-crossing-title');
    const objective = {
      intercept:t('Interception du VIP','VIP interception'),
      escort:t('Escorte de VIP','VIP escort'),
      guard:t('Garde des otages','Guard the hostages'),
      rescue:t('Sauvetage d’otages','Hostage rescue'),
      uplink:t('Mission de relais','Uplink mission'),
      practice:t('Entraînement','Training'),
      deliver:t('Pose de la bombe','Bomb planting'),
      hold:t('Défense du site','Site defence'),
      disarm:t('Désamorçage','Bomb defusal')
    }[task];
    const label = mode === 'uplink' ? objective : map.names?.[language.language] || objective;
    const custom = params.get('localMatch') === 'versus';
    const size = custom && /^([1-5])v([1-5])$/.exec(params.get('size'));
    const lineup = size ? size[1] + t(' c. ','v') + size[2] :
      custom && params.has('slot') ? t('Équipes personnalisées','Custom teams') : t('5 c. 5','5v5');
    element(title, 'cp-crossing-mode', solo ? 'Solo  /  ' + label : objective + '  /  ' + lineup);
    mapTitle(title, language.name(map.id));

    const deck = element(root, 'cp-deck');
    deck.setAttribute('aria-hidden', 'true');
    element(deck, 'cp-signal');
    element(deck, 'cp-signal-detail');
    element(deck, 'cp-destination');
    if (task === 'escort' && map.id === 'frontenac') element(deck, 'cp-lanterns');
    if (task === 'disarm') element(deck, 'cp-charge');
    if (task === 'deliver') element(deck, 'cp-site', landmark[2] || 'A');
    if (task === 'hold' || task === 'guard' || task === 'intercept') element(deck, 'cp-barricade');
    if (task === 'rescue' || task === 'escort') element(deck, 'cp-beacon');
    const route = element(deck, 'cp-route');
    const trailers = Number(!!follower) + Number(backup) + Number(cat);
    route.classList.toggle('cp-pair', trailers > 0);
    route.classList.toggle('cp-trio', trailers > 1);
    const markers = [];
    if (mode === 'uplink' || mode === 'practice') {
      for (const at of [19, 43, 78]) {
        const marker = element(route, mode === 'uplink' ? 'cp-relay' : 'cp-target');
        marker.style.left = at + '%';
        element(marker, 'cp-indicator');
        markers.push({marker,at});
      }
    }
    const trail = element(route, 'cp-trail');
    const party = element(route, 'cp-party');
    const steps = element(party, 'cp-steps');
    const cast = [];
    function actor(skin, role) {
      const frame = element(party, 'cp-figure ' + role);
      const strip = element(frame, 'cp-strip');
      const src = role === 'cp-follower' && rescue && scene.follower ?
        scene.follower : assets + 'loading/' + skin + '.webp';
      strip.style.backgroundImage = 'url("' + src + '")';
      cast.push({strip, cat:skin === 'whiskers', phase:cast.length * .375});
    }
    if (backup) actor(merc ? (scene.mrc === 'red_cell' ? 'jackal_crew' : 'red_cell') :
      (scene.ops === 'navtac' ? 'gi_7' : 'navtac'), 'cp-cover' + (follower ? ' cp-rear' : ''));
    if (follower) actor(follower, 'cp-follower');
    if (cat) actor('whiskers', 'cp-cat');
    actor(merc ? scene.mrc + (task === 'deliver' ? '-c4' : '') : scene.ops, 'cp-leader');
    const status = element(root, 'cp-crossing-status');
    status.setAttribute('role','status');
    const meter = element(root, 'cp-crossing-meter');
    const track = element(root, 'cp-crossing-track');
    track.setAttribute('aria-hidden','true');
    const bar = element(track,'cp-crossing-fill');
    let dataHint, sets;
    function preload(done,total) {
      if (!dataHint) {
        dataHint = element(title,'cp-crossing-data',t(
          'Environ 101 Mo de plus au premier chargement','About 101 MB extra on first load'));
        const advice = document.createElement('span');
        advice.textContent = t('Wi-Fi recommandé','Wi-Fi recommended');
        dataHint.append(' · ', advice);
      }
      sets = total && done < total ? done + ' / ' + total : null;
    }
    meter.hidden = !showPercent();
    meter.setAttribute('role','progressbar');
    meter.setAttribute('aria-label', t('Étape de chargement','Loading stage'));
    const team = {
      deliver:t('Mercenaires · Pose de la charge','Mercenaries · Bomb delivery'),
      disarm:t('Équipe de déminage','Defusal team'),
      hold:t('Défense du site','Site defence'),
      guard:t('Mercenaires · Accès bloqué','Mercenaries · Route blocked'),
      intercept:t('Mercenaires · Interception','Mercenaries · Interception'),
      rescue:rescue && !merc && t(...scene.exit),
      escort:vip && !merc && (solo ? t('Fourgons des coulisses','Backstage vans') : t(...scene.exit)),
      uplink:t('Point d’extraction','Extraction point'),
      practice:t('Mise en place des cibles','Setting up targets')
    }[task];
    function message(value) {
      if (value === 100) return task === 'escort' ? t('Escorte prête','Escort ready') : t('Carte prête','Map ready');
      if (value >= 92) return mode === 'uplink' ? team : t('Derniers préparatifs','Final preparations');
      if (mode === 'uplink' && scene.relays && value >= 12) {
        const index = value >= 66 ? 2 : value >= 50 ? 1 : 0;
        return t('Relais ','Relay ') + 'ABC'[index] + ' · ' + t(...scene.relays[index]);
      }
      if (value >= 82) return team;
      if (value >= 66) return t('Préparation de l’équipement','Preparing equipment');
      // Show these routes early. The equipment counter can occupy the
      // entire normal landmark stage on first load.
      if ((scene === scenes.caldera || scene === scenes.medina || scene === scenes.monsoon) && value >= 12)
        return task === 'rescue' && value >= 24 ? team : t(...landmark);
      if (value >= 34) return t(...landmark);
      return t('Ouverture de la carte','Opening map');
    }

    // Retarget from the *visible* stride, even if several milestones land in
    // one frame. Only transforms animate while the main thread builds the map.
    let target = -1, from = 0, startTime = 0, duration = 0, motion = [];
    function advance(value, instant = false) {
      if (value < target || (value === target && !instant)) return;
      // The compositor keeps running while synchronous level construction
      // stalls the document timeline. Reading getComputedTiming() here can
      // return a stale pose and rewind the crossing after a long task.
      const now = performance.now();
      const progress = duration ? Math.min(1, (now - startTime) / duration) : 1;
      from = Math.max(0, from + (target - from) * progress);
      startTime = now;
      target = value;
      for (const animation of motion) animation.cancel();
      motion = [];
      const distance = value - from;
      duration = instant || reduced.matches || !party.animate ? 0 :
        value === 100 ? 130 : Math.min(1750, distance * 46);
      function play(node, frames, options = {}) {
        const animation = node.animate(frames, {duration, fill:'backwards', ...options});
        animation.startTime = startTime;
        motion.push(animation);
        return animation;
      }
      function move(node, start, end) {
        node.style.transform = end;
        if (duration) play(node, [{transform:start},{transform:end}]);
      }
      move(party, 'translateX(' + from + '%)', 'translateX(' + value + '%)');
      move(trail, 'scaleX(' + from / 100 + ')', 'scaleX(' + value / 100 + ')');
      if (duration) play(steps, [
        {opacity:0, transform:'translate(0, 0) scale(.4)'},
        {opacity:.7, offset:.24},
        {opacity:0, transform:'translate(-85%, -35%) scale(1.15)'}
      ], {duration:duration * 100 / (16 * distance), iterations:16 * distance / 100, iterationStart:16 * from / 100});
      for (const {marker,at} of markers) {
        // Trigger the relay or folding target as the operator passes it,
        // including when several engine stages arrive during a single stride.
        const passed = value >= at;
        const pose = mode === 'practice' ? 'scaleY(.08)' : 'translateY(12%)';
        marker.style.transform = passed ? pose : 'none';
        const light = marker.firstElementChild;
        light.style.opacity = passed ? '0' : '1';
        if (duration && passed && from < at) {
          const delay = duration * (at - from) / distance;
          play(marker, [{transform:'none'},{transform:pose}], {delay,duration:110});
          play(light, [{opacity:1},{opacity:0}], {delay,duration:70});
        }
      }
      for (const {strip, cat, phase} of cast) {
        strip.classList.toggle('cp-walking', duration > 0);
        if (!duration) continue;
        // Eight walking poses then two idle poses. The cat has idle first.
        const start = cat ? -20 : 0, frames = cat ? 4 : 8;
        const cycles = cat ? 14 : 8;
        const walk = play(strip, [
          {transform:'translateX(' + start + '%)'},
          {transform:'translateX(' + (start - 80) + '%)'}
        ], {
          duration:duration * 100 / (cycles * distance), iterations:cycles * distance / 100,
          iterationStart:cycles * from / 100 + phase, easing:'steps(' + frames + ')'
        });
        walk.onfinish = () => {
          // Retargeting replaces the walk. Only its current owner can resume idle.
          if (!motion.includes(walk)) return;
          walk.cancel();
          strip.classList.remove('cp-walking');
        };
      }
      const label = sets && value >= 34 && value < 96
        ? t('Équipement','Equipment') + '  ' + sets : message(value);
      if (status.textContent !== label) status.textContent = label;
      // Only the walk interpolates. A stage says nothing about the time left.
      if (!meter.hidden) meter.textContent = value + t(' %', '%');
      meter.setAttribute('aria-valuenow', value);
      bar.style.transform = 'scaleX(' + value / 100 + ')';
      root.classList.toggle('cp-approach', value >= 82);
      root.classList.toggle('cp-midway', value >= 50);
      root.classList.toggle('cp-arrived', value === 100);
    }
    advance(0);
    return {root, advance, preload, freeze:() => advance(target, true)};
  }

  // The initial pose matches the map document. Leaving never waits on art.
  function depart(id, variant, params) {
    if (!sceneFor(id) || !variant || document.querySelector('.cp-crossing')) return;
    const view = create(document.body, {...variant, id, variant:variant.id}, params);
    view.root.setAttribute('aria-hidden', 'true');
    document.getElementById('map-dialog')?.close();
    addEventListener('pagehide', () => view.root.remove(), {once:true});
  }

  let finish, preload;
  const map = window.__CHOKEPOINT_MAP;
  const boot = document.getElementById('boot');
  const fill = document.getElementById('boot-fill');
  if (boot && fill && sceneFor(map?.id)) {
    const params = new URLSearchParams(location.search);
    const view = create(boot, map, params);
    preload = view.preload;
    document.documentElement.lang = language.language === 'fr' ? 'fr-CA' : 'en';
    boot.classList.add('cp-traversing');
    // The last internal width is written *before* the first two rendered
    // frames. Only game-bridge may release the final stretch.
    const read = () => view.advance(Math.min(98, parseFloat(fill.style.width) || 0));
    const observer = new MutationObserver(read);
    observer.observe(fill, {attributes:true, attributeFilter:['style']});
    read();
    reduced.addEventListener('change', view.freeze);
    finish = (ready, skip) => {
      observer.disconnect();
      reduced.removeEventListener('change', view.freeze);
      finish = null;
      preload = null;
      if (ready) view.advance(100, skip);
      boot.inert = true;
      boot.classList.add('cp-leaving');
      function release() {
        view.root.remove();
        boot.classList.remove('cp-traversing', 'cp-leaving');
        boot.hidden = true;
      }
      if (!ready || skip || reduced.matches) release();
      else setTimeout(release, 220);
    };
    addEventListener('pagehide', () => finish?.(false), {once:true});
  }
  window.CPCrossing = {depart, preload:(done,total) => preload?.(done,total),
    finish:(ready, skip) => finish?.(ready, skip)};
})();
