import * as THREE from 'three';
import { lerp } from './core.js';
import { maxAniso } from './renderer.js';
import { R, fbm, rr } from './util/random.js';

// ---------------------------------------------------------------- canvas textures
export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function drawWood(g, w, h, { hue = 28, sat = 45, lit = 28, rows = 8 } = {}) {
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rr(0, w * 0.5);
    while (x < w) {
      const len = rr(w * 0.35, w * 0.9), l = lit + rr(-6, 6), hh = hue + rr(-4, 4);
      g.fillStyle = `hsl(${hh},${sat}%,${l}%)`; g.fillRect(x, r * rh, len, rh);
      for (let k = 0; k < 16; k++) {
        g.strokeStyle = `hsla(${hh},${sat}%,${l + rr(-9, 7)}%,0.45)`; g.lineWidth = rr(0.6, 2);
        g.beginPath(); const y0 = r * rh + rr(0, rh), amp = rr(0.4, 2.5), fr = rr(0.006, 0.03), ph = rr(0, 6);
        for (let xx = x; xx <= x + len; xx += 6) { const yy = y0 + Math.sin(xx * fr + ph) * amp; xx === x ? g.moveTo(xx, yy) : g.lineTo(xx, yy); }
        g.stroke();
      }
      if (R() < 0.35) { const kx = x + rr(10, len - 10), ky = r * rh + rr(4, rh - 4); g.fillStyle = `hsla(${hh},${sat}%,${l - 12}%,0.6)`; g.beginPath(); g.ellipse(kx, ky, rr(3, 7), rr(2, 4), 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x, r * rh, 2, rh);
      x += len;
    }
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, r * rh, w, 2);
  }
}
export function drawStone(g, w, h, { hue = 30, sat = 8, lit = 34, mortar = '#26221e' } = {}) {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h);
  let y = 0;
  while (y < h) {
    const rh = rr(38, 64); let x = -rr(0, 60);
    while (x < w) {
      const sw = rr(55, 120), l = lit + rr(-9, 9);
      g.fillStyle = `hsl(${hue + rr(-10, 10)},${sat + rr(-4, 6)}%,${l}%)`;
      g.beginPath(); g.roundRect(x + 3, y + 3, sw - 6, rh - 6, 10); g.fill();
      for (let k = 0; k < 30; k++) { g.fillStyle = `hsla(0,0%,${R() < .5 ? 0 : 100}%,0.06)`; g.beginPath(); g.arc(x + rr(6, sw - 6), y + rr(6, rh - 6), rr(1, 6), 0, 7); g.fill(); }
      x += sw;
    }
    y += rh;
  }
}
export function makeTextures() {
  const T = {};
  T.noise = canvasTex(256, 256, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = fbm(x / 18, y / 18, 4) * 0.7 + R() * 0.3; const i = (y * w + x) * 4;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v * 255; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
  }, { repeat: [40, 40], srgb: false });
  T.needle = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = rr(0, w), y = rr(0, h), a = rr(-0.5, 0.5) + Math.PI / 2 + (R() < .5 ? 0.6 : -0.6), l = rr(6, 16);
      g.strokeStyle = `rgba(${R() < .55 ? '255,255,255' : '20,20,20'},${rr(.25, .6)})`; g.lineWidth = rr(0.8, 1.8);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }, { repeat: [12, 3], srgb: false });
  T.glow = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }, { srgb: false });
  T.floor = canvasTex(1024, 1024, (g, w, h) => drawWood(g, w, h, { hue: 24, sat: 48, lit: 24, rows: 10 }), { repeat: [2, 2] });
  T.planks = canvasTex(512, 512, (g, w, h) => drawWood(g, w, h, { hue: 26, sat: 35, lit: 22, rows: 6 }));
  T.boards = canvasTex(512, 512, (g, w, h) => { g.translate(w, 0); g.rotate(Math.PI / 2); drawWood(g, h, w, { hue: 22, sat: 38, lit: 26, rows: 5 }); });
  T.log = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = 'hsl(26,40%,30%)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.strokeStyle = `hsla(${rr(20, 32)},40%,${rr(14, 40)}%,0.5)`; g.lineWidth = rr(1, 4); const x = rr(0, w); g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.02 + i) * 3, y); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'hsla(22,40%,12%,0.7)'; g.beginPath(); g.ellipse(rr(0, w), rr(0, h), rr(4, 9), rr(8, 14), 0, 0, 7); g.fill(); }
  });
  T.stone = canvasTex(512, 512, (g, w, h) => drawStone(g, w, h));
  T.brick = canvasTex(512, 512, (g, w, h) => drawStone(g, w, h, { hue: 12, sat: 30, lit: 30, mortar: '#3a332d' }));
  T.plaster = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${rr(.03, .09)})`; g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(1, 5), 0, 7); g.fill(); }
  }, { repeat: [2, 2] });
  T.shingle = canvasTex(256, 256, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) { const off = (r % 2) * 16; for (let x = -32 + off; x < w; x += 32) { g.fillStyle = `hsl(${rr(8, 20)},${rr(15, 30)}%,${rr(14, 24)}%)`; g.fillRect(x + 1, r * rh, 30, rh - 2); } }
  }, { repeat: [3, 3] });
  T.wallpaper = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5a1418'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 32, h); }
    g.strokeStyle = 'rgba(214,170,90,0.55)'; g.lineWidth = 2;
    for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 128) {
      for (const [cx, cy] of [[x + 64, y + 64], [x, y], [x + 128, y], [x, y + 128], [x + 128, y + 128]]) {
        g.beginPath(); g.moveTo(cx, cy - 34); g.quadraticCurveTo(cx + 22, cy, cx, cy + 34); g.quadraticCurveTo(cx - 22, cy, cx, cy - 34); g.stroke();
        g.fillStyle = 'rgba(214,170,90,0.5)'; g.beginPath(); g.arc(cx, cy, 4, 0, 7); g.fill();
      }
    }
  }, { repeat: [5, 1.4] });
  T.rug = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6a1414'; g.fillRect(0, 0, w, h);
    const band = (i, c, wd) => { g.strokeStyle = c; g.lineWidth = wd; g.strokeRect(i, i, w - 2 * i, h - 2 * i); };
    band(14, '#1a2440', 20); band(30, '#c8963e', 4); band(46, '#1a2440', 10); band(64, '#c8963e', 2);
    g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4);
    for (const [s, c] of [[150, '#1a2440'], [118, '#a02a20'], [86, '#c8963e'], [52, '#1a2440'], [24, '#e0c080']]) { g.fillStyle = c; g.fillRect(-s / 2, -s / 2, s, s); }
    g.restore();
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${rr(0, .12)})`; g.fillRect(rr(0, w), rr(0, h), 2, 2); }
  });
  T.cobble = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#1c1c20'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      let x = (y / 32 % 2) * 16 - 32;
      while (x < w) {
        const sw = rr(22, 36), cx = x + sw / 2, cy = y + 16 + rr(-1.5, 1.5), hue = rr(195, 235), sat = rr(3, 12), lit = rr(24, 42);
        for (const ox of [0, w]) {   // draw wrapped copies so the tile stays seamless
          const gr = g.createRadialGradient(cx + ox - sw * 0.15, cy - 5, 2, cx + ox, cy, sw * 0.6);
          gr.addColorStop(0, `hsl(${hue},${sat}%,${lit + 6}%)`); gr.addColorStop(1, `hsl(${hue},${sat}%,${lit - 6}%)`);
          g.fillStyle = gr; g.beginPath(); g.roundRect(cx + ox - sw / 2 + 1.5, cy - 13.5, sw - 3, 27, rr(6, 11)); g.fill();
        }
        x += sw;
      }
    }
  }, { repeat: [10, 3] });
  T.wraps = [['#b3121b', '#f2e6c8'], ['#0f5a34', '#d8b25a'], ['#1d2f6b', '#e8e8f0'], ['#d8b25a', '#7a1010'], ['#f0ece2', '#b3121b']].map(([a, b], i) =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
      if (i % 2 === 0) { g.save(); g.rotate(Math.PI / 4); for (let x = -400; x < 400; x += 36) g.fillRect(x, -400, 10, 800); g.restore(); }
      else for (let y = 12; y < h; y += 32) for (let x = 12 + (y / 32 % 2) * 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    }));
  return T;
}
export const TEX = makeTextures();

// ---------------------------------------------------------------- more textures
TEX.frond = canvasTex(128, 256, (g, w, h) => {
  // a sprig of fir: stem along the texture's length, needles angled toward the tip (canvas top = tip)
  g.clearRect(0, 0, w, h); g.lineCap = 'round';
  const stem = (x0, y0, x1, y1, lw) => { g.lineWidth = lw; g.strokeStyle = 'rgb(120,120,110)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  stem(w / 2, h, w / 2, 6, 3);
  const twigs = [];
  for (let i = 0; i < 8; i++) { const y = h - (i + 0.6) * h / 9, side = i % 2 ? 1 : -1, len = w * 0.44 * (1 - i / 10); twigs.push([w / 2, y, w / 2 + side * len, y - len * 0.7]); stem(w / 2, y, w / 2 + side * len, y - len * 0.7, 2); }
  for (let i = 0; i < 1500; i++) {
    let x0, y0, dx, dy;
    if (R() < 0.35) { const t = R(); x0 = w / 2; y0 = h - t * (h - 8); dx = 0; dy = -1; }
    else { const tw = twigs[Math.floor(R() * twigs.length)], t = R(); x0 = lerp(tw[0], tw[2], t); y0 = lerp(tw[1], tw[3], t); dx = tw[2] - tw[0]; dy = tw[3] - tw[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
    const side = R() < 0.5 ? 1 : -1, ang = side * rr(0.55, 1.0), ca = Math.cos(ang), sa = Math.sin(ang);
    const nx = dx * ca - dy * sa, ny = dx * sa + dy * ca, len = rr(7, 15);
    const v = Math.floor(rr(150, 255)); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = rr(1.1, 2);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + nx * len, y0 + ny * len); g.stroke();
  }
});
TEX.frond.wrapS = TEX.frond.wrapT = THREE.ClampToEdgeWrapping;
TEX.footprints = canvasTex(128, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const print = (x, y, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    for (const [py, rx, ry] of [[-20, 13, 22], [18, 10, 13]]) { const gr = g.createRadialGradient(0, py, 0, 0, py, ry); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, py, rx, ry, 0, 0, 7); g.fill(); }
    g.restore();
  };
  print(w * 0.32, h * 0.25, 0.08); print(w * 0.68, h * 0.75, -0.08);
}, { srgb: false });
TEX.sledTracks = canvasTex(128, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (const x of [w * 0.12, w * 0.88]) { const gr = g.createLinearGradient(x - 7, 0, x + 7, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 7, 0, 14, h); }
  for (let i = 0; i < 7; i++) { const x = w * rr(0.3, 0.7), y = rr(0, h), gr = g.createRadialGradient(x, y, 0, x, y, 9); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 7, 9, 0, 0, 7); g.fill(); }
}, { srgb: false });
TEX.gingerbread = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8a4a1e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${R() < .5 ? '60,25,5' : '190,120,60'},${rr(.05, .2)})`; g.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(1, 3)); }
});
TEX.tiles = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9a958a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w + 32; x += 64) { g.fillStyle = `hsl(${rr(36, 44)},${rr(20, 30)}%,${rr(82, 90)}%)`; g.beginPath(); g.roundRect(x - 30, y + 1.5, 60, 29, 3); g.fill(); }
}, { repeat: [4, 2] });
