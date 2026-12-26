// Run against a packed release with node tests/audio-packs-browser.cjs [stage].
// All Chrome requests are intercepted. The game and its analytics never start.
const assert = require('node:assert/strict');
const { readFile, readdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright');

async function check() {
  const stage = process.argv[2] || join(__dirname,'../dist');
  const directory = join(stage,'assets/audio/packs');
  const packs = (await readdir(directory)).filter(path => path.endsWith('.json'));
  assert.equal(packs.length,5);
  const clips = [];
  for (const name of packs) {
    const bytes = await readFile(join(directory,name));
    assert(bytes.length <= 1024 * 1024);
    clips.push(...Object.keys(JSON.parse(bytes)));
  }
  assert.equal(clips.length,273);
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage();
    const requests = [];
    await page.route('**/*',route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://offline.invalid') return route.abort();
      if (url.pathname === '/') return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
      if (url.pathname !== '/engine/audio/packs.js' && !url.pathname.startsWith('/assets/')) return route.abort();
      if (url.pathname.startsWith('/assets/') && !url.search) requests.push(url.pathname);
      return route.fulfill({path:join(stage,url.pathname)});
    });
    await page.goto('https://offline.invalid/');
    for (const rate of [44100,48000]) {
      requests.length = 0;
      const peakDifference = await page.evaluate(async ({clips,rate}) => {
        const {loadSound} = await import('/engine/audio/packs.js');
        const ctx = new OfflineAudioContext(1,1,rate);
        const todo = clips.values();
        let largest = 0;
        async function worker() {
          for (const clip of todo) {
            const url = new URL('/assets/'+clip, document.baseURI);
            const [packed,original] = await Promise.all([
              loadSound(ctx,url),
              fetch(url+'?reference').then(r => r.arrayBuffer()).then(bytes => ctx.decodeAudioData(bytes))
            ]);
            if (packed.length !== original.length || packed.numberOfChannels !== original.numberOfChannels)
              throw Error('Timing or channel mismatch for '+clip);
            const a = packed.getChannelData(0), b = original.getChannelData(0);
            let powerA = 0, powerB = 0;
            for (let i = 0; i < a.length; i++) {
              powerA += a[i]*a[i];
              powerB += b[i]*b[i];
            }
            const delta = Math.abs(10*Math.log10(powerA/powerB));
            if (!(delta < 1)) throw Error('Audio level changed by '+delta+' dB for '+clip);
            largest = Math.max(largest,delta);
          }
        }
        await Promise.all(Array.from({length:6},worker));
        return largest;
      }, {clips,rate});
      assert.deepEqual(requests.sort(),packs.map(name => '/assets/audio/packs/'+name).sort());
      console.log(rate+' Hz, '+clips.length+' matching clips, '+requests.length+' requests, max level difference '+peakDifference.toFixed(2)+' dB');
    }
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
