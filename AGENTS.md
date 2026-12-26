# AGENTS.md

Winter lights: a static, full-screen WebGL slideshow of Christmas scenes built with three.js and Vite (plain JavaScript ES modules, no framework, no TypeScript). Deployed to GitHub Pages at https://xmas.quuux.org. See `README.md` for controls, layout and the scene builder contract.

## Layout

- `index.html` page shell; entry point is `src/main.js` (scene `builders` list, frame loop, input).
- `src/scenes/` one module per scene; `src/fx/`, `src/props/`, `src/eggs/` shared effects, props and easter eggs.
- `public/` copied to `dist/` unchanged: Poly Haven models (glTF JSON with embedded buffers), base64 HDRIs, `CNAME`.
- `.github/workflows/deploy.yml` lint, build and publish `dist/` on push to `main`.
- `CHANGELOG.md` notable changes by date, maintained by hand.

## Commands

Node.js 20.19+ (`.nvmrc` pins 26, used by CI).

```sh
npm ci            # install from the lockfile
npm run dev       # dev server at http://localhost:5173
npm run lint      # ESLint (flat config in eslint.config.js)
npm run build     # production bundle in dist/
npm run preview   # serve dist/ at http://localhost:4173
```

There is no test suite. Verify a change with `npm run lint` and `npm run build` (both must pass; CI runs them), then check it visually in `npm run dev`. For a notable change, add a bullet to `CHANGELOG.md` under today's date (`## YYYY-MM-DD`, newest first; create the heading if needed). Useful URL parameters: `#s<n>` to open scene n, `?shuffle=0`, `?quality=high|ultra`, `?date=12-24`.

## Conventions

- ES modules, 2-space indent, single quotes, semicolons; compact code with short section-banner comments (`// ------ name`).
- Scene builders call `reseed(n)` first so procedural placement is deterministic, and return `{ S, camera, orbit, ups, ... }`; per-frame callbacks are `(t, dt, sc)`.
- To add a scene, add a module in `src/scenes/` and register it in `builders` in `src/main.js`. Scene numbers in `#s<n>` URLs follow that list's order, so append rather than reorder.
- Generate textures, geometry and audio in code. New binary assets must be packed like the existing ones (no `.bin` or `.hdr` files) so the site still works as a Claude artifact.
- Keep `vite.config.js`'s `base: './'` (relative URLs) and the separate `three` chunk.

## Do not

- Change `public/CNAME`, Pages settings or the deploy workflow without being asked; the DNS record lives in a separate Terraform repo.
- Commit secrets, `node_modules/` or `dist/`.
