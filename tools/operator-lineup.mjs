// Run node tools/operator-lineup.mjs after changing the roster or idle artwork.
// Keep the selector independent of the large in-match animation sheets.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { operatorLineup } from '../engine/sprites/operator-picker.js';

const root = new URL('../assets/vintage/', import.meta.url);
const roster = JSON.parse(await readFile(new URL('roster.json', root), 'utf8'));
const {rows, columns} = operatorLineup(roster);
const width = 144, height = 216;
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage();
  const atlas = await page.evaluateHandle(([w, h]) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }, [columns * width, rows.length * height]);

  for (const [row, [team, pose]] of rows.entries()) {
    for (const [column, id] of team.entries()) {
      const url = new URL(`roster/${id}${pose ? '-' + pose : ''}.json`, root);
      const { image, frames, grid } = JSON.parse(await readFile(url, 'utf8'));
      const [rect] = frames[grid.actions.idle.row * grid.columns];
      const src = 'data:image/webp;base64,' + await readFile(new URL(image, url), 'base64');
      await atlas.evaluate(async (canvas, { src, rect, row, column, width, height, image }) => {
        const sheet = new Image();
        sheet.src = src;
        await sheet.decode();
        const [, , w, h] = rect;
        const cell = new OffscreenCanvas(w, h);
        const ctx = cell.getContext('2d');
        ctx.drawImage(sheet, ...rect, 0, 0, w, h);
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
        if (right < 0 || x < 1 || y < 1 || x + w >= width) throw Error(`Invalid frame: ${image}`);
        canvas.getContext('2d').drawImage(cell, column * width + x, row * height + y);
      }, { src, rect, row, column, width, height, image });
    }
  }
  const png = await atlas.evaluate(canvas => canvas.toDataURL('image/png').split(',')[1]);
  await writeFile(new URL('ui/operator-lineup.png', root), png, 'base64');
} finally {
  await browser.close();
}
