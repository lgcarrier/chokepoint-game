# V2 maps with meshes and a custom loading screen

The `landscape/1` kit describes a 5v5 bomb defusal map. A single `.cpmap` file contains the scene, collision data, and loading artwork. The game supplies the characters, their animations, the rules, and the effects.

## Prepare the file

The entire UTF-8 JSON file must fit within **48 MiB**, including images and base64 encoding. Set `format` to `cpmap/2`, `kit` to `landscape/1`, and `variants` to `[{"id":"defusal"}]`. Fill in `id`, `version`, `author`, `names`, and `description` using the [shared conventions](mods.md). Choose a unique ID such as `mod-high-banks`.

The reader accepts only defined fields. It excludes scripts, rendering programs, URLs, and external file paths. If you are writing an exporter, see the [kit validator](../maps/community/v2/landscape.js) for the structure and numeric limits.

## Customize the loading screen

In `presentation`, encode each image in standard base64 without a `data:` prefix or line breaks. Use the exact dimensions shown below. Size limits apply to image files before encoding.

| Field | Use | Format | Dimensions | Maximum size |
|---|---|---|---|---|
| `cover` | Menu thumbnail | Baseline JPEG, three components, 8-bit | 960 × 540 or 1,280 × 720 | 384 KiB |
| `poster` | Background | Static VP8 WebP | 1,672 × 941 | 512 KiB |
| `deck` | Foreground strip where characters walk | Static VP8 WebP | 1,672 × 310 | 256 KiB |

Remove EXIF and XMP metadata. The [image reader](../maps/community/v2/presentation.js) verifies headers and dimensions. Complete the seven remaining required fields in `presentation`.

- For `ops`, choose `gi_7`, `navtac`, `sonder_9`, or `c_squadron`. For `mrc`, choose `free_rifles`, `red_cell`, `cold_front`, or `jackal_crew`. Set `first` to the first team shown, either `OPS` or `MRC`.
- Set `weather` to the loading effect you want, either `rain`, `snow`, or `embers`. For `signal`, try `none` or `rapids`. Set `haze` to a six-digit hexadecimal color such as `#203541`.
- Give the landmark name in French and then English in `landmark`, for example `["Passerelle nord","North footbridge"]`. Each entry must be 1 to 72 characters long.

## Build the scene

| Field | Expected contents |
|---|---|
| `world` | Bounds in meters, with Y pointing up. Each axis spans 2 to 224 m. Repeat the horizontal limits in `bounds` in X min, X max, Z min, Z max order. Supply two pairs of corners in `shadow` for the shadow bounds. |
| `graphics` | Three root groups in order, for scenery, horizon, and details. Describe meshes, materials, textures, plants, and lights using local indices. Concatenate the binary blocks, compress them with gzip, and store the base64 result in `payload`. List uncompressed sizes in bytes in `lengths`. Use up to 4,096 blocks, with a maximum of 8 MiB per block and 112 MiB in total. |
| [`terrain`](../maps/community/v2/terrain.js) | Starting position, cameras, collision triangles, surface contacts for sound, water volumes, and crates linked to explosions. Provide five usable spawn points inside each team’s buy zone. Both sites, `A` and `B`, must be distinct and reachable from every spawn point. |
| [`weather`](../maps/community/v2/weather.js) and `finish` | In-game lighting, sky, fog, rain, wetness, and rendering settings. Configure loading screen effects separately in `presentation`. |
| `audio` | 1 to 16 positional sound sources of type `rain` or `thunder`, each with a range and gain. |
| `visitorSalt` | 1 to 64 bytes that combine with the match seed to determine the animated visitor’s route. |

## Validate and install

From the game’s root directory, run `npm run check:map -- /path/to/high-banks.cpmap`. This command also checks decompression and geometry indices. Then run `npm start`, open [Additional maps](http://127.0.0.1:8768/#mods), drop in the file, and click **Install**, then **Play**.

Check the thumbnail and animation in both languages. Try both teams, the routes to the sites, and bomb defusal. Keep a copy of the exact file for replays. Any change to the JSON changes its hash.
