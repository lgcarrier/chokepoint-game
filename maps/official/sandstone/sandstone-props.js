
// World-space footprints used by both the fortress renderer and level collision.
// +Z points toward the supply yard. Positions are horizontal centres at floor height.
function sandstoneLandmarks() {
  const items = [];
  function add(id,kind,x,y,z,w,h,d,options={}) {
    items.push({id,kind,position:[x,y,z],size:[w,h,d],...options});
  }
  add('ruined-dome','dome',14,3.5,23,6.4,6.65,6.2);
  add('dome-masons-supplies','crate-stack',18.26,3.5,22.1,1.62,1.86,1.45);
  add('belvedere-tarp','tarp-load',10.9,3.5,31.7,2.65,1.28,1.52);
  add('belvedere-case','crate',24.6,3.5,20.6,1.58,1.22,1.38);
  add('belvedere-pallet','crate-stack',22.65,3.5,20.25,1.72,1.83,1.54);
  add('belvedere-west-cases','crate',12.96,3.5,32.2,1.38,.98,1.16);
  add('b-freight','container',92.35,0,20.2,2.44,2.59,6.06);
  add('b-receiving-stack','crate-stack',91.85,0,24.25,1.84,2.04,1.69);
  add('b-receiving-case','crate',89.9,0,24.18,1.60,1.17,1.26);
  add('b-north-cache','tarp-load',80.3,0,14.0,2.7,1.3,1.56);
  add('b-north-case','crate',82.65,0,13.9,1.4,1.10,1.24);
  add('b-freight-pallet','tarp-load',88.7,0,18.7,2.42,1.32,1.59);
  add('mid-saloon','sedan',56.4,0,39.1,4.4,1.46,1.93);
  add('mid-drum','barrel',60.25,0,39.2,.62,.9,.62);
  add('mid-rust-drum','barrel',60.9,0,39.55,.63,.88,.63,{color:'rust'});
  add('lower-saloon','sedan',55.04,-3.5,55.32,1.28,1.17,3.76);
  add('yard-canvas-lorry','truck',14.65,0,89.8,5.85,2.72,2.4);
  add('yard-open-lorry','truck',12.55,0,83.3,2.35,2.57,5.85,{open:true});
  add('yard-shade-cargo','tarp-load',26.65,0,89.75,3.0,1.47,2.04);
  add('yard-stack','crate-stack',31.1,0,90.4,1.62,1.86,1.53);
  add('yard-case','crate',29.45,0,91.1,1.4,1.17,1.28);
  add('yard-transit-load','tarp-load',22.3,0,84.5,2.69,1.34,1.67);
  add('yard-transit-case','crate',24.4,0,84.7,1.30,.99,1.18);
  add('yard-canopy','canopy',28.72,0,90.2,6.5,3.4,4.42,{collide:false});
  for(const dx of [-2.96,2.96]) for(const dz of [-1.91,1.91])
    add('yard-canopy-post-'+dx+'-'+dz,'post',28.72+dx,0,90.2+dz,.15,3.32,.15);
  add('north-rations','tarp-load',40.35,0,11.6,2.32,1.29,1.36);
  add('north-rations-case','crate',42.25,0,11.57,1.22,1.03,1.12);
  add('merc-cases','crate-stack',62.8,0,92.9,1.52,1.87,1.44);
  // Restoration stock in the middle of the belvedere. Each cut stone has
  // its own hull, including the offset cap and the shorter flanking piece.
  add('a-quarry-bed','stone-block',22.65,3.5,32.38,2.38,.72,1.34);
  add('a-quarry-cap','stone-block',22.4,4.22,32.48,1.72,.98,1.07);
  add('a-quarry-offcut','stone-block',24.6,3.5,32.29,1.20,.65,1.06);
  add('a-hoist-cargo','tarp-load',17.58,3.5,27.20,1.94,1.73,1.69);
  add('a-masons-pallets','pallet-stack',15.17,3.5,34.35,2.02,.91,1.45);

  // Separate B's receiving bays. The container and its existing stacks mark
  // the eastern bay; a central shipment leaves two routes through the site.
  add('b-transit-cases','crate-stack',81.65,0,21.90,2.23,2.15,1.78);
  add('b-transit-boards','pallet-stack',83.36,0,21.24,1.17,.92,1.45);
  add('b-forward-bags','sandbags',86.95,0,27.50,2.62,1.1,.87);
  add('b-forward-crate','crate',88.90,0,27.79,1.18,1.47,1.14);
  add('b-empty-pallets','pallet-stack',77.29,0,18.0,1.55,.87,1.27);

  // Leave the doors and the central carriageway open. Offset the bridge,
  // Long and underpass stock to interrupt long diagonals at different heights.
  add('bridge-repair-block','stone-block',47.72,0,44.90,2.1,1.12,1.46);
  add('bridge-repair-cap','stone-block',47.55,1.12,44.85,1.68,.66,1.21);
  add('bridge-staging-bags','sandbags',54.20,0,44.55,2.53,1.05,.82);
  add('bridge-staging-drum','barrel',55.93,0,44.85,.66,1.07,.66,{color:'rust'});
  add('long-bastion-bags','sandbags',14.05,0,56.25,2.65,1.12,.93);
  add('long-bastion-crate','crate',12.98,0,57.58,1.35,1.52,1.40);
  add('long-road-pallet','tarp-load',19.15,0,64.78,2.24,1.78,1.54);
  add('long-road-drum','barrel',20.12,0,66.12,.68,1.03,.68,{color:'rust'});
  add('short-landing-stone','stone-block',38.71,0,35.09,1.25,1.12,1.21);
  add('cross-repair-cases','crate-stack',67.45,0,24.19,1.63,1.88,1.23);
  add('cross-repair-stone','stone-block',68.94,0,24.35,1.08,.72,1.22);
  add('gallery-block','stone-block',49.57,-4.32,43.38,1.28,1.28,2.10);
  add('gallery-block-chip','stone-block',49.59,-4.32,45.02,1.23,.69,.96);
  add('tunnel-south-bags','sandbags',84.79,-2,68.33,1.02,.97,2.79);
  add('tunnel-old-cases','crate-stack',79.16,-2,60.53,1.40,1.76,1.53);

  // Smaller receiving clusters protect the spawn exits and break up the
  // open middle of the supply yard, while the courtyard starts stay clear.
  add('fort-quartermaster','crate-stack',43.55,0,19.68,1.82,1.66,1.26);
  add('fort-quartermaster-pallet','pallet-stack',45.34,0,19.58,1.39,.72,1.22);
  add('yard-export-cases','crate-stack',20.2,0,76.24,2.12,2.03,1.52);
  add('yard-export-drum','barrel',21.83,0,76.50,.74,1.05,.74,{color:'rust'});
  add('yard-water-tank','ibc-tote',29.9,0,81.28,1.42,1.28,1.22);
  add('yard-water-tank-upper','ibc-tote',29.9,1.28,81.28,1.42,1.28,1.22);
  add('yard-water-tank-spare','ibc-tote',31.46,0,81.1,1.42,1.28,1.22);
  add('yard-truckside-bags','sandbags',31.25,0,85.68,.96,1.04,2.51);
  add('south-receiving-cargo','tarp-load',55.63,0,93.56,2.94,1.65,1.68);
  add('south-receiving-pallets','pallet-stack',57.84,0,93.78,1.40,.83,1.31);
  add('south-east-equipment','crate-stack',61.5,0,85.62,1.89,1.83,1.31);
  add('east-apron-bags','sandbags',75.21,0,90.30,2.82,1.08,.91);
  // Roofed lookouts and ruined stores back the existing impassable boundary.
  // Their physical bulk also blocks cross-lane sightlines above that wall.
  add('north-watch-house','tower',44.4,-.24,4.48,8.45,6.30,4.46);
  add('south-garrison','tower',62.1,-.18,98.48,7.62,6.62,3.94,{awning:true});
  add('south-gate-tower','tower',44.15,-.18,98.24,3.96,4.86,3.91);
  add('yard-west-lookout','tower',5.95,-.25,90.5,3.66,5.35,4.85);
  add('yard-south-store','tower',32.45,-.22,95.89,4.75,4.96,3.33);
  add('long-vault-store','tower',25.80,-.15,59.85,5.1,4.67,10.9,{ruin:true});
  add('long-watch-house','tower',25.56,-.13,48.83,4.43,5.49,5.58);
  add('belvedere-watch','tower',11.25,1.0,14.70,4.85,7.33,4.10,{ruin:true});
  add('b-court-watch','tower',98.65,-.24,16.35,2.79,5.75,4.20);
  return items;
}

export { sandstoneLandmarks };
