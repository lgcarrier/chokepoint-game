// Optional first-party statistics. No account IDs, reports or game tokens in browser storage.
(() => {
  'use strict';
  const origin = 'https://chokepoint.aidaredevils.chatgpt.site';
  const key = 'chokepoint.solo.analytics.v1';
  const visitorKey = 'chokepoint.solo.visitor.v1', maxAge = 30*86400000;
  const available = location.origin === origin && window === window.top && !navigator.webdriver &&
    !window.document?.querySelector('meta[name="chokepoint-private"]');
  const allowedParams = new Set(['map','variant','rules','layer','hour','from','weapon',
    'scrimmage','ops','mrc','takeover','team','bots','policy']);
  const pending = [];
  const activityRequests = new Set();
  let presence, opening, pendingPulse, awaitingOutcome = false, visitRetry = 0;
  let storageFailed = false;
  let sharing = readConsent(), current = null, token = null, seq = 0, retryAt = 0;

  function readConsent() {
    if (!available || storageFailed) return false;
    try {
      const saved = localStorage.getItem(key);
      // Only an unset preference takes the default. An explicit opt-out
      // survives navigation, and unreadable or unexpected values stay off.
      return saved === null || saved === '1';
    } catch { return false; }
  }
  function updateConsent(value) {
    if (available && !value) {
      try { localStorage.removeItem(visitorKey); } catch { /* Storage may be unavailable. */ }
    }
    if (sharing === value) return;
    sharing = value;
    pending.length = 0;
    current?.abort();
    current = token = null;
    seq = retryAt = 0;
    for (const request of activityRequests) request.abort();
    presence = opening = pendingPulse = null;
    awaitingOutcome = false;
    visitRetry = 0;
    window.dispatchEvent(new Event('cp:analytics-consent'));
  }
  function setConsent(value) {
    if (!available || typeof value !== 'boolean') return false;
    try {
      localStorage.setItem(key,value ? '1' : '0');
      storageFailed = false;
    } catch {
      storageFailed = true;
      updateConsent(false);
      return false;
    }
    updateConsent(value && readConsent());
    return value === sharing;
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) updateConsent(event.newValue === '1' && readConsent());
  });
  window.addEventListener('pageshow', () => {
    updateConsent(readConsent());
    if (launcher()) visit();
  });

  // The title screen and Play again can change sides without changing the
  // URL. The spectator camera also appears when a player dies.
  const spectating = () => window.__G?.matchRounds?.spectatorOnly === true;

  // Only launcher-supported gameplay parameters. Debug, automated, replay,
  // observer tools and private multiplayer URLs are always ineligible.
  function enabled() {
    if (!sharing || location.pathname !== '/chokepoint.html' || location.hash) return false;
    const map = window.__CHOKEPOINT_MAP, game = window.__G;
    if (!game || game.gameplay || game.botPolicy?.recording || game.matchQA || map?.mod !== false ||
        map.id.startsWith('mod-') ||
        (map.mode !== 'practice' && !game.matchRounds?.human?.human && !spectating())) return false;
    const params = new URLSearchParams(location.search);
    for (const name of params.keys()) if (!allowedParams.has(name)) return false;
    return params.get('map') === map.id && params.get('variant') === map.variant &&
      params.get('team') !== 'spectator';
  }

  // Copy only counts and known game labels. Discard arbitrary metadata, even
  // nested values and custom serialization methods, before anything is queued.
  const totals = ['ops','mrc','first','completed','won','seconds','deaths','takeovers','plants',
    'defuses','rescues','vipEscapes','drills','stalledMs','routeFailures','fps','stalls'];
  const weaponTotals = ['shots','hits','kills','headshots','damage','buys'];
  function counts(source, names) {
    const result = {};
    for (const name of names) {
      const value = source[name];
      if (!Number.isSafeInteger(value) || value < 0) throw Error('Invalid counter');
      result[name] = value;
    }
    return result;
  }
  function compact(report) {
    const {id:map, mode, scrimmage, variant:mission} = window.__CHOKEPOINT_MAP;
    const variant = scrimmage ? 'scrimmage' : mission;
    const {team, policy, takeover} = report;
    if (report.map !== map || report.variant !== variant || report.mode !== mode ||
        !['defusal','hostage','vip','practice'].includes(mode) ||
        !(mode === 'practice' ? team === 'practice' : ['OPS','MRC'].includes(team)) ||
        !['scripted','ml','mixed','none'].includes(policy) ||
        !['off','manual','auto'].includes(takeover) ||
        !Array.isArray(report.weapons) || report.weapons.length > 40) return null;
    const weapons = [];
    for (const weapon of report.weapons) {
      const {id} = weapon;
      if (typeof id !== 'string' ||
          !(Object.hasOwn(window.CPItemAtlas.labels,id) || id === 'flare' || id === 'c4')) return null;
      weapons.push({id,...counts(weapon,weaponTotals)});
    }
    return {map,variant,mode,team,policy,takeover,...counts(report,totals),weapons};
  }

  // One serial sender per page. A missing acknowledgement consumes its
  // sequence number. Never retry in the background or block map navigation.
  function post(path, data, signal) {
    return fetch(origin + '/api/analytics' + path, {
      method:'POST', mode:'same-origin', credentials:'same-origin', referrerPolicy:'strict-origin',
      redirect:'error', cache:'no-store', keepalive:true, signal,
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
    });
  }

  // Anonymous visits are separate from signed-in round reporting. A page
  // capability stays in memory, and browser keys expire even with daily use.
  function launcher() {
    if (!['/','/index.html'].includes(location.pathname) ||
        !['','#home','#modes','#all','#defusal','#hostage','#vip','#solo','#extras'].includes(location.hash))
      return false;
    for (const name of new URLSearchParams(location.search).keys())
      if (!['lang','map','variant'].includes(name)) return false;
    return true;
  }
  function browserKey() {
    const now = Date.now();
    const stored = JSON.parse(localStorage.getItem(visitorKey) || 'null');
    if (typeof stored?.id === 'string' && /^[a-f0-9]{64}$/.test(stored.id) &&
        Number.isSafeInteger(stored.expires) && stored.expires > now && stored.expires <= now+maxAge) return stored;
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const value = {id:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),expires:now+maxAge};
    localStorage.setItem(visitorKey,JSON.stringify(value));
    return value;
  }
  async function activity(path,data,request) {
    activityRequests.add(request);
    const timeout = setTimeout(()=>request.abort(),10000);
    try { return await post(path,data,request.signal); }
    finally {
      clearTimeout(timeout);
      activityRequests.delete(request);
    }
  }
  async function visit() {
    if (opening || !sharing || !readConsent() || Date.now()<visitRetry) return;
    const game = enabled();
    if (!game && !launcher()) return;
    const request = opening = new AbortController();
    try {
      const {id:visitor,expires} = browserKey();
      const response = await activity('/visit',{visitor,game},request);
      if (!game || opening!==request) return;
      if (!response.ok) throw Error('Visit unavailable');
      const data = await response.json();
      if (opening!==request || !enabled() || !readConsent()) return;
      if (typeof data?.token!=='string' || !/^[a-f0-9]{64}$/.test(data.token)) throw Error('Invalid visit');
      presence = {token:data.token,expires,seq:0,reports:data.reports};
      if (pendingPulse) {
        const latest = pendingPulse;
        pendingPulse = null;
        void sendPulse(latest);
      }
    } catch {
      if (opening===request) visitRetry = Date.now()+60000;
    } finally {
      if (opening===request) opening = null;
    }
  }
  function pulse(active,stage) {
    if (!enabled() || !readConsent() || typeof active!=='boolean') return;
    const data = {active};
    if (active && stage === 'menu') {
      awaitingOutcome = true;
      data.menu = true;
    } else {
      // Repeat the entry on the first decision until acknowledged. A very
      // fast start, stop or exit can overtake the original menu heartbeat.
      if (awaitingOutcome) data.entered = true;
      if (!active && stage === 'left') data.left = true;
      else if ((active || awaitingOutcome) && spectating()) data.spectator = true;
    }
    if (active || data.entered) data.map = window.__CHOKEPOINT_MAP.id;
    if (!presence || Date.now()>=presence.expires) {
      presence = null;
      pendingPulse = active || data.entered ? data : null;
      if (pendingPulse) void visit();
      return;
    }
    return sendPulse(data);
  }
  async function sendPulse(data) {
    const page = presence;
    try {
      const response = await activity('/pulse',{token:page.token,seq:++page.seq,...data},new AbortController());
      if (response.status===204 && page===presence && data.entered) awaitingOutcome = false;
      // Reopen on the next scheduled heartbeat, never in a retry loop.
      if (response.status===401 && page===presence) presence = null;
    } catch { /* Heartbeats are best effort and expire on the server. */ }
  }
  function ready() {
    if (sharing && !readConsent()) updateConsent(false);
    return enabled() && window.__G.game?.state !== 'title' && !spectating() &&
      presence?.reports !== false && Date.now() >= retryAt;
  }
  async function send() {
    if (current) return;
    const request = current = new AbortController();
    const timeout = setTimeout(() => request.abort(), 15000);
    try {
      if (!token) {
        const response = await post('/session', {}, request.signal);
        if (!response.ok) throw Error('Session unavailable');
        const data = await response.json();
        if (current !== request || !ready()) return;
        if (typeof data?.token !== 'string' || !/^[a-zA-Z0-9_-]{1,512}$/.test(data.token))
          throw Error('Invalid session');
        token = data.token;
        seq = 0;
      }
      while (pending.length && current === request && ready()) {
        const response = await post('', {token,seq:++seq,report:pending.shift()}, request.signal);
        if (current !== request) return;
        if (response.status === 401) token = null;
        if (response.status !== 204) throw Error('Report unavailable');
      }
    } catch {
      if (current === request) retryAt = Date.now() + 60000;
    } finally {
      clearTimeout(timeout);
      if (current === request) {
        current = null;
        pending.length = 0;
      }
    }
  }
  function prepare() {
    if (!token && !current && ready()) void send();
  }
  function submit(report) {
    if (!ready() || pending.length >= 3) return false;
    try {
      const copy = compact(report);
      if (!copy) return false;
      pending.push(copy);
      void send();
      return true;
    } catch { return false; }
  }
  window.CPSoloAnalytics = Object.freeze({
    available, get consent() { return sharing; }, get enabled() { return enabled(); },
    setConsent, prepare, submit, visit, pulse
  });
})();
