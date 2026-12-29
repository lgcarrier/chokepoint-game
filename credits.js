import notices, {gameVersion, gameBuild} from './credits-data.js';

const openButton = document.getElementById('open-credits');
const qrLicence = document.getElementById('uqr-licence')?.content.textContent.trim();
const dialog = document.createElement('dialog');
dialog.id = 'credits-dialog';
dialog.setAttribute('aria-labelledby','credits-title');
document.body.append(dialog);

function node(name,...children) {
  const el = document.createElement(name);
  el.append(...children);
  return el;
}

// Solo, the hosted lobby and the local lobby each translate their own tagline.
const tagline = document.querySelector('#home > .tagline, main > .tag, main > .eyebrow');
if (tagline) {
  const row = node('div');
  row.className = 'menu-meta';
  const version = node('span','v'+gameVersion+' · '+gameBuild.slice(0,8));
  version.className = 'game-version';
  version.title = gameBuild;
  tagline.before(row);
  row.append(tagline,version);
}

function link(label,href) {
  return Object.assign(node('a',label),{href,target:'_blank',rel:'noopener noreferrer'});
}
function disclosure(title,note,...children) {
  return node('details',node('summary',node('span',node('b',title),node('small',note))),...children);
}
function original(text) {
  return Object.assign(node('pre',text),{lang:'en',dir:'ltr'});
}

function render(french) {
  const t = (en,fr) => french ? fr : en;
  const close = node('button',t('Close','Fermer'));
  close.type = 'button';
  close.id = 'close-credits';
  close.autofocus = true;
  close.onclick = () => dialog.close();
  const title = node('h2',openButton.textContent);
  title.id = 'credits-title';
  const head = node('div',node('div',node('strong','Chokepoint'),title),close);
  head.className = 'credits-heading';

  const work = node('section',
    node('h3',t('Origins and inspiration','Origines et inspirations')),
    node('p',link('Saltline','https://claude.ai/artifact/BGY1SztrAYcJQHSsnHHGmp'),t(
      ' by Felix Rieseberg provided the starting point for Chokepoint’s engine, procedural scenery and parts of its sound synthesis.',
      ', de Felix Rieseberg, a servi de point de départ au moteur de Chokepoint, à la génération des décors et à une partie de la synthèse sonore.')),
    node('p',t('The copy of Saltline used for this project had no explicit licence. Chokepoint’s copyright notice grants no rights to the original Saltline code.',
      'La copie de Saltline utilisée pour ce projet ne contenait aucune licence explicite. L’avis de droit d’auteur de Chokepoint n’accorde aucun droit sur le code original de Saltline.')),
    node('p',link('Counter-Strike 1.6','https://store.steampowered.com/app/10/CounterStrike/'),t(
      ' by Valve inspired the team tactics, round objectives and radio commands. Chokepoint is an independent game with original artwork and radio dialogue in English and Québec French.',
      ', de Valve, a inspiré les tactiques d’équipe, les objectifs des manches et les commandes radio. Chokepoint est un jeu indépendant avec ses propres illustrations et dialogues radio en anglais et en français québécois.')),
    node('p',link('ReGameDLL','https://github.com/s1lentq/ReGameDLL_CS/tree/70307312cde05cec5d73a3d3a384b4bdac3d5fe2'),
      t(' was a reference for movement, equipment and ballistics.',' a servi de référence pour les déplacements, l’équipement et la balistique.'))
  );

  const software = node('section',
    node('h3',t('Software licences','Licences des logiciels')),
    node('p',t('Expand a component to read its original licence.','Sélectionnez un composant pour lire sa licence originale en anglais.')),
    disclosure('Three.js r180',t('3D rendering and the SMAA WebGL port · MIT','Rendu 3D et adaptation de SMAA pour WebGL · MIT'),
      original(notices.three)),
    disclosure('SMAA v2.8',t('Anti-aliasing filter','Filtre anticrénelage'),
      original(notices.attribution+'\n\n'+notices.smaa))
  );
  if (qrLicence) software.append(disclosure('uqr',
    t('Spectator invitation QR codes · MIT','Codes QR des invitations de spectateurs · MIT'),original(qrLicence)));

  const labels = {steps:t('Footsteps','Bruits de pas'),weapons:t('Weapon fire and handling','Tirs et maniement des armes'),
    ricochets:'Ricochets'};
  const count = notices.sounds.reduce((sum,artist)=>sum+artist.tracks.length,0);
  const artists = new Set(notices.sounds.map(artist=>artist.name)).size;
  const recordings = disclosure(t('Contributors and recordings','Contributions et enregistrements'),
    t(artists+' contributors · '+count+' recordings',artists+' personnes · '+count+' enregistrements'));
  for (const [group,label] of Object.entries(labels)) {
    const list = node('ul');
    for (const artist of notices.sounds.filter(item=>item.group===group)) {
      const tracks = node('span');
      for (const track of artist.tracks) {
        const audio = link(track.id,track.url);
        audio.setAttribute('aria-label',artist.name+' · Freesound '+track.id);
        tracks.append(audio);
      }
      list.append(node('li',node('b',artist.name),tracks));
    }
    recordings.append(node('h4',label),list);
  }
  const sound = node('section',
    node('h3',t('Sound effects','Effets sonores')),
    node('p',t('The footsteps, weapon sounds and ricochets include samples from ',
      'Les bruits de pas, les sons des armes et les ricochets comprennent des extraits de '),
      link('Freesound','https://freesound.org/'),t(' shared under ',' diffusés sous '),
      link(t('CC0 1.0 Universal','CC0 1.0 Universel'),'https://creativecommons.org/publicdomain/zero/1.0/'),'.'),
    recordings
  );
  const body = node('div',work,software,sound);
  body.className = 'credits-body';
  body.tabIndex = 0;
  dialog.replaceChildren(head,body);
}

openButton.addEventListener('click',()=>{
  render(document.documentElement.lang.startsWith('fr'));
  dialog.showModal();
});
dialog.addEventListener('click',event=>{
  if (event.target!==dialog) return;
  const r=dialog.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)
    dialog.close();
});
dialog.addEventListener('close',()=>openButton.focus({preventScroll:true}));
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()});
