// Bundled only into the solo Sites Worker. The public game has no DB access.
export function createSoloAnalytics(registry, itemIds, pages) {
  const catalog = new Map(registry.map(map => [map.id,new Map(map.variants.map(v =>
    [v.id,{mode:v.objective || v.id,side:v.side}]))]));
  catalog.get('proving-grounds')?.set('scrimmage',{mode:'defusal'});
  const items = new Set(itemIds);
  const dimensions = ['map','variant','mode','team','ops','mrc','policy','takeover'];
  const limits = {
    first:1,completed:1,won:1,seconds:3600,deaths:5,takeovers:5,plants:720,defuses:720,
    rescues:6,vipEscapes:1,drills:1080,stalledMs:36000000,routeFailures:100000,fps:1000,stalls:36000
  };
  const weaponLimits = {shots:100000,hits:100000,kills:10000,headshots:10000,damage:10000000,buys:1000};
  const metrics = ['reports',...Object.keys(limits),'fpsSamples'];
  const stats = Object.keys(weaponLimits);
  const shape = (v,keys) => v && typeof v === 'object' && !Array.isArray(v) &&
    Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v,k));
  const int = (n,min,max) => Number.isSafeInteger(n) && n >= min && n <= max;
  const counters = (v,max) => Object.keys(max).every(k => int(v[k],0,max[k]));

  function valid(r) {
    if (!shape(r,[...dimensions,...Object.keys(limits),'weapons']) || !counters(r,limits)) return false;
    const v = catalog.get(r.map)?.get(r.variant);
    // Authored single-round missions have a fixed side. Standard games may swap.
    if (!v || v.mode !== r.mode || (v.side && v.side !== r.team) ||
        !r.seconds || r.won > r.completed || !['off','manual','auto'].includes(r.takeover)) return false;
    if (r.mode === 'practice') {
      if (r.team !== 'practice' || r.ops !== 0 || r.mrc !== 0 || r.policy !== 'none' ||
          r.won || r.takeovers || r.rescues || r.vipEscapes || r.routeFailures || r.stalledMs) return false;
    } else {
      if (!['OPS','MRC'].includes(r.team) || !int(r.ops,1,5) || !int(r.mrc,1,5) ||
          !['scripted','ml','mixed'].includes(r.policy) || r.drills ||
          r.plants + r.defuses > 1 || (r.mode !== 'defusal' && (r.plants || r.defuses)) ||
          (r.mode !== 'vip' && r.vipEscapes) || (r.mode !== 'hostage' && r.rescues)) return false;
    }
    if (!Array.isArray(r.weapons) || r.weapons.length > Math.min(40,items.size)) return false;
    const seen = new Set();
    for (const w of r.weapons) {
      if (!shape(w,['id',...stats]) || !items.has(w.id) || seen.has(w.id) ||
          !counters(w,weaponLimits) || w.hits > w.shots || w.headshots > w.kills) return false;
      seen.add(w.id);
    }
    return true;
  }

  const headers = {
    'Cache-Control':'private, no-store', 'Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY',
    'Cross-Origin-Resource-Policy':'same-origin',
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; font-src 'self'; img-src 'self'"
  };
  const status = code => new Response(null,{status:code,headers});
  const json = v => Response.json(v,{headers});
  const hex = bytes => Array.from(bytes,b => b.toString(16).padStart(2,'0')).join('');
  async function digest(value) {
    return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
  }
  const day = (now,days=1) => new Date(now - (days-1)*86400000).toISOString().slice(0,10);
  const lifetime = 7200000;
  const idle = 30*60000, liveWindow = 60000;
  const opaque = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

  // Dispatch supplies both identity headers. Only the configured Site owner
  // may enroll, and only on an explicit dashboard navigation. Pin the stable
  // Site subject so reassigning an email never silently transfers access.
  async function owner(db,env,id,email,enroll) {
    if (!id || !email || !env.ANALYTICS_OWNER_EMAIL ||
        email.trim().toLowerCase() !== env.ANALYTICS_OWNER_EMAIL.trim().toLowerCase()) return false;
    const subject = await digest('owner/'+id);
    if (enroll) await db.prepare('INSERT OR IGNORE INTO solo_owner (slot,subject) VALUES (1,?)')
      .bind(subject).run();
    const row = await db.prepare('SELECT subject FROM solo_owner WHERE slot = 1').first();
    return row?.subject === subject;
  }

  function cleanupAudience(db,now) {
    // Roll up each page exactly once, in the same transaction that removes
    // its short-lived token. Unresolved expired entries count as timed out.
    return [
      db.prepare(`INSERT INTO solo_map_entries (day,map,entered,played,spectated,"left")
        SELECT entryDay,entryMap,COUNT(*),COUNT(*) FILTER (WHERE outcome='played'),
          COUNT(*) FILTER (WHERE outcome='spectated'),COUNT(*) FILTER (WHERE outcome='left')
        FROM solo_presence WHERE recent<=? AND entryDay>=? GROUP BY entryDay,entryMap
        ON CONFLICT(day,map) DO UPDATE SET entered=entered+excluded.entered,
          played=played+excluded.played,spectated=spectated+excluded.spectated,"left"="left"+excluded."left"`)
        .bind(now-lifetime,day(now,30)),
      db.prepare('DELETE FROM solo_presence WHERE recent <= ?').bind(now-lifetime),
      db.prepare('DELETE FROM solo_map_entries WHERE day < ?').bind(day(now,30)),
      db.prepare('DELETE FROM solo_visitors WHERE day < ?').bind(day(now,30))
    ];
  }

  function cleanup(db,now) {
    return [
      db.prepare('DELETE FROM solo_sessions WHERE created <= ?').bind(now-lifetime),
      db.prepare('DELETE FROM solo_daily WHERE day < ?').bind(day(now,30))
    ];
  }

  async function issue(db,id,now) {
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const key = await digest(token+'/'+id);
    const results = await db.batch([...cleanup(db,now),
      db.prepare(`INSERT INTO solo_sessions (digest,created)
        SELECT ?,? WHERE (SELECT COUNT(*) FROM solo_sessions WHERE created > ?) < 120
        RETURNING seq`).bind(key,now,now-60000)]);
    return results[2].results.length ? json({token}) : status(429);
  }

  // The public launcher and solo game share a random, time-limited browser
  // key. Only its digest is kept, separately from authenticated round data.
  // Find the last activity across UTC midnight in the same transaction as
  // the write. Multiple tabs and changing maps do not start extra visits.
  function touch(db,now,key,receipt,playing) {
    return db.prepare(`INSERT INTO solo_visitors (visitor,day,recent,visits,returned,played)
      SELECT p.visitor,?,?,
        CASE WHEN v.recent IS NULL OR v.recent<=? THEN 1 ELSE 0 END,
        CASE WHEN v.recent<=? THEN 1 ELSE 0 END,?
      FROM solo_presence p LEFT JOIN solo_visitors v ON v.visitor=p.visitor AND v.day=(
        SELECT MAX(day) FROM solo_visitors WHERE visitor=p.visitor AND day>=?)
      WHERE p.digest=? AND p.receipt=?
      ON CONFLICT(visitor,day) DO UPDATE SET
        recent=MAX(recent,excluded.recent), visits=visits+excluded.visits,
        returned=MAX(returned,excluded.returned), played=MAX(played,excluded.played)`)
      .bind(day(now),now,now-idle,now-idle,Number(playing),day(now,30),key,receipt);
  }

  async function visit(db,now,body,reports) {
    if (!shape(body,['visitor','game']) || !opaque(body.visitor) || typeof body.game !== 'boolean')
      return status(400);
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const key = await digest('presence/'+token), visitor = await digest('visitor/'+body.visitor);
    const receipt = crypto.randomUUID();
    const results = await db.batch([...cleanupAudience(db,now),
      db.prepare(`INSERT INTO solo_presence (digest,visitor,created,recent,receipt)
        SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM solo_presence WHERE created>?) < 240
        RETURNING seq`).bind(key,visitor,now,now,receipt,now-60000),
      touch(db,now,key,receipt,false)]);
    if (!results.at(-2).results.length) return status(429);
    return body.game ? json({token,reports}) : status(204);
  }

  // Only a live game capability can change its own presence. An out-of-order
  // pulse cannot resurrect a paused game. Round admission is independent.
  async function pulse(db,now,body) {
    // Already-open clients send no map. Keep them in the totals until
    // they reload, and never infer a map from past round reports.
    const fields = ['token','seq','active'];
    // A quick deployment or exit can arrive before its menu pulse. In
    // that case the newer message carries the map and first outcome too.
    if (body?.entered === true) fields.push('entered');
    if (body?.entered === true || (body?.active === true && Object.hasOwn(body,'map'))) {
      if (!catalog.has(body.map)) return status(400);
      fields.push('map');
      if (body.spectator === true) fields.push('spectator');
      else if (body.menu === true && !body.entered) fields.push('menu');
    }
    if (body?.active === false && body.left === true && !body.spectator) fields.push('left');
    if (!shape(body,fields) || !opaque(body.token) ||
        !int(body.seq,1,1000000) || typeof body.active !== 'boolean') return status(400);
    // solo_presence.active is a short-lived role: 0 stopped, 1 playing
    // (including older clients), 2 spectating, 3 in the initial menu.
    const active = !body.active ? 0 : body.menu ? 3 : body.spectator ? 2 : 1;
    const entry = body.menu || body.entered;
    const outcome = body.left ? 'left' : body.spectator ? 'spectated' :
      active === 1 || body.entered ? 'played' : null;
    const key = await digest('presence/'+body.token), receipt = crypto.randomUUID();
    // The initial map and first decision stay fixed across later rounds,
    // pauses and role changes. Older clients without a menu stay live-only.
    const batch = [db.prepare(`UPDATE solo_presence SET seq=?,recent=?,active=?,map=?,receipt=?,
      entryDay=COALESCE(entryDay,?),entryMap=COALESCE(entryMap,?),
      outcome=CASE WHEN entryMap IS NOT NULL OR ? THEN COALESCE(outcome,?) END
      WHERE digest=? AND recent>? AND seq<? AND (entryMap IS NULL OR ? IS NULL OR entryMap=?)
        AND (active<>? OR recent<=? OR seq<?-1 OR (outcome IS NULL AND (? OR (? AND entryMap IS NOT NULL))))
      RETURNING seq`)
      .bind(body.seq,now,active,body.active ? body.map ?? null : null,receipt,
        entry ? day(now) : null,entry ? body.map : null,entry ? 1 : 0,outcome,
        key,now-lifetime,body.seq,body.map ?? null,body.map ?? null,active,now-5000,body.seq,
        body.entered ? 1 : 0,body.left ? 1 : 0)];
    if (body.active || body.entered) batch.push(touch(db,now,key,receipt,outcome === 'played'));
    const [result] = await db.batch(batch);
    if (result.results.length) return status(204);
    const previous = await db.prepare('SELECT seq FROM solo_presence WHERE digest=? AND recent>?')
      .bind(key,now-lifetime).first();
    return status(!previous ? 401 : previous.seq >= body.seq ? 409 : 429);
  }

  const audienceSQL = `SELECT COUNT(DISTINCT visitor) AS uniqueVisitors,
    COUNT(DISTINCT CASE WHEN returned=1 THEN visitor END) AS returningVisitors,
    COALESCE(SUM(visits),0) AS visits,
    COUNT(DISTINCT CASE WHEN played=1 THEN visitor END) AS uniquePlayers
    FROM solo_visitors WHERE day>=?`;
  // These reads share a D1 transaction and cutoff. Each active page is
  // a game. Count each browser once per role on each map and site-wide.
  function liveQueries(db,now,days) {
    const counts = `COUNT(*) AS liveGames,
      COUNT(DISTINCT CASE WHEN active=1 THEN visitor END) AS livePlayers,
      COUNT(DISTINCT CASE WHEN active=2 THEN visitor END) AS liveSpectators,
      COUNT(DISTINCT CASE WHEN active=3 THEN visitor END) AS liveInMenu
      FROM solo_presence WHERE recent>? AND active IN (1,2,3)`;
    return [
      db.prepare('SELECT '+counts).bind(now-liveWindow),
      db.prepare(`SELECT map,${counts} GROUP BY map
        ORDER BY map IS NULL,livePlayers DESC,liveGames DESC,map`).bind(now-liveWindow),
      ...(days ? [db.prepare(entriesSQL).bind(day(now,days),now-idle,day(now,days))] : [])
    ];
  }

  // The calendar follows the day the menu opened. A lost signal is an
  // estimate until the page expires. A later heartbeat can resolve it.
  const entriesSQL = `WITH entries AS (
    SELECT map,entered,played,spectated,"left",0 AS pending FROM solo_map_entries WHERE day>=?
    UNION ALL
    SELECT entryMap,COUNT(*),COUNT(*) FILTER (WHERE outcome='played'),
      COUNT(*) FILTER (WHERE outcome='spectated'),COUNT(*) FILTER (WHERE outcome='left'),
      COUNT(*) FILTER (WHERE outcome IS NULL AND recent>?)
    FROM solo_presence WHERE entryDay>=? GROUP BY entryMap
  ) SELECT map,SUM(entered) AS entered,SUM(played) AS played,SUM(spectated) AS spectated,
    SUM("left") AS "left",SUM(pending) AS pending,SUM(entered-played-spectated-"left"-pending) AS timedOut
    FROM entries GROUP BY map ORDER BY entered DESC,map`;

  // Column names and JSON paths are constants. The admission update and both
  // UPSERTs share a single atomic D1 batch. Only the request that advanced
  // the sequence can match its freshly generated receipt in this transaction.
  const increments = names => names.map(n => n+'='+n+'+excluded.'+n).join(',');
  const admitted = 'EXISTS (SELECT 1 FROM solo_sessions WHERE digest = ? AND receipt = ?)';
  const dailySQL = `INSERT INTO solo_daily (day,bucket,${metrics.join(',')})
    SELECT ?,?,${metrics.map(() => '?').join(',')} WHERE ${admitted}
    ON CONFLICT(bucket) DO UPDATE SET ${increments(metrics)}`;
  const gearSQL = `INSERT INTO solo_items (dailyId,item,${stats.join(',')})
    SELECT d.id,json_extract(w.value,'$.id'),${stats.map(n => "json_extract(w.value,'$."+n+"')").join(',')}
    FROM solo_daily d, json_each(?) w WHERE d.bucket = ? AND ${admitted}
    ON CONFLICT(dailyId,item) DO UPDATE SET ${increments(stats)}`;

  async function record(db,id,now,body) {
    if (!shape(body,['seq','token','report']) || !int(body.seq,1,512) ||
        !opaque(body.token) || !valid(body.report)) return status(400);
    const {seq,token,report:r} = body;
    const key = await digest(token+'/'+id), receipt = crypto.randomUUID();
    const date = day(now), bucket = JSON.stringify([date,...dimensions.map(k => r[k])]);
    const row = {...r,reports:1,fpsSamples:Number(r.fps > 0)};
    const batch = [
      db.prepare(`UPDATE solo_sessions SET seq=?,recent=?,receipt=?
        WHERE digest=? AND created>? AND seq<? AND recent<=? RETURNING seq`)
        .bind(seq,now,receipt,key,now-lifetime,seq,now-1000),
      db.prepare(dailySQL).bind(date,bucket,...metrics.map(n => row[n]),key,receipt)
    ];
    if (r.weapons.length) batch.push(db.prepare(gearSQL).bind(JSON.stringify(r.weapons),bucket,key,receipt));
    const [result] = await db.batch(batch);
    if (result.results.length) return status(204);
    const previous = await db.prepare('SELECT seq FROM solo_sessions WHERE digest=? AND created>?')
      .bind(key,now-lifetime).first();
    return status(!previous ? 401 : previous.seq >= seq ? 409 : 429);
  }

  const summarySQL = `SELECT d.id,d.day,d.bucket,${metrics.join(',')},
    (SELECT json_group_array(json_object('id',item,${stats.map(n => "'"+n+"',"+n).join(',')}))
      FROM solo_items WHERE dailyId=d.id) AS weapons
    FROM solo_daily d WHERE day>=? AND id>? ORDER BY id LIMIT 201`;
  async function summary(db,now,params) {
    const days = Number(params.get('days') ?? 7);
    const after = Number(params.get('after') ?? 0);
    if (![1,7,30].includes(days) || !int(after,0,Number.MAX_SAFE_INTEGER) ||
        [...params.keys()].some(k => !['days','after'].includes(k) || params.getAll(k).length !== 1))
      return status(400);
    const [page,visitors,live,byMap,entries] = await db.batch([db.prepare(summarySQL).bind(day(now,days),after),
      ...(after === 0 ? [db.prepare(audienceSQL).bind(day(now,days)),
        ...liveQueries(db,now,days),...cleanup(db,now),...cleanupAudience(db,now)] : [])]);
    const next = page.results.length > 200 ? page.results[199].id : null;
    const rows = page.results.slice(0,200).map(({id,bucket,weapons,...totals}) => {
      const values = JSON.parse(bucket);
      dimensions.forEach((key,i) => { totals[key] = values[i+1]; });
      return {...totals,weapons:JSON.parse(weapons)};
    });
    const audience = visitors && {...visitors.results[0],...live.results[0],liveMaps:byMap.results};
    return json({days,asOf:new Date(now).toISOString(),rows,next,audience,mapEntries:entries?.results});
  }

  async function readJSON(req,max) {
    if (Number(req.headers.get('content-length')) > max) return status(413);
    if (!req.body) return status(400);
    const reader = req.body.getReader(), decoder = new TextDecoder('utf-8',{fatal:true});
    let size = 0, text = '';
    try {
      while (true) {
        const {value,done} = await reader.read();
        if (done) break;
        size += value.length;
        if (size > max) { void reader.cancel().catch(() => {}); return status(413); }
        text += decoder.decode(value,{stream:true});
      }
      return JSON.parse(text + decoder.decode());
    } catch { return status(400); }
  }

  return async function route(req,env,url = new URL(req.url)) {
    const path = url.pathname, session = path === '/api/analytics/session';
    const visiting = path === '/api/analytics/visit', pulsing = path === '/api/analytics/pulse';
    const ingest = session || path === '/api/analytics' || visiting || pulsing;
    const home = path === '/admin' || path === '/admin/';
    const api = path === '/api/admin/analytics', live = path === '/api/admin/analytics/live';
    const file = home ? 'index.html' : path === '/admin/admin.css' ? 'admin.css' :
      path === '/admin/admin.js' ? 'admin.js' : null;
    if (!ingest && !api && !live && !file) return null;
    const id = req.headers.get('oai-authenticated-user-id');
    const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site');
    if ((!id && !visiting && !pulsing) || (origin && origin !== url.origin)) return status(403);
    const db = env.DB, now = Date.now();
    if (!db) return status(503);
    try {
      if (ingest) {
        if (env.ANALYTICS_DISABLED === '1') return status(503);
        if (req.method !== 'POST') return status(405);
        if (origin !== url.origin || (site && site !== 'same-origin')) return status(403);
        if (url.search) return status(400);
        if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers.get('content-type') || ''))
          return status(415);
        const body = await readJSON(req,session ? 64 : visiting ? 160 : pulsing ? 176 : 8192);
        if (body instanceof Response) return body;
        if (visiting) return await visit(db,now,body,!!id);
        if (pulsing) return await pulse(db,now,body);
        if (session && !shape(body,[])) return status(400);
        return session ? await issue(db,id,now) : await record(db,id,now,body);
      }
      if (req.method !== 'GET') return status(405);
      if (!home && site && site !== 'same-origin' && site !== 'none') return status(403);
      if (!await owner(db,env,id,req.headers.get('oai-authenticated-user-email'),home)) return status(403);
      if (api) return await summary(db,now,url.searchParams);
      if (live) {
        const days = url.searchParams.get('days');
        if (url.search && ([...url.searchParams].length !== 1 || !['1','7','30'].includes(days))) return status(400);
        const [totals,byMap,entries] = await db.batch(liveQueries(db,now,Number(days)));
        return json({asOf:new Date(now).toISOString(),...totals.results[0],liveMaps:byMap.results,
          mapEntries:entries?.results});
      }
      const type = {'index.html':'text/html','admin.css':'text/css','admin.js':'text/javascript'}[file];
      return new Response(pages[file],{headers:{...headers,'Content-Type':type+'; charset=utf-8'}});
    } catch {
      // A missing migration or temporary D1 failure cannot affect play.
      return status(503);
    }
  };
}
