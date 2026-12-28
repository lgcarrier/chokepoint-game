// Run node tools/operator-lineup.mjs after changing the roster or idle artwork.
// Keep the selector independent of the large in-match animation sheets.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { operatorLineup } from '../engine/sprites/operator-picker.js';

const root = new URL('../assets/vintage/', import.meta.url);
const roster = JSON.parse(await readFile(new URL('roster.json', root), 'utf8'));
const {rows, columns} = operatorLineup(roster);
const width = 144, height = 216;
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage();
  // Render through the game loader before a dist build exists. All requests
  // are served in process, including the tile maps and VIP's legacy sheets.
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
    if (!/^\/(?:engine\/sprites|vendor\/three|assets\/vintage)\/[\w./-]+\.(?:js|json|webp|png)$/.test(path))
      return route.abort();
    return route.fulfill({path:fileURLToPath(new URL('..'+path,import.meta.url))});
  });
  await page.goto('http://lineup.invalid/');
  const png = await page.evaluate(async ({rows,columns,width,height}) => {
    const { VintageAssets: art } = await import('/engine/sprites/atlas.js');
    const T = await import('/vendor/three/three.module.min.js');
    const canvas = document.createElement('canvas');
    canvas.width = columns * width;
    canvas.height = rows.length * height;
    const surface = art.createActorSurface(T);
    for (const [row, [team, pose]] of rows.entries()) {
      for (const [column, id] of team.entries()) {
        const key = pose ? id+'-'+pose : id;
        const sheet = await art.loadHeldActor(T,key);
        const [rect,,,,,layers] = art.actorCell(sheet,sheet.frames.actions.idle.row,0);
        surface.draw(sheet,rect,layers);
        const [, , w, h] = rect;
        const ctx = surface.canvas.getContext('2d');
        // Anchor on the boots. The rifle changes the crop width, and the
        // feet in the two idle poses can differ by several pixels in-game.
        const boots = ctx.getImageData(0, h - 24, w, 24).data;
        let left = w, right = -1;
        for (let i = 0; i < boots.length / 4; i++) {
          if (boots[4 * i + 3] < 128) continue;
          left = Math.min(left, i % w);
          right = Math.max(right, i % w);
        }
        const x = Math.round((width - left - right - 1) / 2);
        const y = height - h - 4;
        if (right < 0 || x < 1 || y < 1 || x + w >= width) throw Error(`Invalid frame: ${key}`);
        canvas.getContext('2d').drawImage(surface.canvas,0,0,w,h,column * width + x,row * height + y,w,h);
      }
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, {rows,columns,width,height});
  await writeFile(new URL('ui/operator-lineup.png', root), png, 'base64');
} finally {
  await browser.close();
}
