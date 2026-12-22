// IDs are durable references in saved map reviews.
window.interiorStyles = {
  classic: 'Early-2000s office',
  modern: 'Modern office',
  dispatch: 'Port operations office'
};
window.interiorProps = Object.entries({
  classic: [
    ['pedestal-desk', 'Laminate pedestal desk', 'wood writing drawers workstation'],
    ['cubicle-partition', 'Fabric cubicle partition', 'divider pinboard acoustic screen'],
    ['swivel-chair', 'Padded swivel chair', 'seat blue upholstery casters'],
    ['crt-monitor', 'CRT monitor', 'computer cathode ray tube screen display'],
    ['pc-tower', 'Beige PC tower', 'computer desktop floppy cd drive'],
    ['keyboard', 'Full-size keyboard', 'computer keys number pad', 'desktop'],
    ['wired-mouse', 'Wired mouse', 'computer pointer scroll wheel', 'desktop'],
    ['desk-phone', 'Corded desk phone', 'telephone handset keypad extension', 'desktop'],
    ['filing-cabinet', 'Four-drawer filing cabinet', 'steel files archive'],
    ['binder-bookcase', 'Binder bookcase', 'shelf folders binders books'],
    ['floor-copier', 'Floor copier', 'photocopier multifunction printer scanner'],
    ['inbox-tray', 'Wire inbox tray', 'letter paper basket incoming', 'desktop'],
    ['water-cooler', 'Bottled water cooler', 'dispenser jug break room'],
    ['drip-coffee-maker', 'Drip coffee maker', 'carafe brewer break room', 'desktop']
  ],
  modern: [
    ['sit-stand-desk', 'Sit-stand desk', 'adjustable height electric workstation'],
    ['mesh-chair', 'Mesh task chair', 'ergonomic office seat adjustable lumbar'],
    ['monitor-arm', 'Widescreen monitor on articulated arm', 'flat panel display computer monitor arm', 'desktop'],
    ['laptop', 'Open laptop', 'notebook portable computer trackpad', 'desktop'],
    ['docking-station', 'Docking station', 'usb dock hub ethernet ports', 'desktop'],
    ['conference-table', 'Conference table with recessed power', 'meeting boardroom tabletop'],
    ['conference-chair', 'Conference chair', 'meeting seat cantilever sled'],
    ['mobile-whiteboard', 'Mobile whiteboard', 'dry erase marker board wheels meeting'],
    ['glass-partition', 'Glass partition', 'divider frosted glazed panel'],
    ['reception-counter', 'Reception counter', 'front entrance lobby desk'],
    ['visitor-sofa', 'Visitor sofa', 'couch lounge lobby seating'],
    ['office-planter', 'Office planter', 'indoor plant leaves foliage pot'],
    ['espresso-machine', 'Countertop espresso machine', 'coffee steam portafilter break room', 'desktop']
  ],
  dispatch: [
    ['dispatch-console', 'Dispatch console', 'control desk terminal operator station'],
    ['radio-base', 'Desktop radio base station', 'receiver transceiver speaker tuning', 'desktop'],
    ['dispatch-mic', 'Gooseneck dispatch microphone', 'paging push to talk mic', 'desktop'],
    ['shift-roster', 'Shift-roster board', 'schedule staff watch assignments', 'wall'],
    ['harbor-chart', 'Harbor chart board', 'harbour nautical map berths', 'wall'],
    ['key-cabinet', 'Key cabinet', 'hook keys security box', 'wall'],
    ['time-clock', 'Time clock', 'punch clock attendance shift', 'wall'],
    ['time-card-rack', 'Time-card rack', 'punch cards attendance slots', 'wall'],
    ['plan-chest', 'Steel plan chest', 'blueprints flat file wide drawers'],
    ['manifest-pigeonholes', 'Manifest pigeonholes', 'mail slots cargo papers sorting'],
    ['label-printer', 'Label printer', 'thermal barcode shipping stickers', 'desktop'],
    ['handheld-scanner', 'Rugged handheld scanner in cradle', 'inventory barcode dock reader', 'desktop'],
    ['safety-locker', 'Safety-gear locker', 'ppe high visibility vest hard hat storage']
  ]
}).flatMap(([style, rows]) => rows.map(([id, name, keywords, surface]) => ({
  id, name, keywords, style, surface: surface || (['crt-monitor','pc-tower'].includes(id) ? 'desktop' : 'floor')
})));
