import * as THREE from 'three';
import { Col, DATE, EGG, V3 } from '../core.js';
import { TEX, canvasTex } from '../textures.js';
import { R, rr } from '../util/random.js';

// ---------------------------------------------------------------- shooting stars (drawn by the sky shader)
export function shootingStars(skyMat, ups, camera, { every = [10, 24] } = {}) {
  const u = skyMat.uniforms; let next = 0, last = -1;
  ups.push(t => {
    if (t - last > 1) next = t + rr(4, 12); last = t;
    if (t < next) return;
    const f = new V3(); camera.getWorldDirection(f); const az = Math.atan2(f.z, f.x) + rr(-0.45, 0.45), el = rr(0.3, 0.62);
    const len = rr(0.18, 0.4), dir = R() < 0.5 ? 1 : -1;
    const a = new V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const az2 = az + dir * len, el2 = el - len * rr(0.3, 0.8);
    const b = new V3(Math.cos(az2) * Math.cos(el2), Math.sin(el2), Math.sin(az2) * Math.cos(el2));
    u.uSS0.value.copy(a); u.uSS1.value.copy(b); u.uSST.value = t; u.uSSD.value = rr(1.6, 2.4);
    next = t + rr(every[0], every[1]);
  });
}

// ---------------------------------------------------------------- Santa's sleigh silhouette crossing the sky
TEX.santa = canvasTex(2048, 400, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#000'; g.lineCap = 'round'; g.lineJoin = 'round';
  const deer = (x, y, s, ph) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.ellipse(0, 0, 46, 17, -0.06, 0, 7); g.fill();
    g.beginPath(); g.moveTo(28, -10); g.quadraticCurveTo(44, -30, 56, -42); g.lineTo(68, -36); g.quadraticCurveTo(52, -14, 44, 6); g.fill();
    g.beginPath(); g.ellipse(70, -42, 16, 8, 0.3, 0, 7); g.fill();
    g.beginPath(); g.moveTo(60, -50); g.lineTo(52, -58); g.lineTo(62, -50); g.fill();
    g.lineWidth = 3;
    for (const o of [0, 7]) { g.beginPath(); g.moveTo(62 + o, -48); g.quadraticCurveTo(52 + o, -70, 62 + o, -86); g.stroke(); g.beginPath(); g.moveTo(56 + o, -64); g.lineTo(46 + o, -72); g.moveTo(58 + o, -74); g.lineTo(70 + o, -82); g.stroke(); }
    g.lineWidth = 7;
    const fl = Math.sin(ph) * 6;
    g.beginPath(); g.moveTo(30, 8); g.lineTo(52 + fl, 22); g.lineTo(72 + fl, 16); g.stroke();
    g.beginPath(); g.moveTo(24, 10); g.lineTo(44 - fl, 30); g.lineTo(62 - fl, 30); g.stroke();
    g.beginPath(); g.moveTo(-30, 6); g.lineTo(-58 - fl, 18); g.lineTo(-82 - fl, 12); g.stroke();
    g.beginPath(); g.moveTo(-36, 4); g.lineTo(-52 + fl, 26); g.lineTo(-76 + fl, 32); g.stroke();
    g.beginPath(); g.moveTo(-44, -6); g.lineTo(-54, -14); g.lineWidth = 5; g.stroke();
    g.restore();
  };
  // sleigh with Santa
  g.beginPath(); g.moveTo(60, 250); g.lineTo(330, 250); g.quadraticCurveTo(390, 250, 395, 205); g.quadraticCurveTo(398, 180, 375, 182); g.quadraticCurveTo(360, 200, 340, 215);
  g.lineTo(250, 215); g.quadraticCurveTo(200, 140, 120, 135); g.quadraticCurveTo(70, 135, 75, 180); g.quadraticCurveTo(80, 215, 60, 250); g.fill();
  g.lineWidth = 8; g.beginPath(); g.moveTo(40, 285); g.lineTo(350, 285); g.quadraticCurveTo(420, 285, 418, 240); g.stroke();
  for (const x of [110, 300]) { g.beginPath(); g.moveTo(x, 250); g.lineTo(x, 285); g.stroke(); }
  g.beginPath(); g.ellipse(110, 135, 70, 55, -0.3, 0, 7); g.fill();   // sack
  g.beginPath(); g.ellipse(215, 150, 48, 52, 0, 0, 7); g.fill();     // Santa
  g.beginPath(); g.arc(232, 85, 26, 0, 7); g.fill();
  g.beginPath(); g.moveTo(208, 72); g.quadraticCurveTo(225, 30, 200, 20); g.quadraticCurveTo(250, 40, 256, 72); g.fill();
  g.beginPath(); g.arc(196, 20, 10, 0, 7); g.fill();
  g.lineWidth = 12; g.beginPath(); g.moveTo(240, 140); g.lineTo(300, 135); g.stroke();
  // reins and team
  g.lineWidth = 2.5; g.beginPath(); g.moveTo(300, 135); g.quadraticCurveTo(900, 230, 1880, 170); g.stroke();
  g.beginPath(); g.moveTo(300, 140); g.quadraticCurveTo(900, 260, 1860, 200); g.stroke();
  let i = 0;
  for (let x = 560; x < 1800; x += 320) { deer(x, 196 + Math.sin(i) * 6, 1.0, i * 1.7); deer(x + 46, 214 + Math.cos(i) * 6, 1.0, i * 1.7 + 1.3); i++; }
  deer(1880, 180, 1.05, 0.4);   // the leader
});
export function santaFlyover(S, ups, camera, { moon = null, dist = 640, chance = 0.85, every = 75 } = {}) {
  if (DATE.xmasEve) chance = 1;   // on Christmas Eve he always comes
  let called = -1;
  const mat = new THREE.MeshBasicMaterial({ map: TEX.santa, transparent: true, depthWrite: false, fog: false, color: 0x060810, opacity: 0.95 });
  const W = 150, H = W * 400 / 2048;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); m.visible = false; m.renderOrder = -5; S.add(m);
  const nose = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new Col(1, 0.05, 0.02).multiplyScalar(2.5), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  nose.position.set(W * (1970 / 2048 - 0.5), H * (0.5 - 140 / 400), 0.5); nose.scale.setScalar(4.5); m.add(nose);
  const dustG = new THREE.BufferGeometry(); const DN = 60; dustG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 3), 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: new Col(1, 0.8, 0.4).multiplyScalar(2), size: 1.6, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  dust.frustumCulled = false; dust.visible = false; S.add(dust);
  let fly = null, last = -1, nextT = 0;
  const dirAt = (az, el) => new V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  ups.push(t => {
    if (t - last > 1) { fly = null; nextT = R() < chance ? t + rr(3, 8) : Infinity; called = EGG.santaAt; } last = t;
    if (EGG.santaAt > called) { called = EGG.santaAt; fly = null; nextT = t; }   // someone typed hohoho
    if (!fly && t >= nextT) {
      const f = new V3(); camera.getWorldDirection(f); let az = Math.atan2(f.z, f.x), el = rr(0.12, 0.2);
      if (moon) { const md = moon.clone().normalize(); const maz = Math.atan2(md.z, md.x); if (Math.abs(Math.atan2(Math.sin(maz - az), Math.cos(maz - az))) < 0.5) { az = maz; el = Math.asin(md.y) - 0.01; } }
      const dir = R() < 0.5 ? 1 : -1;
      fly = { t0: t, az, el, dir, dur: 30 };
      nextT = t + every;
    }
    if (!fly) { m.visible = dust.visible = false; return; }
    const k = (t - fly.t0) / fly.dur;
    if (k > 1) { fly = null; m.visible = dust.visible = false; return; }
    const at = p => { const az = fly.az + fly.dir * (p - 0.5) * 1.25; const el = fly.el + Math.sin(p * Math.PI) * 0.04 + (p - 0.5) * 0.05; return dirAt(az, el).multiplyScalar(dist).add(camera.position); };
    const p = at(k); m.position.copy(p); m.lookAt(camera.position); m.visible = true;
    // face the direction of travel
    const ahead = at(Math.min(1, k + 0.01)).project(camera), here = p.clone().project(camera);
    m.scale.x = ahead.x >= here.x ? 1 : -1;
    nose.material.opacity = 0.7 + 0.3 * Math.sin(t * 6);
    const pa = dust.geometry.attributes.position;
    for (let i = 0; i < DN; i++) { const q = at(Math.max(0, k - 0.004 - i * 0.0016)); q.y += Math.sin(i * 1.7 + t * 3) * 0.6 - H * 0.25; q.x += Math.sin(i * 3.1) * 0.8; pa.setXYZ(i, q.x, q.y, q.z); }
    pa.needsUpdate = true; dust.visible = true;
  });
}
