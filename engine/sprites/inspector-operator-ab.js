// The local comparison server mounts two renderers on a single simulation.
// Both observe each sample so a switch never restarts a stride.
const query = new URLSearchParams(location.search);
const study = document.querySelector('meta[name="operator-c"]');
const ready = new Set(study?.content.split(' '));
const first = study && query.get('baseline') !== 'a' ? 'b' : 'a';
const second = study ? 'c' : 'b';
const [baseline, candidate] = await Promise.all([
  first === 'a' ? import('./actors.js?original') : import('./actors.js?whole'),
  study ? import('./actors.js?tailored') : import('./actors.js?whole')
]);

export async function createVintageActors(G, options) {
  if (options.localOnly) return candidate.createVintageActors(G,options);
  const [before, after] = await Promise.all([
    baseline.createVintageActors(G,options), candidate.createVintageActors(G,options)
  ]);
  // Fail visibly if the browser did not apply the requested import scopes.
  for (const [group,root] of [[before,first === 'a' ? '/__original/' : '/assets/vintage/'],
                              [after,study ? '/__tailored/' : '/assets/vintage/']]) {
    if (group.root.children.some(node => node.userData.skin && node.material.map.userData.sourceURL &&
        !node.material.map.userData.sourceURL.includes(root)))
      throw Error('Operator art did not load from '+root);
  }
  let active;
  function select(useCandidate) {
    active = useCandidate ? after : before;
    before.root.visible = !useCandidate;
    after.root.visible = useCandidate;
  }
  select(query.get('art') !== first);
  const createTake=study && (await import('./inspector-operator-take.js')).createTake;
  const panel = controls(G,select,after,createTake,()=>({group:active,useCandidate:active===after}));
  return {
    get root() { return active.root; },
    get diagnostics() { return active.diagnostics; },
    update(...args) { before.update(...args); after.update(...args); panel.take?.draw(); },
    reset(...args) { before.reset(...args); after.reset(...args); },
    dispose() { panel.dispose(); before.dispose(); after.dispose(); }
  };
}

function controls(G,select,after,createTake,active) {
  const fr = window.CZMapLanguage?.language === 'fr';
  const t = (en,frText) => fr ? frText : en;
  const bar = document.createElement('div');
  bar.id = 'operator-ab';
  bar.hidden = true;
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label',t('Compare operator sprites','Comparer les opérateurs'));
  document.body.append(bar);
  function button(name,label,title,action) {
    const el = document.createElement('button');
    el.dataset.ab = name;
    el.textContent = label;
    el.title = title;
    el.onclick = event => {
      if (event.detail) el.blur();
      action();
    };
    bar.append(el);
    return el;
  }
  const toggleHint = t('Switch operators','Changer de version')+' · F7 / `';
  const labels = {a:'A  Original',b:'B  '+t('Whole body','Corps entier'),c:'C  '+t('Tailored','Ajusté')};
  const a = button(first,labels[first],toggleHint,()=>swap(false));
  const b = button(second,labels[second],toggleHint,()=>swap(true));
  const take = createTake && createTake(G,bar,first,active,t,freeze,ready);
  const clock = button('clock','',t('Freeze or resume the match','Figer ou reprendre la partie')+' · F8',freeze);
  button('step','+ 1',t('Advance one frame','Avancer d’une image'),()=>{
    if (take?.step()) return;
    if (!G.matchQA.manual) freeze();
    G.matchQA.step();
  });
  const hint = document.createElement('span');
  bar.append(hint);
  const next = button('target','',t('Next operator · Space','Opérateur suivant · Espace'),()=>G.spectator.next());
  const names = {cold_front:'Cold Front',gi_7:'GI-7',c_squadron:'C-Squadron',sonder_9:'Sonder-9',
    navtac:'NAVTAC',free_rifles:'Free Rifles',jackal_crew:'Jackal Crew',red_cell:'Red Cell'};
  const cameraHint = document.createElement('small');
  cameraHint.textContent = t('Drag to orbit  ·  Scroll to zoom  ·  Space for next  ·  H for HUD',
    'Glisser pour tourner  ·  Molette pour zoomer  ·  Espace pour changer  ·  H pour l’interface');
  bar.append(cameraHint);
  function swap(useCandidate) {
    select(useCandidate);
    a.setAttribute('aria-pressed',String(!useCandidate));
    b.setAttribute('aria-pressed',String(useCandidate));
  }
  swap(after.root.visible);
  function refreshClock() {
    clock.textContent = G.matchQA.manual ? t('▶  Play','▶  Lecture') : t('Ⅱ  Freeze','Ⅱ  Figer');
    hint.textContent = t('F7  Swap','F7  Alterner')+'  ·  F8  '+
      (G.matchQA.manual ? t('Resume','Reprendre') : t('Freeze','Figer'));
  }
  function freeze() {
    if (G.matchQA.manual) take?.reset();
    G.matchQA.manual = !G.matchQA.manual;
    refreshClock();
  }
  function shortcut(event) {
    if (bar.hidden || event.metaKey || event.ctrlKey || event.altKey ||
        event.target.closest?.('input,select,textarea,[contenteditable=true]')) return;
    if (!['Backquote','F7','F8'].includes(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (event.code === 'F8' || (event.code === 'Backquote' && event.shiftKey)) freeze();
    else swap(!after.root.visible);
  }
  window.addEventListener('keydown',shortcut,true);

  let initialized = false, animation;
  function render() {
    animation = requestAnimationFrame(render);
    const playing = window.__ready && G.game.state === 'playing';
    if (bar.hidden === !!playing) bar.hidden = !playing;
    if (!playing) {
      // Escape uses the regular game menu. Release the test clock to let
      // the menus, resume transition and any subsequent match work normally.
      if (initialized && G.matchQA?.manual) freeze();
      return;
    }
    const view = window.__spectator;
    if (!initialized) {
      initialized = true;
      if (G.spectator.neutral && G.matchQA.manual) {
        // Enter the opening move on the actual match clock, just after buy time.
        view.step(370);
        const cold = G.matchRounds.state.players.find(p=>p.alive && p.skin==='cold_front');
        if (cold) view.follow(cold.id);
        const pose = study && query.get('pose');
        const preview = pose && ['death','walk','run','crouchWalk'].includes(pose);
        view.setPose(preview
          ? {distance:3.65,orbitYaw:1.91,orbitPitch:.04,fov:53}
          : {distance:3.9,orbitYaw:2.6,orbitPitch:.13,fov:53});
        if (preview) take.reset(pose);
        view.setHUD(false);
      }
      refreshClock();
    }
    // Refresh orbit/zoom, asynchronous equipment and the selected actor
    // group even when the simulation and weapon clocks are stopped.
    if (G.matchQA.manual) {
      take?.frameTarget(view);
      view.draw();
    }
    const observing = G.spectator.active;
    if (bar.classList.contains('observing') !== observing) bar.classList.toggle('observing',observing);
    const target = observing && G.spectator.target;
    const label = target ? (names[target.skin] || target.skin || target.name)+'  →' : '';
    if (next.textContent !== label) next.textContent = label;
    if (study) {
      const poses = after.diagnostics.poses;
      const fallback = pose => names[pose?.skin] && pose.atlas &&
        !ready.has(pose.atlas === pose.skin ? pose.skin+'-unarmed' : pose.atlas);
      const count = target ? Number(take.override ? !ready.has(target.skin+'-'+take.override) : !!fallback(poses[target.id])) :
        Object.values(poses).filter(pose=>pose.visible && fallback(pose)).length;
      const text = !count ? labels.c : target ? t('C  Using B','C  Utilise B') :
        labels.c+' · '+count+t(' on B',' sur B');
      if (b.textContent !== text) {
        b.textContent = text;
        b.title = count ? t('Missing C loadouts use B artwork','Les équipements manquants de C utilisent les images de B') : toggleHint;
      }
    }
  }
  animation = requestAnimationFrame(render);
  return {take,dispose() {
    take?.dispose();
    cancelAnimationFrame(animation);
    window.removeEventListener('keydown',shortcut,true);
    bar.remove();
  }};
}
