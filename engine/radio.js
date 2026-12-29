import { contextualRadio, createRadioChannels, radioMenus } from './simulation/radio.js';
import { boundedAudioPreload, hasRadioPacks, loadSound } from './audio/packs.js';

const ROUND_RADIO = {
  "menus": radioMenus,
  "lines": {
    "coverme": {
      "menu": "Watch my back",
      "text": {
        "OPS": "Watch my back!",
        "MRC": "Watch my blind side!"
      },
      "fr": {
        "menu": "Protégez mes arrières",
        "text": {
          "OPS": "Mes arrières !",
          "MRC": "Protège-moi !"
        },
        "OPS": "fr-CA/OPS/coverme.wav",
        "MRC": "fr-CA/MRC/coverme.wav",
        "approvedSha256": {
          "OPS": "9146a5e6d15348a9f31eb7a2469ee72bdee1e9cd7129ab187cb112188adec459",
          "MRC": "c1bd8d7bfd2314214dc7bafd7a743d7acb896589f8db17fc3a68dbedfd01675f"
        }
      },
      "OPS": "OPS/coverme.wav",
      "MRC": "MRC/coverme.wav",
      "delivery": "alerte",
      "exaggeration": 0.88,
      "approvedSha256": {
        "OPS": "aa08863ac87e1d685697e09f9c04fa265b73096d1eb936b0c5228ebe4b120cc3",
        "MRC": "1a1065f623714ec6ce8acb213f211b2cb1cf66ba79a405d355845c22c6ce13a8"
      }
    },
    "takepoint": {
      "menu": "Lead the way",
      "text": {
        "OPS": "Lead us in.",
        "MRC": "You're up front."
      },
      "fr": {
        "menu": "Ouvrez la marche",
        "text": {
          "OPS": "Ouvre la marche.",
          "MRC": "C’est toi qui mènes."
        },
        "OPS": "fr-CA/OPS/takepoint.wav",
        "MRC": "fr-CA/MRC/takepoint.wav",
        "approvedSha256": {
          "OPS": "930bc8b34b38d4cf1ce5aacd6a2151dc49b8a4b84b393a43785dd4d9509102c1",
          "MRC": "c9c708d5829508334a1e3e081547927bce8b77d5ac25dca83e9d2ecd5dc8d462"
        }
      },
      "OPS": "OPS/takepoint.wav",
      "MRC": "MRC/takepoint.wav",
      "delivery": "directif",
      "exaggeration": 0.69,
      "approvedSha256": {
        "OPS": "da081fa32f78cc25752dd14ba76ec1db857d4f0ee50f568582828bde3a4a67a2",
        "MRC": "285b2b7c4a82b039aef5a238e4fd1c857056893aa156d2dbfc7aeb7c69c9550d"
      }
    },
    "holdpos": {
      "menu": "Hold here",
      "text": {
        "OPS": "Stay on this spot.",
        "MRC": "Nobody moves."
      },
      "fr": {
        "menu": "Gardez ce point",
        "text": {
          "OPS": "Tenez ce point.",
          "MRC": "Bougez pas d’ici."
        },
        "OPS": "fr-CA/OPS/holdpos.wav",
        "MRC": "fr-CA/MRC/holdpos.wav",
        "approvedSha256": {
          "OPS": "f51884f766f207196c73d0fb95bdcab78854c47e5f042d50fe3b7d8ec2b40524",
          "MRC": "efc19d1a54ed01e86c8b7128c3fc67093982b42c6f0687628c4d9f864dae9e5b"
        }
      },
      "OPS": "OPS/holdpos.wav",
      "MRC": "MRC/holdpos.wav",
      "delivery": "directif",
      "exaggeration": 0.69,
      "approvedSha256": {
        "OPS": "574eadb690ee403fecb9442c3c139e6742658b4f304ff4f13a2b8762c5fe45b7",
        "MRC": "1fe3fb6a166446f743f2daf9fb75b1189d8f33fcb64c23ebc10c84f4759825c6"
      }
    },
    "regroup": {
      "menu": "Rally here",
      "text": {
        "OPS": "Rally on me.",
        "MRC": "Back to me!"
      },
      "fr": {
        "menu": "Ralliement ici",
        "text": {
          "OPS": "Ralliement ici.",
          "MRC": "On se rejoint ici !"
        },
        "OPS": "fr-CA/OPS/regroup.wav",
        "MRC": "fr-CA/MRC/regroup.wav",
        "approvedSha256": {
          "OPS": "4a92170ce7d80ed007267088c5451b351369db896b99c3f6fa07acc2edaf721f",
          "MRC": "f693207f532062492b22c5b1c8159e15b0e2f6fd48a9121f6ff2145882d18104"
        }
      },
      "OPS": "OPS/regroup.wav",
      "MRC": "MRC/regroup.wav",
      "delivery": "mobilisateur",
      "exaggeration": 0.81,
      "approvedSha256": {
        "OPS": "7dfb62bf3cced18836b3433fa627cfc193d40435954d31e9a01f997fa881d1ae",
        "MRC": "8bb2d5c672a9b1439da7275a121c90f5850ff8c90ee02506ab0300e3c6395a38"
      }
    },
    "followme": {
      "menu": "Behind me",
      "text": {
        "OPS": "Stay on my heels.",
        "MRC": "Right behind me."
      },
      "fr": {
        "menu": "Derrière moi",
        "text": {
          "OPS": "Dans mes pas.",
          "MRC": "Derrière moi !"
        },
        "OPS": "fr-CA/OPS/followme.wav",
        "MRC": "fr-CA/MRC/followme.wav",
        "approvedSha256": {
          "OPS": "f7c6a39c4bc305b5c9616cb35ba455921ed5a5397e88a26bbf5bb93fb2b82563",
          "MRC": "cb97f8bf6df281ecbb8cd1218a89968e4adefc74dae701af1852e64f6d32e09d"
        }
      },
      "OPS": "OPS/followme.wav",
      "MRC": "MRC/followme.wav",
      "delivery": "directif",
      "exaggeration": 0.69,
      "approvedSha256": {
        "OPS": "3ae5a4f9865607739e9024a9d262d593cfba160ff51a8040ccedd725f532a9cb",
        "MRC": "a6ab22c9d55df1e45867125a7488000106988222c339dfefbd43db2a85ff1455"
      }
    },
    "takingfire": {
      "menu": "Under fire",
      "text": {
        "OPS": "I'm under fire! Send help!",
        "MRC": "They're shooting at me! I need a hand!"
      },
      "fr": {
        "menu": "Ça tire sur moi",
        "text": {
          "OPS": "Je suis sous le feu ! Envoyez-moi du renfort !",
          "MRC": "Ça tire sur moi ! Un coup de main !"
        },
        "OPS": "fr-CA/OPS/takingfire.wav",
        "MRC": "fr-CA/MRC/takingfire.wav",
        "approvedSha256": {
          "OPS": "a87ec8c24359c028e88d406631cc715b38e8a3d4b74912633ef4bc085d3044ac",
          "MRC": "a3ec1f8c7c7efb04891608d4c5d1a5e4d3449cbee2bc0069f927b5ec041f9f00"
        }
      },
      "OPS": "OPS/takingfire.wav",
      "MRC": "MRC/takingfire.wav",
      "delivery": "essoufflé",
      "exaggeration": 1.1,
      "approvedSha256": {
        "OPS": "c12b016147110d9f0fc128807c70322edaed8309a66f6b855bc65f3793d79a3f",
        "MRC": "25e5d6feac0831ef2f1df366b5a3f2883f741ba32af6836eb33318772967b76a"
      }
    },
    "go": {
      "menu": "Push ahead",
      "text": {
        "OPS": "Push ahead!",
        "MRC": "Move it, now!"
      },
      "fr": {
        "menu": "Avancez",
        "text": {
          "OPS": "En avant, vite !",
          "MRC": "Là, on avance !"
        },
        "OPS": "fr-CA/OPS/go.wav",
        "MRC": "fr-CA/MRC/go.wav",
        "approvedSha256": {
          "OPS": "0244389e25bbea14e59627906cab7fed7bc897be3d538a75e9126e8455b04724",
          "MRC": "cdf94e6a526bd952dad713cf252e483b592cef262e9cba53612dccf1d22c3f20"
        }
      },
      "OPS": "OPS/go.wav",
      "MRC": "MRC/go.wav",
      "delivery": "mobilisateur",
      "exaggeration": 0.81,
      "approvedSha256": {
        "OPS": "76286ab5e2a013e25fde1783d3c5a364bc9070fdf986ede3e705bffcaf359d58",
        "MRC": "0c49de2a435854482ae7ae89d383c0d2f3c6465907da79326b24fedc4d91db57"
      }
    },
    "fallback": {
      "menu": "Pull back",
      "text": {
        "OPS": "Pull back, everyone!",
        "MRC": "Everybody back!"
      },
      "fr": {
        "menu": "Reculez",
        "text": {
          "OPS": "Tous en retrait !",
          "MRC": "On recule, là !"
        },
        "OPS": "fr-CA/OPS/fallback.wav",
        "MRC": "fr-CA/MRC/fallback.wav",
        "approvedSha256": {
          "OPS": "41ca6a75bc22d79d0852ed67a50a4ccb66a016b09e8c4d9097866fe742457468",
          "MRC": "6a68745f1bdc19157ee1ce702689b7840dd7ccdafdf8814b1e4fd5411954d0a4"
        }
      },
      "OPS": "OPS/fallback.wav",
      "MRC": "MRC/fallback.wav",
      "delivery": "alerte",
      "exaggeration": 0.88,
      "approvedSha256": {
        "OPS": "cb768985575007f4f1a4b3957b9c31d001b0c8e552700e32da3818eacec94a19",
        "MRC": "69431f075299cf519734c35b337205462e260736ab4746d19fcf9d7ebabcfbc7"
      }
    },
    "sticktog": {
      "menu": "Keep close",
      "text": {
        "OPS": "Keep close.",
        "MRC": "Nobody splits off."
      },
      "fr": {
        "menu": "Restez serrés",
        "text": {
          "OPS": "Restez serrés.",
          "MRC": "On se lâche pas."
        },
        "OPS": "fr-CA/OPS/sticktog.wav",
        "MRC": "fr-CA/MRC/sticktog.wav",
        "approvedSha256": {
          "OPS": "7fe91efc26e76bb939bcb5027f8337bd32e402e97b3a8a55f2a3d1a045127bfe",
          "MRC": "50b7cef7a3a8f70ca0697c979d7b2667f1570eb91ff647ddcab4eb16d505bd12"
        }
      },
      "OPS": "OPS/sticktog.wav",
      "MRC": "MRC/sticktog.wav",
      "delivery": "directif",
      "exaggeration": 0.69,
      "approvedSha256": {
        "OPS": "81996ab4c31428f8a77463667f3ff735d60bf47665c3de547fa4f9fe2c8284cf",
        "MRC": "38a17ed42677d8b1a880167be1f46d3f560733f8917be6571ca698c88e2dc583"
      }
    },
    "getinpos": {
      "menu": "Take posts and wait",
      "text": {
        "OPS": "Take your places. Hold for my signal.",
        "MRC": "Find your spots. Wait for my word."
      },
      "fr": {
        "menu": "En place, puis attendez",
        "text": {
          "OPS": "Prenez vos postes. Je vous dirai quand bouger.",
          "MRC": "Chacun à sa place. Attendez mon feu vert."
        },
        "OPS": "fr-CA/OPS/getinpos.wav",
        "MRC": "fr-CA/MRC/getinpos.wav",
        "approvedSha256": {
          "OPS": "6b6893d6de02529c4ba8baa1fd527cc7cf58600f5b3992e186e9bf8fe1608007",
          "MRC": "d903fef7fd428a39d99841eb07aa004425d3407f93539135a05cde8b7293dc0e"
        }
      },
      "OPS": "OPS/getinpos.wav",
      "MRC": "MRC/getinpos.wav",
      "delivery": "directif",
      "exaggeration": 0.69,
      "approvedSha256": {
        "OPS": "881aa1e6be36f0fdc218739a6a9e94a1784b56406fbb86671c18e37881bb608b",
        "MRC": "6743688659d1be5f07bc5aba347478b9b65bbcf6a7ac131dc393f0b8c261974c"
      }
    },
    "stormfront": {
      "menu": "Push through",
      "text": {
        "OPS": "Break through their line!",
        "MRC": "Hit them head-on!"
      },
      "fr": {
        "menu": "Percez leur ligne",
        "text": {
          "OPS": "Percez leur ligne !",
          "MRC": "Droit sur eux !"
        },
        "OPS": "fr-CA/OPS/stormfront.wav",
        "MRC": "fr-CA/MRC/stormfront.wav",
        "approvedSha256": {
          "OPS": "8d1b8f8d641ac42e55cb827d247430d6523a3d681bf867b2963c3a8fa94a7b47",
          "MRC": "ff93c341568db6ba82e11cdad62ca8781a5d7794b9bdf74761f12b193650702b"
        }
      },
      "OPS": "OPS/stormfront.wav",
      "MRC": "MRC/stormfront.wav",
      "delivery": "mobilisateur",
      "exaggeration": 0.81,
      "approvedSha256": {
        "OPS": "e5bbd4d970b1aae01746faaf63cfdcaf9ab60a455a5e0a868082ed5862b432fc",
        "MRC": "577125cf38cb3c9695b3c6b22f6c4460f4be5ca62ecfd285d06cc3653124db28"
      }
    },
    "report": {
      "menu": "Request status",
      "text": {
        "OPS": "Give me your status.",
        "MRC": "How are we doing?"
      },
      "fr": {
        "menu": "Demander un bilan",
        "text": {
          "OPS": "Votre situation ?",
          "MRC": "Des nouvelles ?"
        },
        "OPS": "fr-CA/OPS/report.wav",
        "MRC": "fr-CA/MRC/report.wav",
        "approvedSha256": {
          "OPS": "84d3419ae6f986de77b10aeebe95efad97f46b7d9c0da1cd413dad2830bb4520",
          "MRC": "eb2e351166617e2cd7f1e0bd2e02bb36205c7b30bde7ef6253987291f43ae13b"
        }
      },
      "OPS": "OPS/report.wav",
      "MRC": "MRC/report.wav",
      "delivery": "directif",
      "exaggeration": 0.69,
      "approvedSha256": {
        "OPS": "a1bccd59bfa954d3a45bd99588de07831f0b269fb9611e7f4f852450fa5a71d0",
        "MRC": "9e55463f04f98b2eded9c5240ccc2172afe2c25244c1b5d122849d991a865c64"
      }
    },
    "roger": {
      "menu": "Acknowledge",
      "text": {
        "OPS": "Understood.",
        "MRC": "Heard you."
      },
      "fr": {
        "menu": "Accuser réception",
        "text": {
          "OPS": "Compris.",
          "MRC": "Je t’ai entendu."
        },
        "OPS": "fr-CA/OPS/roger.wav",
        "MRC": "fr-CA/MRC/roger.wav",
        "approvedSha256": {
          "OPS": "46cfd49369a9b9a5128901a7b2e632a914f0509409d9cced0ddcf9cb763e5405",
          "MRC": "e25d2429b187d75b9595c697c7aaf35ba675a7972f049619df1823a0d6a1aef6"
        }
      },
      "OPS": "OPS/roger.wav",
      "MRC": "MRC/roger.wav",
      "delivery": "posé",
      "exaggeration": 0.52,
      "approvedSha256": {
        "OPS": "3c86034d688e15f8db28411549caf34b0e4f9a8123756352b15185f3a7ce90aa",
        "MRC": "83f2a96bf544f18d13c547955021baf19ec88bf84586bd269400a0d11613e8ec"
      }
    },
    "enemyspot": {
      "menu": "Hostile in sight",
      "text": {
        "OPS": "I see hostiles!",
        "MRC": "I see one of theirs!"
      },
      "fr": {
        "menu": "Hostile en vue",
        "text": {
          "OPS": "Hostile en vue !",
          "MRC": "Un des leurs en vue !"
        },
        "OPS": "fr-CA/OPS/enemyspot.wav",
        "MRC": "fr-CA/MRC/enemyspot.wav",
        "approvedSha256": {
          "OPS": "951ba0548fc86f89a6cf1e57b266897cbb64475421fc7e57c623a582b576b5b3",
          "MRC": "2079a1b7430fb693bbe051e35b175757c0a5a179bcc5b0854e8f2ac565bf1f1f"
        }
      },
      "OPS": "OPS/enemyspot.wav",
      "MRC": "MRC/enemyspot.wav",
      "delivery": "alerte",
      "exaggeration": 0.87,
      "approvedSha256": {
        "OPS": "1cf97d1cf3b7b9f0d82d1da43c14f6a5a75e3da05ece6017de11323e99200306",
        "MRC": "6d48007f8eec4cdec8a22b3b6826122c28f8c13e08a5e26014c7b31c5c456749"
      }
    },
    "needbackup": {
      "menu": "Send help",
      "text": {
        "OPS": "Send me support!",
        "MRC": "I need a hand!"
      },
      "fr": {
        "menu": "Demander de l’aide",
        "text": {
          "OPS": "Du renfort ici !",
          "MRC": "Ça me prend du monde ici !"
        },
        "OPS": "fr-CA/OPS/needbackup.wav",
        "MRC": "fr-CA/MRC/needbackup.wav",
        "approvedSha256": {
          "OPS": "15bf465beee6f08d42c8ccf79c2909062a0634c3b64aac62355a6d7137255ab3",
          "MRC": "1cdaf8ef9ccb3eb07b974b81119329881111b1c1bc4fed85d15ad18c764a674b"
        }
      },
      "OPS": "OPS/needbackup.wav",
      "MRC": "MRC/needbackup.wav",
      "delivery": "urgent",
      "exaggeration": 1.05,
      "approvedSha256": {
        "OPS": "da854c2a0ca917391ac3831dddaebe0cd96154feeac15644baedd9a69335d178",
        "MRC": "127059549b2caac5784b765a396b6975813ff14ff2bb4137d7b0a0d2c4db0f0c"
      }
    },
    "sectorclear": {
      "menu": "No hostiles here",
      "text": {
        "OPS": "No hostiles here.",
        "MRC": "No one here."
      },
      "fr": {
        "menu": "Zone libre",
        "text": {
          "OPS": "La zone est libre.",
          "MRC": "Personne ici."
        },
        "OPS": "fr-CA/OPS/sectorclear.wav",
        "MRC": "fr-CA/MRC/sectorclear.wav",
        "approvedSha256": {
          "OPS": "586a38d107178edbd204ff1f62d31058da528ceb57b5aff49c64bc687df658f8",
          "MRC": "10e05c611c143af17093d8e8bbc29954b020ed1c1129b42c21e4698f38458e0e"
        }
      },
      "OPS": "OPS/sectorclear.wav",
      "MRC": "MRC/sectorclear.wav",
      "delivery": "posé",
      "exaggeration": 0.58,
      "approvedSha256": {
        "OPS": "02983f59ad4962a464ae7b962b11cfa647ee58b0f76f59491673ea780497a16b",
        "MRC": "3d0e6598c26cb8de5acf43dda685962a9db03b94b612ff01b4c7377082b8f4bb"
      }
    },
    "inposition": {
      "menu": "At my post",
      "text": {
        "OPS": "I'm at my post.",
        "MRC": "I'm in place."
      },
      "fr": {
        "menu": "À mon poste",
        "text": {
          "OPS": "Je suis à mon poste.",
          "MRC": "Je suis rendu à ma place."
        },
        "OPS": "fr-CA/OPS/inposition.wav",
        "MRC": "fr-CA/MRC/inposition.wav",
        "approvedSha256": {
          "OPS": "9e3feaa86ea58b3da4c47e88734519b3b64f168857c8b51aa4d5b2a206ff184c",
          "MRC": "321f4cf5c2d7361e26b62ba8e9565597dc816ad24cda50b6b99ebee2ad8fcada"
        }
      },
      "OPS": "OPS/inposition.wav",
      "MRC": "MRC/inposition.wav",
      "delivery": "posé",
      "exaggeration": 0.52,
      "approvedSha256": {
        "OPS": "79c3d62209aba2ff003090d52d87e7d1a60b12e9c5e76f91eb8a1ad0cc09b97b",
        "MRC": "a4ad966f2b89800466a47414134a7ab6971564a1912e6929ea829f831f6ba0a9"
      }
    },
    "reportingin": {
      "menu": "Check in",
      "text": {
        "OPS": "Standing by.",
        "MRC": "Yeah, I’m here."
      },
      "fr": {
        "menu": "Me signaler",
        "text": {
          "OPS": "Ici l’unité. En attente d’ordres.",
          "MRC": "Je suis là. Vas-y, je t’écoute."
        },
        "OPS": "fr-CA/OPS/reportingin.wav",
        "MRC": "fr-CA/MRC/reportingin.wav",
        "approvedSha256": {
          "OPS": "ee17e4c140668d501e9fc978552dabe85695c1a6f45faef9e261a37b6b600148",
          "MRC": "7a8f6ab7d72a3136a572658bc69ad4eba73acaf9c3576028313a5dfe2d8a101f"
        }
      },
      "OPS": "OPS/reportingin.wav",
      "MRC": "MRC/reportingin.wav",
      "delivery": "posé",
      "exaggeration": 0.52,
      "approvedSha256": {
        "OPS": "49693ccd5ad96f52bcbef377ae603d1cf02146c200a5fe153639574a6fe7a4ca",
        "MRC": "80b77eeac1e9ce3b40198bf058c927364abadb63ccf3043295391bd7b56be78f"
      }
    },
    "getout": {
      "menu": "Blast warning",
      "text": {
        "OPS": "Blast any second! Clear the area!",
        "MRC": "Any second now! Clear the blast zone!"
      },
      "fr": {
        "menu": "Danger d’explosion",
        "text": {
          "OPS": "Explosion imminente ! Évacuez !",
          "MRC": "Ça va péter ! Dehors, vite !"
        },
        "OPS": "fr-CA/OPS/getout.wav",
        "MRC": "fr-CA/MRC/getout.wav",
        "approvedSha256": {
          "OPS": "fe9a814526c8ccae20093848b10fc8b5994d2c2cee25f53fae1d477e2f5a1c75",
          "MRC": "793ffbdfb2a73cdc70e6537b1f9ee4a061fd781b1e7919aeeb5a7c207c99ca92"
        }
      },
      "OPS": "OPS/getout.wav",
      "MRC": "MRC/getout.wav",
      "delivery": "urgent",
      "exaggeration": 1.05,
      "approvedSha256": {
        "OPS": "e34895278c907f0026b3a1633ab76402e8248d57340d2e9dd913319bc2fa86dd",
        "MRC": "2c080b2ec3881b8a5be983a81e6f3315c76a5f55fd62383e2483f3077a3cf0ed"
      }
    },
    "negative": {
      "menu": "Say no",
      "text": {
        "OPS": "That's a no.",
        "MRC": "Nope."
      },
      "fr": {
        "menu": "Dire non",
        "text": {
          "OPS": "C’est non.",
          "MRC": "Pour moi, c’est non."
        },
        "OPS": "fr-CA/OPS/negative.wav",
        "MRC": "fr-CA/MRC/negative.wav",
        "approvedSha256": {
          "OPS": "a274fa50b147b15d29556a66d5cf0eb0fecbeeb1b0dd89de42b18e976f67b101",
          "MRC": "7e0e3f1291f1aa1b37099e9351862443cff4a368f3e39a01634a1a944e8acd83"
        }
      },
      "OPS": "OPS/negative.wav",
      "MRC": "MRC/negative.wav",
      "delivery": "posé",
      "exaggeration": 0.52,
      "approvedSha256": {
        "OPS": "f832fb5e15aedc27c3d88baadbc1afe288e4de6eeeeae3359aee4a9f42f6b247",
        "MRC": "d99115f30433a78f973a7ba3fc82bc0423c2270f88d22508b62b6c4fb1d44cc2"
      }
    },
    "enemydown": {
      "menu": "Hostile out",
      "text": {
        "OPS": "One hostile out.",
        "MRC": "One less."
      },
      "fr": {
        "menu": "Adversaire éliminé",
        "text": {
          "OPS": "Un hostile de moins.",
          "MRC": "Un de moins."
        },
        "OPS": "fr-CA/OPS/enemydown.wav",
        "MRC": "fr-CA/MRC/enemydown.wav",
        "approvedSha256": {
          "OPS": "0f95a91b1fde21d1bfee00195e57f66677aae444bb1c1e12e96ff882a0fe877a",
          "MRC": "5c484715ba2f2f34d7251187b5e14cd526978286fe0e438d7a6379274a2d28f2"
        }
      },
      "OPS": "OPS/enemydown.wav",
      "MRC": "MRC/enemydown.wav",
      "delivery": "alerte",
      "exaggeration": 0.88,
      "approvedSha256": {
        "OPS": "b3c63a6da822e302ffde6981d08ce8c8f6e3ed86fef5c084c645dfd25526cb83",
        "MRC": "edf65c3d021cc4030344e142f32da7561db6256b1c7c0ce267485e783a5c8d8c"
      }
    },
    "affirmative": {
      "text": {
        "OPS": "That's correct.",
        "MRC": "That's a yes."
      },
      "fr": {
        "text": {
          "OPS": "C’est exact.",
          "MRC": "Oui, exact."
        },
        "OPS": "fr-CA/OPS/affirmative.wav",
        "MRC": "fr-CA/MRC/affirmative.wav",
        "approvedSha256": {
          "OPS": "241d1dc607fe2060f5d89b9e6c8b3bcb4002749d7f13e4ade0cd75c2c15f3366",
          "MRC": "461017507c6a0dd24f18e202d7bfb1ab97e9111b285ae426d38542445b14c581"
        }
      },
      "OPS": "OPS/affirmative.wav",
      "MRC": "MRC/affirmative.wav",
      "delivery": "posé",
      "exaggeration": 0.52,
      "approvedSha256": {
        "OPS": "099987367d32db38adf62aeb8d47d52c21a2a2f9d0d6c0b3214db355295df8b3",
        "MRC": "d1e36dbb751fab5fefe01b78112b08bbc32f1b18fcc8431cf1b6eb8b2188f55a"
      }
    },
    "moveout": {
      "text": {
        "OPS": "We're rolling.",
        "MRC": "Off we go."
      },
      "fr": {
        "text": {
          "OPS": "On part.",
          "MRC": "C’est parti !"
        },
        "OPS": "fr-CA/OPS/moveout.wav",
        "MRC": "fr-CA/MRC/moveout.wav",
        "approvedSha256": {
          "OPS": "89487cff670e059dba036c804de6d01a646c94785faf36ac8c7df2d4690dd557",
          "MRC": "6f985df1364e76750b1625b004662faf5a5ddebdb0ee9d01ae7ca59d05b6cec9"
        }
      },
      "OPS": "OPS/moveout.wav",
      "MRC": "MRC/moveout.wav",
      "delivery": "mobilisateur",
      "exaggeration": 0.81,
      "approvedSha256": {
        "OPS": "91ddee095623584a5737e0fc77a1a788cfa5c94915ce95d4aecb19c7540405b3",
        "MRC": "c1f641ed9eb097ea265c96859bdf3de30d36d72c5cc1565119d44c1866ce81c5"
      }
    },
    "lockload": {
      "text": {
        "OPS": "Ready your guns.",
        "MRC": "Get your guns ready."
      },
      "fr": {
        "text": {
          "OPS": "Armes en main.",
          "MRC": "Que chacun prépare son arme !"
        },
        "OPS": "fr-CA/OPS/lockload.wav",
        "MRC": "fr-CA/MRC/lockload.wav",
        "approvedSha256": {
          "OPS": "c8338aea8a3941ee10be053296e82776f3d77a30e42d3d7b8c7eef57c8c326f2",
          "MRC": "02cbcabe2baed2e5ad3e16aa51d7c61de752b990a826925d924c91d03cc34cf5"
        }
      },
      "OPS": "OPS/lockload.wav",
      "MRC": "MRC/lockload.wav",
      "delivery": "mobilisateur",
      "exaggeration": 0.81,
      "approvedSha256": {
        "OPS": "5e5b983505bb985a6dfa0caf92417c9d9c1d179a706da3b5e82c5e023ef899a0",
        "MRC": "2e6728af91337d908b03a5de1a1f6607b6e31c1f3e36aa21f6451fcf8bf4b9c0"
      }
    },
    "okaygo": {
      "text": {
        "OPS": "All set. Move!",
        "MRC": "Right. We're moving!"
      },
      "fr": {
        "text": {
          "OPS": "Parfait. En avant !",
          "MRC": "Bon. On démarre !"
        },
        "OPS": "fr-CA/OPS/okaygo.wav",
        "MRC": "fr-CA/MRC/okaygo.wav",
        "approvedSha256": {
          "OPS": "59014dcca2097d07f66533cbade9f1336480742bdfbd571d54f281d6d5ac8924",
          "MRC": "9553d329a9befaa6d9f4036a51dba6e48b4848ea1d9c867afa9a32e3acee83ee"
        }
      },
      "OPS": "OPS/okaygo.wav",
      "MRC": "MRC/okaygo.wav",
      "delivery": "mobilisateur",
      "exaggeration": 0.81,
      "approvedSha256": {
        "OPS": "a48e9d04038fd5fbcbf413d701cd1a078b22d6e93e3e289d237e4701988cd66f",
        "MRC": "24df3fca26aad49a342fb524df2a01be1747de352a8ac1b4b881fafd454c7aa3"
      }
    },
    "grenade": {
      "text": {
        "OPS": "My grenade's away!",
        "MRC": "Watch my grenade!"
      },
      "fr": {
        "text": {
          "OPS": "Je lance une grenade !",
          "MRC": "Grenade lancée !"
        },
        "OPS": "fr-CA/OPS/grenade.wav",
        "MRC": "fr-CA/MRC/grenade.wav",
        "approvedSha256": {
          "OPS": "e1308863195ceaea0c108f4613a12a32ac2ec571f44db13bffefc434ad8001d9",
          "MRC": "ad907557dc61fc37243c5d87b158a535672dbbd06bc722950aa4e521d9c34e52"
        }
      },
      "OPS": "OPS/grenade.wav",
      "MRC": "MRC/grenade.wav",
      "delivery": "urgent",
      "exaggeration": 1.05,
      "approvedSha256": {
        "OPS": "41a438042fae50e276c478ef635c435680da8984035c2b9270c892b80d353c87",
        "MRC": "78f21e8db854e7f7228f9c55a347d182bf7d0f4838a8cfc6830d243884cd6cbf"
      }
    },
    "planted": {
      "text": {
        "OPS": "The charge is live.",
        "MRC": "Charge set. Clock's running."
      },
      "fr": {
        "text": {
          "OPS": "La charge est armée.",
          "MRC": "Charge amorcée."
        },
        "OPS": "fr-CA/OPS/planted.wav",
        "MRC": "fr-CA/MRC/planted.wav",
        "approvedSha256": {
          "OPS": "6f77fef60f5a85b73c5a04bbf565544a6ea50da2e495959ca7c0da2eb6f1ce08",
          "MRC": "add40dfef2789af0001b2b6162e0ff8b8a687099c72ca7dce18abe1f435ba96c"
        }
      },
      "OPS": "OPS/planted.wav",
      "MRC": "MRC/planted.wav",
      "delivery": "annonce",
      "exaggeration": 0.57,
      "approvedSha256": {
        "OPS": "01b4531f92311e9f142e78d63f5d4173624803d42c5559d60593af07134c7f99",
        "MRC": "10ce947ac91747d8eedbabc38686731d74fbbbfdef97f46acafbeb5bc88d0c6b"
      }
    },
    "defused": {
      "text": {
        "OPS": "Timer stopped. Charge is safe.",
        "MRC": "Charge disarmed."
      },
      "fr": {
        "text": {
          "OPS": "La charge est neutralisée.",
          "MRC": "Bombe neutralisée."
        },
        "OPS": "fr-CA/OPS/defused.wav",
        "MRC": "fr-CA/MRC/defused.wav",
        "approvedSha256": {
          "OPS": "7d997cd55053733c820130f6c838f2931063424e53b2ecfcd1e2cb6e4631cb89",
          "MRC": "ed0f477d826a65f2a784e5dae4d12672ac7af481d2cba2be35da6e5f0ab76cb3"
        }
      },
      "OPS": "OPS/defused.wav",
      "MRC": "MRC/defused.wav",
      "delivery": "annonce",
      "exaggeration": 0.57,
      "approvedSha256": {
        "OPS": "7311e7aec71e9ef934613a14e870af8f0541e58f3d339adbe42d139655fc53b5",
        "MRC": "6446cf94c34e04b0efd3ce8d9ea26301226e6e9dd827a0f5661731708a8abb08"
      }
    },
    "rescued": {
      "text": {
        "OPS": "One hostage made it out.",
        "MRC": "Got one hostage out safe."
      },
      "fr": {
        "text": {
          "OPS": "Un otage évacué.",
          "MRC": "L’otage est sorti sain et sauf."
        },
        "OPS": "fr-CA/OPS/rescued.wav",
        "MRC": "fr-CA/MRC/rescued.wav",
        "approvedSha256": {
          "OPS": "0ccf011717e1240d568707932c5a8fcd94b359f8d0c773bd89be3b30d8718664",
          "MRC": "a76a1061b67701f0eb1e9697860dec98f059e1eb4a3772ffc44235ea27459f6b"
        }
      },
      "OPS": "OPS/rescued.wav",
      "MRC": "MRC/rescued.wav",
      "delivery": "annonce",
      "exaggeration": 0.57,
      "approvedSha256": {
        "OPS": "cd883a7e72706827c9a5ec2a42d8316245bcff759f716a28add2021a281e2733",
        "MRC": "b592ed029763e101cf839ca112443e892c98c1c0cd5b461d6012d8103429448b"
      }
    },
    "hostagedown": {
      "text": {
        "OPS": "Hostage lost.",
        "MRC": "Hostage is dead."
      },
      "fr": {
        "text": {
          "OPS": "Otage perdu.",
          "MRC": "L’otage est mort."
        },
        "OPS": "fr-CA/OPS/hostagedown.wav",
        "MRC": "fr-CA/MRC/hostagedown.wav",
        "approvedSha256": {
          "OPS": "603c0e6552340420c137919ea59dc98b69e58ead20b768b214f38da4bb63dd15",
          "MRC": "23ab13318dce99321a89686ea1e0ca1a6160b685554c3c24aff5293c9b4cb5a7"
        }
      },
      "OPS": "OPS/hostagedown.wav",
      "MRC": "MRC/hostagedown.wav",
      "delivery": "alerte",
      "exaggeration": 0.88,
      "approvedSha256": {
        "OPS": "8d71d453587668cea55d356d21ad1f4be34f877fd061c4e005b1a3209ce2e6bf",
        "MRC": "de4da1e8a4ee4c1e0db112c38296374517a4414695ad93061c370b0fc964fe6e"
      }
    },
    "opswin": {
      "text": "Spec-Ops win",
      "fr": {
        "text": "Victoire des Forces spéciales",
        "OPS": "fr-CA/OPS/opswin.wav",
        "MRC": "fr-CA/MRC/opswin.wav",
        "approvedSha256": {
          "OPS": "699f3f30f9689f7a3be24db2cc0621d6c9c06f27bfefeb56eaac27810a388e6f",
          "MRC": "0349e0df811f9c39e913222fe2509b60bcae806aa1168659a8a8d22e7ec04b81"
        }
      },
      "OPS": "OPS/opswin.wav",
      "MRC": "MRC/opswin.wav",
      "delivery": "annonce",
      "exaggeration": 0.57,
      "approvedSha256": {
        "OPS": "8d5b77fe82013430ec90ef43ca5bb4999a5aec09bd8a83efc82eb83fdead1027",
        "MRC": "09cd7d313296f487a75c680c1df27dd61cec2cb6c963c6dd4a54f9962ddbf0e0"
      }
    },
    "mrcwin": {
      "text": "Mercs win",
      "fr": {
        "text": "Victoire des Mercenaires",
        "OPS": "fr-CA/OPS/mrcwin.wav",
        "MRC": "fr-CA/MRC/mrcwin.wav",
        "approvedSha256": {
          "OPS": "58c6ea9552c72b1c33b56fa4b009b468c0c30caa67fd6ed457a1387c08c50724",
          "MRC": "4091d0a2279763bd6926d1b15e2bc76fc83dea89229f719ffa06af7bc0260f93"
        }
      },
      "OPS": "OPS/mrcwin.wav",
      "MRC": "MRC/mrcwin.wav",
      "delivery": "annonce",
      "exaggeration": 0.57,
      "approvedSha256": {
        "OPS": "05e53f935134c341889445d75d0b1f17091a2c3ed603ab5e73939688163ab630",
        "MRC": "ea41061c40b00ca8e341637805f5da9c23c9d28a0eb300b2cc4eb7f60779f8c2"
      }
    },
    "draw": {
      "text": {
        "OPS": "No winner.",
        "MRC": "It's a tie."
      },
      "fr": {
        "text": {
          "OPS": "Aucun vainqueur.",
          "MRC": "Personne gagne."
        },
        "OPS": "fr-CA/OPS/draw.wav",
        "MRC": "fr-CA/MRC/draw.wav",
        "approvedSha256": {
          "OPS": "22ce84bb436240cc6734087abd247f735243c6050f62111b45f19015e13da411",
          "MRC": "cf141c26dde53bfe3045f60ae7840fa2b1587ae9c30bb38b9ac1d25fdf877f1d"
        }
      },
      "OPS": "OPS/draw.wav",
      "MRC": "MRC/draw.wav",
      "delivery": "posé",
      "exaggeration": 0.52,
      "approvedSha256": {
        "OPS": "9b69a259f403e250ab6eba8ab646862edd991c0c2e8e80ba6c4fee30360d70c1",
        "MRC": "afc12f667a5a2454a1dfb3462c4f56cd431f74716e91555678483013b364c33e"
      }
    }
  }
};
// Prefer the actual floor (e.g. Frimas' terrace and crypt share X/Z).
// Other maps supply labelled bounds, sometimes with height or a floor anchor.
export function radioZone(level, map, position) {
  if (!position) return '';
  const {x,y,z} = position;
  const zones = level?.zones || level?.layout?.zones || [];
  const floor = level?.layout?.at?.(x,z,y+.1);
  const named = floor?.zone && zones.find(zone => zone.id === floor.zone);
  if (named) return named.name;
  // Some legacy layouts have only a catch-all yard. Use the objective and
  // spawn volumes to distinguish their landmarks.
  if (!zones.some(zone => zone.id)) {
    const contains = ({min,max}) => x>=min.x && x<=max.x && z>=min.z && z<=max.z && y>=min.y && y<=max.y;
    for (const [id,site] of Object.entries(map?.sites || {})) if (contains(site)) return 'Site ' + id;
    if (map?.rescueZones?.some(contains)) return 'Extraction';
    for (const [team,bounds] of Object.entries(map?.buyZones || {})) {
      if (bounds.some(contains)) return (globalThis.CZMapLanguage?.language === 'fr' ? 'Départ ' : 'Spawn ') + team;
    }
  }
  let best, nearest = Infinity, area = Infinity;
  for (const zone of zones) {
    const {min,max,minY=zone.y0 ?? -Infinity,maxY=zone.y1 ?? Infinity,anchor} = zone;
    if (!min || !max || !zone.name) continue;
    // An authored landmark can extend past the coarse bounds on a bend.
    if (anchor && Math.hypot(x-anchor[0],y-anchor[1],z-anchor[2]) < 1.5) return zone.name;
    const distance = Math.hypot(Math.max(0,min[0]-x,x-max[0]), Math.max(0,min[1]-z,z-max[1]),
      Math.max(0,minY-y,y-maxY)) + Math.abs(y-(anchor?.[1] ?? y)) * .1;
    const size = (max[0]-min[0])*(max[1]-min[1]);
    if (distance < nearest || distance === nearest && size < area) {
      nearest = distance; area = size; best = zone.name;
    }
  }
  return best || '';
}

// The match and the radio inspector use the same signal before the voice bus.
export function prepareRadioClip(ctx, raw) {
  const pad = Math.round(raw.sampleRate * .055);
  const clip = ctx.createBuffer(1, raw.length + 2 * pad, raw.sampleRate);
  const data = clip.getChannelData(0);
  data.set(raw.getChannelData(0), pad);
  for (let i = 0; i < pad; i++) {
    const noise = (Math.random() * 2 - 1) * .06 * Math.sin(Math.PI * i / pad);
    data[i] = data[data.length - pad + i] = noise;
  }
  return clip;
}

export function connectRadioFilters(ctx, output) {
  const input = ctx.createBiquadFilter();
  input.type = 'highpass';
  input.frequency.value = 450;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 2800;
  const shape = ctx.createWaveShaper();
  shape.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 1.3));
  input.connect(low).connect(shape).connect(output);
  return {input, low, shape};
}

// The manifest and the native dry audio bus are supplied by the match host.
function createRoundRadio(G, rounds, catalog = ROUND_RADIO, {tactical = false, map, bots} = {}) {
  const { ctx, radioOutput, buses } = G.audio || {};
  const output = buses?.voiceGain || radioOutput;
  const buffers = new Map();
  const queue = [];
  const contacts = new Map();
  const channels = createRadioChannels();
  const counts = {automatic:0, suppressed:0, automaticPresented:0, captions:0};
  let active = null, source = null, clock = 0, lastRoger = false, lastReceiver = null;
  let muted = false, network = false, networkTeam = null;
  let decoded = 0, failures = 0;
  let disposed = false;
  const controller = globalThis.AbortController ? new AbortController() : null;
  const {input, low, shape} = ctx && output ? connectRadioFilters(ctx, output) : {};
  const bothLanguages = hasRadioPacks;

  function localized(line) {
    return globalThis.CZMapLanguage?.language === 'fr' && line.fr ? line.fr : line;
  }
  function caption(id, team) {
    const {text} = localized(catalog.lines[id]);
    return typeof text === 'string' ? text : text[team];
  }
  function load(file) {
    if (disposed) return Promise.resolve(null);
    if (!buffers.has(file)) {
      if (controller?.signal.aborted) return Promise.resolve(null);
      const url = new URL('assets/radio/' + file, document.baseURI);
      const promise = loadSound(ctx, url, controller?.signal).then(raw => {
        if (disposed || controller?.signal.aborted) return null;
        const clip = prepareRadioClip(ctx, raw);
        decoded++;
        return clip;
      }).catch(() => {
        // Cache a missing clip as silence. Captions still work, and
        // hearing a call never triggers a retry during combat.
        if (!disposed) failures++;
        return null;
      });
      buffers.set(file, promise);
    }
    return buffers.get(file);
  }
  // Prepare both teams for halftime and replay. In a packed build the
  // second language costs one extra request and can be chosen after boot.
  let ready = Promise.resolve();
  if (input) {
    const lines = Object.values(catalog.lines);
    const files = lines.map(localized).flatMap(line => [line.OPS, line.MRC]);
    if (bothLanguages) for (const line of lines) {
      const other = localized(line) === line ? line.fr : line;
      if (other) files.push(other.OPS, other.MRC);
    }
    async function warm() {
      while (!disposed && !controller?.signal.aborted && files.length) await load(files.shift());
    }
    const work = Promise.all(Array.from({length:4},warm));
    ready = boundedAudioPreload(work, () => controller?.abort());
  }

  function stop() {
    active = null;
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
  }
  function reset({pause = false} = {}) {
    stop();
    queue.length = 0;
    if (!pause) {
      contacts.clear();
      channels.clear();
    }
    lastReceiver = null;
    G.events.emit('radio:clear');
  }
  function receiverTeam() {
    if (network && networkTeam) return networkTeam;
    return rounds.human?.team || (G.spectator?.mode !== 'ghost' ? G.spectator?.target?.team : null);
  }
  function enqueue(id, sender, priority, auto = false, origin = sender?.position, ping = false) {
    if (disposed) return;
    if (tactical && priority >= 2) channels.hold(clock, sender);
    const team = receiverTeam();
    if (!team || sender && sender.team !== team || muted && priority < 2) return;
    if (priority >= 2) {
      if (active && active.priority < 2) stop();
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].priority < 2 && !(tactical && queue[i].sender && !queue[i].auto && queue[i].priority === 1)) queue.splice(i, 1);
      }
    } else if (queue.length >= 4) {
      const oldest = queue.findIndex(call => call.priority <= priority);
      if (oldest < 0) return;
      queue.splice(oldest, 1);
    }
    const zone = radioZone(G.level, map, origin);
    queue.push({ id, sender, team, priority, at: clock, auto, zone, ping });
  }
  // Admission is per faction even when the human is muted, in the other faction or spectating.
  function automatic(id, sender) {
    if (disposed || !sender?.alive) return false;
    if (tactical && !channels.admit(clock, id, sender)) {
      counts.suppressed++;
      return false;
    }
    counts.automatic++;
    enqueue(id, sender, tactical || id === 'enemyspot' ? 0 : 1, true);
    return true;
  }
  function command(id) {
    const human = rounds.human;
    if (!human?.alive || !['freeze','live','planted'].includes(rounds.state.phase)) return false;
    const ping = id === 'ping';
    if (ping) {
      id = contextualRadio({state:rounds.state, map, bots, sender:human, eye:G.camera.position,
        direction:G.camera.getWorldDirection(new G.THREE.Vector3())});
    }
    if (!catalog.menus.some(menu => menu.includes(id)) || !channels.command(clock, human)) return false;
    G.gameplay?.command?.('radio',id);
    rounds.ai.issueOrder(id, human);
    if (id === 'roger') { lastRoger = !lastRoger; id = lastRoger ? 'roger' : 'affirmative'; }
    if (tactical && active?.priority === 0) stop();
    enqueue(id, human, 1, false, human.position, ping);
    return true;
  }
  function contact(sender, enemy) {
    if (tactical) return automatic('enemyspot', sender);
    if (sender.team !== receiverTeam() || (contacts.get(enemy) ?? -Infinity) + 6 > clock) return false;
    contacts.set(enemy, clock);
    enqueue('enemyspot', sender, 0, true);
    return true;
  }
  function event(e) {
    switch (e.type) {
      case 'radio': {
        if (!network || !networkTeam || networkTeam !== e.team || !Object.hasOwn(catalog.lines,e.command)) break;
        const sender = rounds.state.players.find(p => p.id === e.player);
        if (!sender || sender.team !== e.team) break;
        if (!e.auto && active?.priority === 0) stop();
        enqueue(e.command, sender, e.auto ? 0 : 1, !!e.auto, e.origin, e.ping);
        break;
      }
      case 'live': {
        const starts = ['go', 'moveout', 'lockload', 'okaygo'];
        if (!tactical || rounds.state.round === 1) enqueue(starts[Math.floor(Math.random() * starts.length)], null, 1);
        break;
      }
      case 'death': {
        if (network) break; // The server has already admitted automatic reports.
        const attacker = rounds.state.players.find(p => p.id === e.attacker);
        const victim = rounds.state.players.find(p => p.id === e.player);
        if (attacker?.alive && victim && attacker.team !== victim.team) automatic('enemydown', attacker);
        break;
      }
      case 'planted': case 'defused': enqueue(e.type, null, 3); break;
      case 'hostageRescued': enqueue('rescued', null, 3); break;
      case 'hostageKilled': enqueue('hostagedown', null, 3); break;
      case 'roundEnd':
        if (e.winner === 'OPS' || e.winner === 'MRC') enqueue(e.winner === 'OPS' ? 'opswin' : 'mrcwin', null, 2);
        else if (e.winner === 'draw') enqueue('draw', null, 2);
        break;
    }
  }
  function update(dt) {
    if (disposed) return;
    clock += dt;
    const receiver = receiverTeam();
    if (receiver !== lastReceiver) {
      if (active && active.team !== receiver) stop();
      G.events.emit('radio:clear');
      lastReceiver = receiver;
    }
    if (active && (clock < active.until || source && ctx.state === 'running')) return;
    if (active) stop();
    // Events from a single simulation step are all present before sorting.
    queue.sort((a, b) => b.priority - a.priority);
    while (queue.length) {
      const call = queue.shift();
      if (call.team !== receiverTeam() || call.priority < 2 && clock - call.at > 4) continue;
      const line = localized(catalog.lines[call.id]);
      const text = call.ping && globalThis.CZMapLanguage?.language !== 'fr'
        ? (call.id === 'enemyspot' ? 'Hostile in sight!' : 'Push ahead!') : caption(call.id, call.team);
      active = call;
      call.until = clock + Math.max(1.2, text.length * .052);
      counts.captions++;
      if (call.auto) counts.automaticPresented++;
      G.events.emit('radio:message', { id: call.id, team: call.team, sender: call.sender, zone:call.zone, text });
      if (input && ctx.state === 'running') {
        const file = line[call.team];
        const clip = bothLanguages ? buffers.get(file) : load(file);
        clip?.then(buffer => {
          if (!buffer || active !== call || ctx.state !== 'running') return;
          const playback = ctx.createBufferSource();
          playback.buffer = buffer;
          playback.connect(input);
          source = playback;
          call.until = clock + buffer.duration;
          playback.onended = () => {
            playback.disconnect();
            if (source === playback) {
              source = null;
              call.until = clock;
            }
          };
          playback.start();
        });
      }
      break;
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true; reset(); controller?.abort(); buffers.clear();
    for (const node of [input,low,shape]) node?.disconnect();
  }
  return { ready, command, contact, event, update, reset, dispose, caption, grenade(sender) { automatic('grenade', sender); },
    set network(value) { network = value; },
    set networkTeam(value) { networkTeam = value; },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (muted) {
        if (active?.priority < 2) stop();
        for (let i = queue.length-1; i >= 0; i--) if (queue[i].priority < 2) queue.splice(i,1);
        if (!active) G.events.emit('radio:clear');
      }
      return muted;
    },
    diagnostics() { return { decoded, failures, current: active?.id, team: active?.team, ...counts }; } };
}

// The native match uses metres and Y-up. An actor facing yaw 0 looks along +Z.

export { ROUND_RADIO, createRoundRadio };
