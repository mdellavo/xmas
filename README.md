# Winter lights

A full-screen WebGL slideshow of cozy Christmas scenes, built with three.js. Twelve scenes drift past with a slowly wandering camera, glowing and twinkling lights, falling snow, synthesized carols and ambient sound, plus a few hidden easter eggs.

Live at https://xmas.quuux.org

## Controls

- Click anywhere to start the music and ambient sound
- Double-click or `F` for full screen
- `←` `→` to change scene, `Space` to pause
- `M` toggles music, `N` toggles ambient sound

## Running locally

It's a static site with no build step. Serve the folder over HTTP (the 3D models are loaded with `fetch`):

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Add `#s3` to the URL to start on a given scene.

## Assets

3D models and HDRIs are from [Poly Haven](https://polyhaven.com) (CC0). The models are repacked as self-contained glTF JSON files (`assets/models/*/*.json`, buffers embedded) and the HDRIs as base64 text (`assets/hdri/*.hdr.txt`).

## Deployment

Hosted on GitHub Pages from the `main` branch. The `CNAME` file sets the custom domain; the DNS record lives in the `deploy` repo's Terraform.
