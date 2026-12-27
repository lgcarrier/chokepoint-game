import { ROUND_RADIO } from '../radio.js';

const menuGroups = [['Z','Team'],['X','Group'],['C','Reports']];
// Calls without a menu slot need a short label independent of the speaker.
const extras = {
  affirmative:['Reports','Acknowledge (alternate)','Accuser réception (variante)'],
  moveout:['Round start','Move out','En route'],
  lockload:['Round start','Weapons ready','Armes en main'],
  okaygo:['Round start','Ready to go','Prêts à partir'],
  grenade:['Combat','Grenade thrown','Grenade lancée'],
  planted:['Objectives','Charge planted','Charge amorcée'],
  defused:['Objectives','Charge defused','Charge désamorcée'],
  rescued:['Objectives','Hostage rescued','Otage secouru'],
  hostagedown:['Objectives','Hostage killed','Otage tué'],
  opswin:['Round results','Spec-Ops win','Victoire des Forces spéciales'],
  mrcwin:['Round results','Mercs win','Victoire des Mercenaires'],
  draw:['Round results','Draw','Match nul']
};

export function normalizeSearch(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[‘’]/g,"'").trim();
}

export function radioCatalog() {
  const {menus,lines} = ROUND_RADIO;
  const takes = [];
  function add(item, category, shortcut = '') {
    const line = lines[item];
    const itemName = line.menu || extras[item]?.[1] || item;
    const french = line.fr.menu || extras[item]?.[2] || itemName;
    const versions = [['en','English',line,itemName],['fr-CA','Français (Québec)',line.fr,french]];
    let number = 0;
    for (const [language,name,localized,menu] of versions) {
      for (const speaker of ['OPS','MRC']) {
        const id = ['radio',item,language,speaker].join('/');
        const file = localized[speaker];
        const caption = typeof localized.text === 'string' ? localized.text : localized.text[speaker];
        const text = normalizeSearch([id,category,shortcut,itemName,french,name,speaker,caption,file].join(' '));
        takes.push({id,item,itemName,category,shortcut,cue:language,language,name,speaker,caption,menu,file,
          number:++number,count:4,text});
      }
    }
  }
  menus.forEach((commands,i) => {
    const [key,category] = menuGroups[i];
    commands.forEach((item,slot) => {
      add(item,category,key+(slot+1));
      // Solo alternates the two recordings on repeated acknowledgements.
      if (item === 'roger') add('affirmative',category);
    });
  });
  const listed = new Set(takes.map(t => t.item));
  for (const item of Object.keys(lines))
    if (!listed.has(item)) add(item,extras[item]?.[0] || 'Automatic');
  return takes;
}
