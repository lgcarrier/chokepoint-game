// The menu receives only validated, locally installed map records. Replay links
// and game URLs are built by the launcher, never read from imported data.
function createMapLibrary(t, playMap, onChange) {
  'use strict';
  const $ = id => document.getElementById(id);
  const storage = window.ChokepointMods;
  const dialog = $('package-dialog');
  const drop = $('drop-zone');
  const status = $('mod-status');
  const picker = $('map-file');
  const list = $('mod-list');
  const name = map => map.names[CZMapLanguage.language];
  const modes = map => map.variants.map(v => {
    const label=v.names?.[CZMapLanguage.language];
    if(v.group==='solo')return label||t('Mission solo','Solo mission');
    const mode=v.group==='defusal'?t('Désamorçage','Bomb defusal'):t('Sauvetage d’otages','Hostage rescue');
    return label?mode+' · '+label:mode;
  }).join(' / ');
  const byline = map => map.author + ' · v' + map.version;
  let maps = [], busy = false, offline = false;
  let generation = 0;

  async function refresh(focus=false) {
    const generationAtStart = ++generation;
    let next;
    try {
      next = await storage.list();
    } catch {
      next = null;
    }
    if (generationAtStart !== generation) return;
    if (offline && next) status.textContent = '';
    offline = !next || !window.crypto?.subtle;
    maps = next || [];
    onChange(maps, focus);
  }
  function element(parent, tag, content, className) {
    const node = document.createElement(tag);
    if (content) node.textContent = content;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }
  function render() {
    list.replaceChildren();
    $('add-map').disabled = busy || offline;
    if (offline) {
      status.textContent = !window.crypto?.subtle
        ? t('Pour importer une carte, utilisez localhost ou une connexion HTTPS.','Use localhost or HTTPS to import a map.')
        : t('Le stockage local est indisponible. Les cartes officielles restent accessibles.',
        'Local storage is unavailable. You can still play the official maps.');
      return;
    }
    if (!maps.length) {
      element(list,'li',t('Aucune carte additionnelle installée.','No additional maps installed.'),'empty');
      return;
    }
    const collator = new Intl.Collator(CZMapLanguage.language);
    for (const map of [...maps].sort((a,b) => collator.compare(name(a), name(b)))) {
      const row = element(list,'li');
      row.dataset.id = map.id;
      const image = element(row,'img');
      image.alt = '';
      image.src = map.image;
      image.loading = 'lazy';
      const details = element(row,'div',null,'mod-details');
      element(details,'small',map.enabled ? t('Active','Enabled') : t('Désactivée','Disabled'));
      element(details,'strong',name(map));
      element(details,'p',byline(map) + ' · ' + modes(map));
      const actions = element(row,'div',null,'map-actions');
      if (map.enabled) {
        const play = element(actions,'button',t('Jouer','Play'),'gold');
        play.setAttribute('aria-haspopup','dialog');
        play.onclick = () => playMap(map);
      }
      const toggle = element(actions,'button',map.enabled ? t('Désactiver','Disable') : t('Activer','Enable'));
      toggle.onclick = () => update(() => storage.setEnabled(map.id,!map.enabled),
        map.enabled ? t('Carte désactivée.','Map disabled.') : t('Carte activée.','Map enabled.'));
      const remove = element(actions,'button',t('Retirer','Remove'),'remove');
      remove.onclick = () => showPackage(map);
    }
  }

  // A single action can run at a time. Re-read the installed list only after a
  // successful transaction, including when replacing a previous version.
  async function update(action, done) {
    if (busy) return;
    busy = true;
    $('add-map').disabled = true;
    list.inert = true;
    status.textContent = t('Mise à jour…','Updating…');
    try {
      await action();
      status.textContent = done;
      await refresh();
    } catch {
      status.textContent = t('Mise à jour impossible. Vérifiez le fichier et le stockage de votre navigateur.',
        'Update failed. Check the package and available browser storage.');
    } finally {
      list.inert = busy = false;
      $('add-map').disabled = offline;
    }
  }
  function showPackage(map, file) {
    const prior = maps.find(item => item.id === map.id);
    const size = file && new Intl.NumberFormat(CZMapLanguage.language,{style:'unit',unit:'kilobyte',maximumFractionDigits:1}).format(file.size / 1000);
    $('package-title').textContent = name(map);
    $('package-author').textContent = byline(map);
    $('package-description').textContent = typeof map.description === 'string'
      ? map.description : map.description[CZMapLanguage.language];
    $('package-info').textContent = [modes(map),size].filter(Boolean).join(' · ');
    $('package-prompt').textContent = !file
      ? t('Retirer cette carte du navigateur ? Pour la réinstaller, il vous faudra son fichier .cpmap.',
          'Remove this map from the browser? You will need the .cpmap file to install it again.')
      : prior
        ? t('Remplacer « '+name(prior)+' » (v'+prior.version+') ? Les anciennes reprises nécessitent leur version d’origine.',
            'Replace “'+name(prior)+'” (v'+prior.version+')? Previous recordings require the original version.')
        : t('Cette carte est compatible. Une fois installée, elle sera active dans les modes indiqués.',
            'This map is compatible. It will be enabled in the modes listed above.');
    $('package-confirm').textContent = !file ? t('Retirer','Remove') : prior ? t('Remplacer','Replace') : t('Installer','Install');
    dialog.returnValue = 'cancel';
    dialog.onclose = () => {
      dialog.onclose = null;
      if (dialog.returnValue !== 'confirm') return;
      if (file) update(() => storage.install(file,map.hash),t('Carte installée.','Map installed.'));
      else update(() => storage.remove(map.id),t('Carte retirée.','Map removed.'));
    };
    dialog.showModal();
  }
  async function preview(files) {
    if (busy || dialog.open || offline) return;
    if (files.length !== 1 || !/\.cpmap$/i.test(files[0].name)) {
      status.textContent = t('Choisissez un seul fichier .cpmap.','Choose one .cpmap file.');
      return;
    }
    const file = files[0];
    busy = $('add-map').disabled = list.inert = true;
    status.textContent = t('Vérification de la carte…','Checking map…');
    try {
      const map = await storage.preview(file);
      status.textContent = '';
      if (!$('mods').hidden) showPackage(map,file);
    } catch {
      status.textContent = t('Fichier .cpmap invalide ou incompatible. Aucune carte n’a été modifiée.',
        'Invalid or incompatible .cpmap file. No maps were changed.');
    } finally {
      busy = $('add-map').disabled = list.inert = false;
    }
  }
  $('add-map').onclick = () => picker.click();
  picker.onchange = () => {
    if (picker.files.length) preview(picker.files);
    picker.value = '';
  };
  drop.ondragover = event => {
    event.preventDefault();
    drop.classList.add('dragging');
  };
  drop.ondragleave = event => {
    if (!drop.contains(event.relatedTarget)) drop.classList.remove('dragging');
  };
  drop.ondrop = event => {
    event.preventDefault();
    drop.classList.remove('dragging');
    preview(event.dataTransfer.files);
  };
  return { refresh, render };
}
