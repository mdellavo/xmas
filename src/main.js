import './style.css';
import * as THREE from 'three';
import { loadAssets } from './assets.js';
import { Music } from './audio/music.js';
import { updateCamera } from './camera.js';
import { $, DUR, TR, U } from './core.js';
import { partyUntil, secretKey } from './eggs.js';
import { finalMat, fsq, renderScene, slots } from './post.js';
import { MAXPR, PR, renderer, setPR } from './renderer.js';
import { sceneBalcony } from './scenes/balcony.js';
import { sceneCabin } from './scenes/cabin.js';
import { sceneChurch } from './scenes/church.js';
import { sceneReindeer } from './scenes/clearing.js';
import { sceneKitchen } from './scenes/kitchen.js';
import { sceneLake } from './scenes/lake.js';
import { sceneMarket } from './scenes/market.js';
import { sceneRink } from './scenes/rink.js';
import { sceneRoom } from './scenes/room.js';
import { sceneToyShop } from './scenes/toyshop.js';
import { sceneTrain } from './scenes/train.js';
import { sceneVillage } from './scenes/village.js';
import { hintEl, showTitle } from './ui.js';
import { vn } from './util/random.js';

export function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(PR); renderer.setSize(w, h);
  for (const s of slots) { s.c.setPixelRatio(PR); s.c.setSize(w, h); }
  finalMat.uniforms.uRes.value.set(w * PR, h * PR);
  for (const sc of scenes) { sc.camera.aspect = w / h; sc.camera.updateProjectionMatrix(); }
  U.proj.value = h * PR / (2 * Math.tan(THREE.MathUtils.degToRad(45) / 2));
}
export const scenes = [];
// ---------------------------------------------------------------- UI
export let cur = /^#s\d+$/.test(location.hash) ? +location.hash.slice(2) : 0, nxt = -1, tr = 0, curSlot = 0, paused = false, fade = 0;
export function go(i) {
  if (nxt >= 0) return;
  nxt = (i + scenes.length) % scenes.length; tr = 0; scenes[nxt].t = 0; scenes[nxt].seed = Math.random() * 500; Music.setAmbience(scenes[nxt].amb);
  showTitle(scenes[nxt].title);
}
export function toggleFS() { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); else document.exitFullscreen(); } catch { /* full screen not available (e.g. in an iframe) */ } }
addEventListener('keydown', e => {
  secretKey(e);
  if (e.key === 'f' || e.key === 'F') toggleFS();
  else if (e.key === 'ArrowRight') go(cur + 1);
  else if (e.key === 'ArrowLeft') go(cur - 1);
  else if (e.key === ' ') { paused = !paused; hintEl.textContent = paused ? 'Paused · Space to resume' : HINT(); poke(); e.preventDefault(); }
  else if (e.key === 'h' || e.key === 'H') { hintEl.classList.add('off'); }
  else if (e.key === 'm' || e.key === 'M') { musicWanted = !Music.on; musicWanted ? Music.start() : Music.stop(); hintEl.textContent = HINT(); poke(); }
  else if (e.key === 'n' || e.key === 'N') { ambWanted = !Music.ambient; Music.ensure(); Music.setAmbientOn(ambWanted); hintEl.textContent = HINT(); poke(); }
});
// Browsers only allow sound after a user gesture: the first click or key starts the music.
export let musicWanted = true, ambWanted = true;
export const HINT = () => `Double-click or F for full screen · ← → scenes · M music ${Music.on ? 'off' : 'on'} · N sounds ${Music.ambient ? 'off' : 'on'} · Space pause`;
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, e => {
  if (e.key && /^[mn]$/i.test(e.key)) return;
  Music.ensure(); Music.setAmbientOn(ambWanted);
  if (musicWanted && !Music.on) { Music.start(); hintEl.textContent = HINT(); }
}, { capture: true }));
addEventListener('dblclick', toggleFS);
export let idleT;
export function poke() { document.body.classList.remove('idle'); hintEl.classList.remove('off'); clearTimeout(idleT); idleT = setTimeout(() => { document.body.classList.add('idle'); hintEl.classList.add('off'); }, 3500); }
addEventListener('pointermove', poke);

// ---------------------------------------------------------------- boot
export const builders = [sceneCabin, sceneVillage, sceneTrain, sceneRoom, sceneLake, sceneToyShop, sceneChurch, sceneKitchen, sceneMarket, sceneRink, sceneBalcony, sceneReindeer];
export const clock = new THREE.Clock();
export let frames = 0, ftAcc = 0, lastAdj = 0;
export async function boot() {
  const prog = $('prog');
  await loadAssets((d, n) => { prog.textContent = `unpacking ornaments ${d} of ${n}`; });
  for (let i = 0; i < builders.length; i++) {
    prog.textContent = `building scene ${i + 1} of ${builders.length}`;
    await new Promise(r => requestAnimationFrame(r));
    const sc = builders[i](); sc.t = 0; sc.seed = Math.random() * 500; scenes.push(sc);
  }
  resize();
  addEventListener('resize', resize);
  for (let i = 0; i < scenes.length; i++) {
    prog.textContent = `warming up shaders ${i + 1} of ${scenes.length}`;
    const sc = scenes[i]; updateCamera(sc);
    try { await renderer.compileAsync(sc.S, sc.camera); } catch { /* precompiling is only a warm-up; shaders still compile on first draw */ }
    renderScene(sc, slots[0]);
    await new Promise(r => requestAnimationFrame(r));
  }
  $('loader').classList.add('off');
  cur = Math.min(cur, scenes.length - 1);
  showTitle(scenes[cur].title); poke(); Music.setAmbience(scenes[cur].amb); window.__ready = true; window.__music = Music; window.__scenes = scenes;
  clock.start();
  renderer.setAnimationLoop(frame);
}
export function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  U.time.value += dt; const t = U.time.value;
  U.party.value += ((partyUntil > t ? 1 : 0) - U.party.value) * Math.min(1, dt * 1.2);
  U.gust.value = Math.pow(vn(t * 0.11 + 3.3), 2) * 1.4; U.drift.value += (0.6 + U.gust.value) * dt;
  fade = Math.min(1, fade + dt / 2.5);
  const A = scenes[cur];
  A.t += dt; A._dt = dt; for (const u of A.ups) u(t, dt, A); updateCamera(A);
  if (!paused && nxt < 0 && A.t > DUR) go(cur + 1);
  const texA = renderScene(A, slots[curSlot]);
  let texB = null;
  if (nxt >= 0) {
    const B = scenes[nxt]; B.t += dt; B._dt = dt; for (const u of B.ups) u(t, dt, B); updateCamera(B);
    texB = renderScene(B, slots[1 - curSlot]);
    tr = Math.min(1, tr + dt / TR);
  }
  finalMat.uniforms.tA.value = texA; finalMat.uniforms.tB.value = texB || texA;
  finalMat.uniforms.uMix.value = nxt >= 0 ? tr : 0; finalMat.uniforms.uFade.value = fade;
  renderer.setRenderTarget(null); fsq.render(renderer);
  if (nxt >= 0 && tr >= 1) { cur = nxt; nxt = -1; curSlot = 1 - curSlot; if (paused) scenes[cur].t = 0; }
  // adaptive resolution
  frames++; ftAcc += dt;
  if (t - lastAdj > 3 && frames > 60) {
    const avg = ftAcc / frames;
    if (avg > 0.024 && PR > 0.6) { setPR(Math.max(0.6, PR - 0.1)); resize(); }
    else if (avg < 0.0135 && PR < MAXPR) { setPR(Math.min(MAXPR, PR + 0.05)); resize(); }
    frames = 0; ftAcc = 0; lastAdj = t;
  }
}
boot().catch(e => { console.error(e); $('err').textContent = 'Could not start: ' + e.message; });
