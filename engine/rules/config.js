
const MATCH_ROUND_CONFIG = {
  "mp_freezetime": 6,
  "mp_buytime": 1.5,
  "mp_roundtime": 1.75,
  "mp_c4timer": 35,
  "mp_startmoney": 800,
  "mp_maxmoney": 16000,
  "mp_maxrounds": 30,
  "mp_winlimit": 16,
  "mp_timelimit": 0,
  "mp_halftime": 15,
  "mp_friendlyfire": false,
  "mp_autoteambalance": true,
  "mp_limitteams": 1,
  "roundEndTime": 5,
  "teamSize": 5,
  "bot_quota": 9,
  "bot_difficulty": 0.55,
  "health": 100,
  "armor": 100,
  "interactionDistance": 2.5,
  "defuseDistance": 0.8,
  "pickupDistance": 1.6,
  "plantTime": 3,
  "defuseTime": 10,
  "kitDefuseTime": 5,
  "plantMoveTolerance": 0.05,
  "bombRadius": 20,
  "bombDamage": 500,
  "killReward": 300,
  "teamKillPenalty": 3300,
  "roundWin": 3250,
  "objectiveWin": 3500,
  "lossStart": 1400,
  "lossStep": 500,
  "lossCap": 3400,
  "plantLossBonus": 800,
  "hostageUseReward": 150,
  "hostageLeadReward": 150,
  "hostageRescueReward": 1000,
  "hostageDamagePenalty": 20,
  "hostageKillPenalty": 2500,
  "hostageHealth": 100,
  "hostageSpeed": 1.7,
  "hostageFollowDistance": 1.4,
  "hostageUseTime": 0.6,
  "botAttackRange": 32,
  "botAimTime": 0.4,
  "botBuy": true,
  "fallSafeDistance": 3,
  "fallDamagePerMeter": 18,
  "grenadeLimits": {
    "frag_grenade": 1,
    "stun_grenade": 2,
    "smoke_grenade": 1,
    "flare": 1
  },
  "items": {
    "rh_45_covert": {
      "price": 500,
      "team": "both",
      "slot": "secondary"
    },
    "volk_9x19": {
      "price": 400,
      "team": "both",
      "slot": "secondary"
    },
    "kron_p28": {
      "price": 600,
      "team": "both",
      "slot": "secondary"
    },
    "falcon_50": {
      "price": 650,
      "team": "both",
      "slot": "secondary"
    },
    "moretti_twin_40": {
      "price": 800,
      "team": "MRC",
      "slot": "secondary"
    },
    "arden_57": {
      "price": 750,
      "team": "OPS",
      "slot": "secondary"
    },
    "moretti_12g": {
      "price": 1700,
      "team": "both",
      "slot": "primary"
    },
    "moretti_auto12": {
      "price": 3000,
      "team": "both",
      "slot": "primary"
    },
    "rh_sub5": {
      "price": 1500,
      "team": "both",
      "slot": "primary"
    },
    "bauer_s9": {
      "price": 1250,
      "team": "OPS",
      "slot": "primary"
    },
    "m10_micro": {
      "price": 1400,
      "team": "MRC",
      "slot": "primary"
    },
    "rh_u45": {
      "price": 1700,
      "team": "both",
      "slot": "primary"
    },
    "arden_r90": {
      "price": 2350,
      "team": "both",
      "slot": "primary"
    },
    "kz_47": {
      "price": 2500,
      "team": "MRC",
      "slot": "primary"
    },
    "kestrel_m4": {
      "price": 3100,
      "team": "OPS",
      "slot": "primary"
    },
    "apex_338": {
      "price": 4750,
      "team": "both",
      "slot": "primary"
    },
    "bauer_recon": {
      "price": 2750,
      "team": "both",
      "slot": "primary"
    },
    "rafale_556": {
      "price": 2250,
      "team": "OPS",
      "slot": "primary"
    },
    "sentinel_556": {
      "price": 2000,
      "team": "MRC",
      "slot": "primary"
    },
    "bauer_a77": {
      "price": 3500,
      "team": "OPS",
      "slot": "primary"
    },
    "kron_552": {
      "price": 3500,
      "team": "MRC",
      "slot": "primary"
    },
    "rh_308_auto": {
      "price": 5000,
      "team": "MRC",
      "slot": "primary"
    },
    "kron_550_dmr": {
      "price": 4200,
      "team": "OPS",
      "slot": "primary"
    },
    "arden_saw249": {
      "price": 5750,
      "team": "both",
      "slot": "primary"
    },
    "ballistic_vest": {
      "price": 650,
      "team": "both",
      "slot": "armor"
    },
    "vest_helmet": {
      "price": 1000,
      "team": "both",
      "slot": "armor"
    },
    "frag_grenade": {
      "price": 300,
      "team": "both",
      "slot": "utility"
    },
    "stun_grenade": {
      "price": 200,
      "team": "both",
      "slot": "utility"
    },
    "smoke_grenade": {
      "price": 300,
      "team": "both",
      "slot": "utility"
    },
    "defusal_kit": {
      "price": 200,
      "team": "OPS",
      "slot": "utility"
    },
    "nvg": {
      "price": 1250,
      "team": "both",
      "slot": "utility"
    },
    "flare": {
      "price": 200,
      "team": "both",
      "slot": "utility"
    }
  },
  "botMinLight": 0.22,
  "botDarkRange": 5,
  "muzzleRevealTime": 0.15,
  "combatKnifeDamage": 25
};
const hasRoundRadio = globalThis.__CHOKEPOINT_MAP?.mode !== 'practice';

export { MATCH_ROUND_CONFIG, hasRoundRadio };
