// Variants keep durable references. Environmental finishes are independent of layout and paint.
window.yardSettings = {
  industrial:'Industrial', city:'Urban', desert:'Desert', snow:'Snowy', cold:'Cold coastal', jungle:'Jungle'
};
window.yardEntries = (() => {
  const entries=[];
  function add(layout,name,category,paint) {
    entries.push({id:[layout,paint].filter(Boolean).join('-'),layout,paint,name,category,keywords:category+' '+layout});
  }
  const paintNames={blue:'Faded navy',red:'Oxide red',green:'Forest green',yellow:'Mustard yellow',grey:'Pale gray',mixed:'Mixed colors'};
  for(const [id,name] of Object.entries({
    'freight-short':'20 ft container','freight-long':'40 ft container','freight-tall':'40 ft high-cube container',
    'freight-stack':'Two-high container stack','freight-offset':'Staggered container pair'
  })) for(const paint of ['blue','red','green','yellow','grey']) add(id,name+' · '+paintNames[paint],'Containers',paint);
  for(const [id,name] of Object.entries({
    'drum-triangle':'Three-barrel triangle','drum-pallet':'Four barrels on a pallet',
    'drum-double':'Banded double barrel pallet','drum-cradle':'Horizontal barrel pyramid in cradle'
  })) for(const paint of ['blue','red','green','yellow','mixed']) add(id,name+' · '+paintNames[paint],'Barrel groups',paint);
  const lists={
    'Rooftop ventilation': 'duct-short:Short flanged duct|duct-long:Long flanged duct|duct-elbow:Duct elbow|duct-tee:Duct T-junction|duct-riser:Vertical duct riser|duct-cap:Louvered end cap|roof-fan:Roof exhaust fan|roof-hvac:Packaged HVAC unit|roof-run:HVAC elbow and duct run|roof-twin:Twin condenser unit|roof-bank:Three-fan exhaust bank|roof-branch:Branched rooftop duct run|roof-intake:Rainproof intake hood|roof-return:Parallel supply and return ducts|roof-service:HVAC service platform',
    'Warehouse': 'rack-bare:Empty anchored rack bay|rack-half:Half-loaded carton rack|rack-full:Full carton rack|rack-crate:Crate storage bay|rack-mixed:Mixed freight rack|load-wrap:Shrink-wrapped carton pallet|load-straps:Strapped mixed-crate pallet|lift-staged:Forklift and staged load|pallet-jack:Hand pallet jack|cage-cart:Rolling cage cart|packing-bench:Packing bench with scale and tape|jack-loaded:Loaded pallet jack|cart-boxes:Carton picking cart|bench-roll:Packing bench with paper roll|bench-parcel:Outbound parcel bench|rack-pair:Paired storage bays|pallet-row:Empty pallet staging row|tote-pair:Paired liquid totes|reel-bay:Cable reel storage bay|pipe-bay:Pipe stock bay|carton-lane:Sorted carton lane|crate-lane:Strapped crate lane|returns:Returns sorting bay|wrap-bay:Wrapping supply station|tool-bay:Maintenance tool bay',
    'Freight courtyard': 'yard-incoming:Incoming freight station|yard-inspect:Covered inspection station|yard-hold:Fenced hold station|scale-empty:Empty weigh platform|scale-loaded:Loaded weigh platform|yard-canopy:Inspection canopy|yard-table:Inspection table|yard-tagged:Tagged hold cargo|yard-cones:Coned unloading lane|yard-gate:Freight check-in gate|yard-lights:Portable inspection lighting|yard-overflow:Overflow pallet corral|yard-repack:Repacking station|yard-release:Cleared freight pickup|yard-weigh:Weigh-in checkpoint'
  };
  for(const [category,list] of Object.entries(lists)) for(const row of list.split('|')){
    const [id,name]=row.split(':'); add(id,name,category);
  }
  return entries;
})();
window.portProps.push(...window.yardEntries);
