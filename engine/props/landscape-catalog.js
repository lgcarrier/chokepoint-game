// Each row describes a different construction or growth habit; dimensions are in metres.
window.landscapeProps=[];
function registerLandscape(category, rows){
  for(const [family,lines] of Object.entries(rows))for(const line of lines.split('|')){
    const [name,w,h,d,design]=line.split(';');
    const id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    window.landscapeProps.push({id,name,category,layout:id,family,w:+w,h:+h,d:+d,design,keywords:category+' '+family+' '+design});
  }
}
registerLandscape('Urban streets',{
 bench:'Transit platform bench;1.85;.84;.55;steel|Park slat bench;1.7;.89;.58;timber|Backless plaza bench;2;.47;.6;stone',
 shelter:'Bus stop shelter;3.2;2.5;1.48;glass|Covered bicycle shelter;3.8;2.3;1.9;cycle',
 kiosk:'Parking pay station;.39;1.43;.29;meter|Transit ticket kiosk;.72;1.75;.48;tickets|Street information pillar;.83;2.1;.30;map|Parcel collection lockers;2.1;1.85;.60;lockers',
 bin:'Sidewalk litter basket;.49;.86;.49;slats|Paired recycling station;1.15;.98;.50;recycle|Wheeled refuse bin;.61;1.02;.72;wheel',
 pole:'Twin globe streetlight;1.1;3.6;.35;globes|Curved avenue lamp;1.1;4.2;.38;lamp|Pedestrian crossing signal;.45;2.75;.35;signal|Street name signpost;.88;2.48;.22;street|Bus timetable post;.42;2.3;.16;bus',
 rail:'Bicycle hoop rack;2.1;.84;.71;cycle|Pedestrian guardrail;2;.99;.16;rail|Removable crowd barrier;2.1;1.08;.48;barrier|Sidewalk handrail;1.65;.91;.14;hand',
 ground:'Round manhole cover;.81;.055;.81;round|Storm drain grate;.75;.075;.48;drain|Square utility hatch;.90;.07;.76;hatch|Tree pit grate;1.16;.065;1.16;tree',
 cabinet:'Traffic control cabinet;.68;1.22;.42;signal|Telecom distribution cabinet;1.14;1.36;.46;telecom|Newspaper vending box;.55;1.13;.49;news|Neighborhood mail drop;.66;1.12;.57;mail',
 bollard:'Reflective lane post;.14;1.04;.14;flex|Domed cast iron bollard;.21;.83;.21;iron|Steel crash post;.19;.94;.19;steel',
 planter:'Concrete street planter;1.15;.62;.68;rect|Round boulevard planter;.84;.68;.84;round',
 street:'Fire hydrant;.53;.85;.34;hydrant|Public drinking fountain;.52;.95;.46;fountain|Sidewalk A-frame sign;.55;1.05;.63;sign|Folded roadworks barricade;1.6;1.12;.67;works|Traffic island curb;2.1;.18;.76;curb|Public clock post;.70;2.8;.30;clock'
});
registerLandscape('Mediterranean',{
 vessel:'Terracotta amphora;.53;.92;.53;amphora|Olive oil jar;.67;.79;.67;olive|Painted courtyard urn;.57;.70;.57;painted|Wide herb bowl;.72;.35;.72;bowl|Lemon tree tub;.84;.66;.84;tub',
 market:'Fruit market stall;2;2.12;1.24;fruit|Fishmonger counter;1.65;.95;.76;fish|Bakery display table;1.55;.94;.74;bread|Olive merchant stand;1.44;1.88;.90;olives|Flower market stand;1.48;1.63;.87;flowers',
 crate:'Lemon produce crate;.60;.29;.42;lemon|Orange produce crate;.55;.31;.40;orange|Fig harvest basket;.45;.27;.36;fig|Wine bottle crate;.46;.40;.34;wine',
 facade:'Blue louvered shutter;.56;1.24;.08;shutter|Paired green shutters;1.2;1.16;.10;paired|Striped shop awning;2.2;.48;1.04;awning|Balcony iron railing;1.8;.95;.15;balcony|Wall-mounted flower box;.83;.34;.29;flowers|Ceramic street plaque;.51;.35;.045;plaque',
 stone:'Limestone fountain basin;1.55;1.04;1.55;fountain|Courtyard wellhead;1.22;1.64;1.22;well|Stone garden trough;1.2;.51;.61;trough|Carved stone bench;1.57;.46;.51;bench|Low dry-stone wall;1.85;.73;.43;wall',
 cafe:'Round cafe table;.72;.74;.72;table|Woven cafe chair;.46;.86;.50;chair|Square bistro table;.75;.75;.75;square|Cafe parasol;2.15;2.48;2.15;parasol|Menu chalkboard;.55;1.06;.62;menu',
 harbor:'Coiled mooring rope;.74;.15;.74;coil|Cork float line;1.25;.13;.34;float|Fishing net drying frame;1.48;1.32;.47;net|Wicker fish trap;.85;.42;.42;trap|Harbor lantern;.31;.59;.31;lantern',
 garden:'Lattice vine trellis;1.15;1.72;.14;trellis|Climbing rose arch;1.3;2.04;.46;arch|Courtyard pergola;2.22;2.2;1.77;pergola|Stacked roof tiles;.67;.38;.43;tiles|Terracotta chimney pot;.36;.66;.36;chimney'
});
registerLandscape('Desert nature',{
 rock:'Sandstone slab;1.9;.48;1.11;layer|Split sandstone boulder;1.46;1.12;1.03;split|Red shale outcrop;2.05;.82;1.32;layer|Basalt block;1.16;.92;1.06;block|Granite desert boulder;1.55;1.18;1.21;round|Wind-carved pedestal;1.31;1.58;.94;cap|Limestone spire;.83;2.13;.72;spire|Sandstone hoodoo;1.04;2.36;.83;cap|Twin rock pinnacles;1.33;1.84;.80;split|Desert stone arch;2.42;1.63;.81;arch',
 groundform:'Dry wash cobbles;1.85;.19;1.13;wash|Desert scree fan;2.27;.42;1.48;scree|Salt crust plates;1.61;.07;1.15;salt|Cracked clay patch;1.8;.09;1.24;clay|Rippled sand drift;2.18;.34;1.27;dune|Crescent dune;2.62;.56;1.63;crescent|Exposed gravel bar;2.15;.22;.78;gravel|Gypsum crystal cluster;.58;.43;.46;crystal',
 cactus:'Saguaro cactus;1.04;3.55;.64;arms|Young column cactus;.32;1.38;.34;column|Organ pipe cactus;1.08;2.14;.84;pipes|Golden barrel cactus;.66;.65;.65;barrel|Barrel cactus colony;1.15;.51;.81;colony|Prickly pear clump;1.26;1.08;.84;pads|Low beavertail cactus;.79;.42;.62;pads|Cholla cactus;.95;1.43;.75;cholla',
 rosette:'Century plant;1.35;.91;1.28;agave|Blue agave;.91;.68;.86;blue|Desert yucca;1.0;1.33;.96;yucca|Flowering yucca;.95;2.01;.91;flower|Desert spoon;1.36;.83;1.26;spoon',
 scrub:'Creosote bush;1.49;1.08;1.26;fine|Brittlebush;.98;.68;.87;yellow|Saltbush;1.25;.81;1.02;silver|Ocotillo cluster;1.35;2.37;1.07;whips|Desert sage;.78;.62;.72;sage|Dry tumbleweed;.74;.63;.71;tangle|Bleached desert snag;1.04;1.77;.72;snag|Fallen mesquite limb;1.72;.46;.65;fallen|Desert bunchgrass;.78;.63;.72;grass'
});
registerLandscape('Herbs weeds and trees',{
 herb:'Rosemary bush;.56;.54;.48;needle|Thyme cushion;.43;.17;.38;mat|Village clump;.38;.39;.34;broad|Common sage;.49;.42;.44;silver|Mint patch;.61;.37;.49;mint|Lavender tuft;.59;.61;.52;lavender|Oregano mound;.44;.32;.41;oregano',
 weed:'Dandelion rosette;.27;.30;.24;yellow|Broadleaf plantain;.33;.24;.29;plantain|Nettle patch;.60;.79;.54;nettle|Dock weed;.52;.87;.44;dock|Thistle stand;.48;.83;.42;thistle|Crack grass;.35;.39;.15;grass',
 tree:'Olive tree;3.3;3.65;2.86;olive|Italian cypress;1.12;4.9;1.04;cypress|Umbrella pine;3.62;4.3;3.19;pine|Silver birch;2.18;4.42;1.95;birch|Field maple;3.12;3.94;2.81;maple|Weeping willow;3.58;4.23;3.18;willow|Date palm;3.45;4.68;3.19;palm'
});
// Prefix each reference with the setting so the inspector can retrieve a whole kit by map.
function registerMapKit(category,rows){
  for(const [design,name,w,h,d,surface='floor'] of rows){
    const id=category.toLowerCase()+'-'+design;
    window.landscapeProps.push({id,name,category,layout:id,family:'map-kit',w,h,d,design,surface,
      keywords:category+' '+name});
  }
}
registerMapKit('Riverbank',[
  ['bridge-anchor','Lashed bridge anchor',.82,1.24,.74],
  ['spare-deck','Rolled bridge decking',1.36,.64,.81],
  ['bridge-cleat','Twin river mooring posts',1.17,.92,.53],
  ['rope-ladder','Knotted ravine ladder',.60,2.38,.14,'wall'],
  ['canoe','Hollowed river canoe',3.25,.54,.80],
  ['paddles','Crossed river paddles',.97,1.62,.12,'wall'],
  ['fish-weir','Reed fish weir',1.83,.94,1.12],
  ['rain-spout','Stepped rainwater spout',.48,.50,.82,'wall'],
  ['stone-flume','Open stone water channel',1.55,.37,.61],
  ['water-gauge','Notched flood marker',.32,1.46,.29],
  ['glyph-stela','Carved courtyard stela',.78,1.65,.39],
  ['frieze','Stepped fret frieze',1.48,.52,.15,'wall'],
  ['sun-disc','Rayed stone medallion',.88,.88,.15,'wall'],
  ['lintel','Broken gateway lintel',1.82,.66,.69],
  ['column-foot','Ruined stepped column foot',1.05,.78,.98],
  ['tripod-bowl','Tripod offering bowl',.48,.29,.45],
  ['incense-cup','Pierced incense brazier',.43,.52,.43],
  ['grinding-slab','Basalt grinding slab and roller',.75,.29,.47],
  ['reed-bundle','Bound thatching reeds',1.27,.40,.43],
  ['fern-niche','Fern-filled masonry niche',.86,1.14,.42]
]);
registerMapKit('Village',[
  ['wine-press','Cellar screw press',1.07,1.65,.89],
  ['bottle-rack','Sloped cellar bottle rack',1.12,1.21,.55],
  ['demijohn','Wicker-sleeved wine demijohn',.46,.68,.45],
  ['cask-cradle','Spigoted cask on cradle',.86,.98,1.13],
  ['grape-hod','Grape harvest hod',.49,.70,.43],
  ['bread-rack','Slatted bakery cooling rack',1.05,1.48,.57],
  ['bread-peels','Hanging bread peels',.75,1.28,.12,'wall'],
  ['flour-scale','Cast iron flour balance',.66,.42,.33],
  ['pasta-frame','Pasta drying frame',.72,.59,.39],
  ['coffee-mill','Countertop coffee mill',.26,.42,.24],
  ['produce-cart','Two-wheel produce handcart',1.02,.94,1.77],
  ['awning-roll','Cranked canvas awning roll',2.12,.64,.46,'wall'],
  ['tile-number','Enamel house-number tiles',.38,.22,.041,'wall'],
  ['mail-slots','Brass apartment mail slots',.55,.66,.095,'wall'],
  ['bell-pull','Gate bell and chain',.35,.61,.27,'wall'],
  ['laundry-frame','Courtyard laundry airer',1.35,1.09,.64],
  ['watering-can','Galvanized watering can',.59,.38,.21],
  ['potting-shelf','Village propagation shelf',.98,1.15,.48],
  ['oil-tins','Olive oil refill tins',.61,.41,.36],
  ['umbrella-stand','Entryway umbrella crock',.39,.84,.34]
]);
window.portProps.push(...window.landscapeProps);
