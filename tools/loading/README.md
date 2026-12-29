# Loading artwork

The launcher and the game call `atmosphere()` in `crossing.js` to select one
poster and one foreground before loading images. Keep weather independent of
the hour so precipitation can continue over a night or twilight view.
`crossing.css` supplies the shifting light, particles and foreground effects.
Maps with fixed environments keep their own weather and use the local hour for
ambient light. This affects only the loading screen.

## Rebuild the art

Run these tools from the game root with Playwright and Chrome installed.
The first three commands write directly to `assets/launcher/loading/`.

```sh
node tools/loading/urban.mjs
node tools/loading/infrastructure.mjs
node tools/loading/particles.mjs
```

Foregrounds are transparent 1672 × 310 WebPs. Keep the walking surface at
y = 220 and align the light sources with the matching CSS selectors.
Particle tiles wrap every 448 pixels along each axis.

For backgrounds, start the game with `npm start`. In another terminal, render
the desired map IDs and conditions. Omit both arguments to render every
camera in `posters.mjs`. Set `CHOKEPOINT_URL` if using a different server.

```sh
node tools/loading/posters.mjs ferry,line42 day,twilight,night,rain
```

Review the 1920 × 1080 images under `output/playwright/crossings-all/posters/`.
Copy the selected WebPs to `assets/launcher/loading/posters/`. Keep the
left side clear for the map title and check the centre crop on narrow screens.
For new images used in multiplayer, update the server's
`src/frimas-assets.mjs` allowlist and package tests.

Rebuild the served game with `npm run build` and run `npm run test:crossings`
against it. The browser tests cover the catalog, image decoding, lighting,
precipitation, reduced motion and agreement between launcher and game entry.
