# Changelog

Notable changes by date. Add an entry under the date when you make a notable change.

## 2026-12-26

- Refreshed the README and added an AGENTS.md guide for coding agents
- Added this changelog
- Ignored log and .env files in .gitignore
- Licensed the project under the GNU General Public License v3.0 or later
- Upgraded three.js from 0.170.0 to 0.188.0, moving to its `Timer`, `HDRLoader` and `PCFShadowMap` replacements for deprecated APIs
- Updated Vite and globals, and the GitHub Actions in the deploy workflow to their current major versions
- Added Dependabot for weekly npm and GitHub Actions updates

## 2026-12-21

- Added `?quality=high` and `?quality=ultra` rendering presets for sharper rendering on fast GPUs, with `ultra` supersampling up to 2× for screenshots and recordings
- Made the bokeh size scale with resolution so it looks the same at any preset

## 2026-12-17

- Fixed z-fighting flicker in the treehouse windows

## 2026-12-16

- Launched Winter lights: twelve three.js scenes with a wandering camera, synthesized carols and ambience, easter eggs, and CC0 Poly Haven models and HDRIs, served at xmas.quuux.org
- Converted the single-file script to a Vite project with ES modules and ESLint, deployed to GitHub Pages by a GitHub Actions workflow
- Added 20 scenes, from the snow globe, Santa's workshop and lighthouse to the harbour, observatory and sleigh ride, built lazily in the background after the first
- Added easter eggs, including typed words, a Konami snow-globe view, critters, snowball fights, a cuckoo clock and Christmas Eve and New Year's Eve surprises with a `?date=` override
- Added effects including reflective water, hexagonal bokeh with smoother 64-sample discs, settling snow, footprints, lens frost, heat haze, wind gusts, light shafts and blue hour and Christmas-morning skies
- Added a shuffled scene playlist (`?shuffle=0` for the fixed order), a URL hash that follows the scene, and a scene picker (G) with thumbnails kept in localStorage, and fixed flickering train windows
