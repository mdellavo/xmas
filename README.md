# Winter lights

A full-screen WebGL slideshow of cozy Christmas scenes, built with three.js. Thirty-two scenes drift past with a slowly wandering camera, glowing and twinkling lights, falling snow, synthesized carols and ambient sound, plus a few hidden easter eggs.

Live at https://xmas.quuux.org

## Controls

| Key | Action |
| --- | --- |
| Click | Start the music and ambient sound (browsers need a click before playing audio) |
| Double-click or `F` | Full screen |
| `←` `→` | Previous / next scene |
| `G` | Scene picker (or the Scenes button in the corner) |
| `Space` | Pause |
| `M` | Music on or off |
| `N` | Ambient sound on or off |
| `H` | Hide the hint line |

Scenes play in a shuffled order that is reshuffled after every full round. Add `#s3` (any scene number from 0 to 31) to the URL to start on a particular scene; the address follows the scene on screen, so it can be bookmarked. Add `?shuffle=0` to play them in order.

Add `?quality=high` for sharper rendering on a fast GPU: the screen's full resolution (never dropping below 1×), 8× MSAA, 4096 px moon shadows and smoother bokeh. `?quality=ultra` also renders at up to twice the screen's resolution and scales it down, for screenshots and recordings. Parameters combine, as in `?quality=high&shuffle=0#s3`. The presets are in `src/quality.js`.

The scene picker shows a thumbnail of each scene once it has played, kept in the browser's local storage.

Add `?date=12-24` or `?date=12-31T23:59:20` to the URL to pretend it's another day or time, to try the date-based surprises.

## Development

You need Node.js 20.19 or newer (`.nvmrc` pins the version CI uses).

```sh
npm install
npm run dev       # dev server with hot reload at http://localhost:5173
npm run lint      # ESLint
npm run build     # production bundle in dist/
npm run preview   # serve dist/ at http://localhost:4173
```

The build uses [Vite](https://vite.dev). It bundles and minifies the code, puts three.js in its own chunk so browsers can cache it separately, and uses relative URLs so `dist/` can be served from any path.

## Project layout

```
index.html              page shell: loader, title and hint overlays
src/
  main.js               entry point: boot, scene builders, frame loop, keyboard and pointer input
  core.js               shared constants and uniforms (scene length, time, party mode, ...)
  quality.js            rendering presets selected by ?quality=
  renderer.js           WebGLRenderer and adaptive pixel ratio
  assets.js             loads the Poly Haven models and HDRIs
  textures.js           procedural canvas textures (wood, stone, cobbles, frost, ...)
  shaders.js            GLSL snippets and world-position injection
  materials.js          shared materials (snow, ice, walls, bulbs, ...)
  palette.js            shared light and colour palettes
  lights.js             light strings, glows, flickering lights
  sky.js                sky dome (stars, moon, aurora) and environment maps
  terrain.js            snowy terrain, pine trees, mountains
  particles.js          snowfall, smoke, fire, candles
  camera.js             the floating camera: each parameter drifts on its own noise curve
  post.js               per-scene render targets, crossfade and final composite
  eggs.js               easter eggs (gnome, elf, carolers, constellation, ...)
  eggs/                 typed secrets, critters (cats, penguins, owls, Rudolph) and mischief (snowballs, hats, cuckoo clock, mistletoe)
  ui.js                 title and hint overlays
  picker.js             scene picker grid and its thumbnails
  style.css
  audio/music.js        Web Audio synthesized carols, choir and ambience
  fx/                   depth of field (hexagonal bokeh), fireworks, sky events, light shafts, sparks, breath,
                        footprints, wind gusts, reflective water
  props/                buildings, decorations, animals and people
  scenes/               one module per scene, plus the shared scene shell and an interior-room helper
  util/random.js        seeded RNG, value noise, easing
public/
  assets/               models and HDRIs, copied to dist/ unchanged
  CNAME                 custom domain for GitHub Pages
```

Some effects depend on the visit rather than the scene. Outdoors, snow slowly settles on upward-facing surfaces, and a gust of wind sweeps through now and then. Some visits begin at blue hour and darken into night, and some get a frosted lens. Fires shimmer the air above them. On Christmas morning (6–11 am on 25 December) the outdoor skies show a dawn glow.

Scenes are built lazily: the first one at boot, the rest in idle time in the background.

Every scene module exports a builder that returns `{ S, camera, orbit, ups, ... }`. `S` is the three.js scene. `ups` is a list of per-frame update callbacks, each called as `(t, dt, sc)`, where `sc.t` is the time since the current visit to the scene began and `sc.seed` changes on every visit. Builders call `reseed(n)` first, so procedural placement is the same on every load.

To add a scene, create a module in `src/scenes/`, then add its builder to the `builders` list in `src/main.js`.

## Easter eggs

Spoilers: shooting stars, Santa's sleigh crossing the moon, distant fireworks, a constellation, a garden gnome hiding in every scene, an elf peeking out of a window, a runaway gingerbread man, popping presents, carolers, a sleigh landing on the cabin roof, a cat wandering through most scenes, penguins sliding across the ice, owls that turn to watch the camera, Rudolph's nose, snowball fights, snowmen losing their hats, a cuckoo clock that keeps real time, a kiss under the mistletoe, toys that come alive after hours, and the odd sudden whiteout.

Some depend on the date: Santa always flies on Christmas Eve, and on New Year's Eve the slideshow jumps to the balcony for a countdown and a fireworks finale at midnight.

Things to type (see `src/eggs/secrets.js`): `jingle`, `snow`, `hohoho`, `silent`, and the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) for a snow-globe view.

## Assets

3D models and HDRIs are from [Poly Haven](https://polyhaven.com) (CC0).

- Models are repacked as self-contained glTF JSON files (`public/assets/models/*/*.json`, buffers embedded).
- HDRIs are stored as base64 text (`public/assets/hdri/*.hdr.txt`).

Both are packed this way so the site can also be published as a Claude artifact, which doesn't serve `.bin` or `.hdr` files.

Everything else, including textures, trees, buildings, people and music, is generated in code.

## Deployment

Each push to `main` runs `.github/workflows/deploy.yml`, which lints, builds, and publishes `dist/` to GitHub Pages. The repo's Pages source must be set to **GitHub Actions** (Settings → Pages). `public/CNAME` sets the custom domain, and the DNS record for `xmas.quuux.org` is managed in the `deploy` repo's Terraform.

`CHANGELOG.md` lists notable changes by date and is maintained by hand. Only `dist/` is published, so the repo's Markdown files are not part of the site.

## License

The code is licensed under the GNU General Public License v3.0 or later; see [LICENSE](LICENSE). Third-party art, models and audio keep their own licenses, as credited above.
