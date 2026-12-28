import './style.css';
import * as THREE from 'three';
import { loadAssets } from './assets.js';
import { Music } from './audio/music.js';
import { updateCamera } from './camera.js';
import { $, DATE, DUR, EGG, TR, U } from './core.js';
import { partyUntil, secretKey } from './eggs/secrets.js';
import { captureThumb, initPicker, isOpen as pickerOpen, pickerKey, thumbOf } from './picker.js';
import { finalMat, fsq, renderScene, slots } from './post.js';
import { MAXPR, MINPR, PR, renderer, setPR } from './renderer.js';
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
import { sceneSnowGlobe } from './scenes/snowglobe.js';
import { sceneWorkshop } from './scenes/workshop.js';
import { sceneBedroom } from './scenes/bedroom.js';
import { sceneLighthouse } from './scenes/lighthouse.js';
import { sceneStation } from './scenes/station.js';
import { sceneSkiLodge } from './scenes/skilodge.js';
import { sceneIceGarden } from './scenes/icegarden.js';
import { sceneLanternWood } from './scenes/lanternwood.js';
import { sceneRooftops } from './scenes/rooftops.js';
import { sceneSledHill } from './scenes/sledhill.js';
import { sceneHarbour } from './scenes/harbour.js';
import { sceneModelRailway } from './scenes/modelrailway.js';
import { sceneArctic } from './scenes/arctic.js';
import { sceneCanyon } from './scenes/canyon.js';
import { sceneGreenhouse } from './scenes/greenhouse.js';
import { sceneObservatory } from './scenes/observatory.js';
import { scenePostOffice } from './scenes/postoffice.js';
import { sceneBakery } from './scenes/bakery.js';
import { sceneTreehouse } from './scenes/treehouse.js';
import { sceneSleighRide } from './scenes/sleighride.js';
import { hintEl, showTitle } from './ui.js';
import { vn } from './util/random.js';

export function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(PR); renderer.setSize(w, h);
  for (const s of slots) { s.c.setPixelRatio(PR); s.c.setSize(w, h); }
  finalMat.uniforms.uRes.value.set(w * PR, h * PR);
  for (const sc of scenes) if (sc) { sc.camera.aspect = w / h; sc.camera.updateProjectionMatrix(); }
  U.proj.value = h * PR / (2 * Math.tan(THREE.MathUtils.degToRad(45) / 2));
}
// ---------------------------------------------------------------- UI
export let cur = /^#s\d+$/.test(location.hash) ? +location.hash.slice(2) : -1, nxt = -1, tr = 0, curSlot = 0, paused = false, fade = 0;
// ---------------------------------------------------------------- playlist
// Scenes play in a shuffled order; after the last one the deck is reshuffled (never repeating the scene just shown).
// ?shuffle=0 plays them in order.
const SHUFFLE = new URLSearchParams(location.search).get('shuffle') !== '0';
let order = [], pos = 0;
function deal(first) {
  order = [...Array(builders.length).keys()];
  if (SHUFFLE) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  if (first >= 0) { order.splice(order.indexOf(first), 1); order.unshift(first); }
  else if (order.length > 1 && order[0] === cur) order.push(order.shift());
  pos = 0;
}
export function next() { if (nxt >= 0) return; if (++pos >= order.length) { if (SHUFFLE) deal(-1); else pos = 0; } go(order[pos]); }
export function prev() { if (nxt >= 0) return; pos = (pos - 1 + order.length) % order.length; go(order[pos]); }
// jump to a scene and carry on through the playlist from there
export function jump(i) {
  if (nxt >= 0 || i === cur) return;
  const k = order.indexOf(i); order.splice(k, 1); if (k <= pos) pos--;
  order.splice(pos + 1, 0, i); pos++; go(i);
}
export function go(i) {
  if (nxt >= 0) return;
  nxt = (i + scenes.length) % scenes.length; build(nxt); tr = 0; scenes[nxt].t = 0; scenes[nxt].seed = Math.random() * 500; Music.setAmbience(scenes[nxt].amb);
  visitRolls(scenes[nxt]);
  finalMat.uniforms.uMode.value = Math.floor(Math.random() * 4);
  showTitle(scenes[nxt].title);
}
export function toggleFS() { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); else document.exitFullscreen(); } catch { /* full screen not available (e.g. in an iframe) */ } }
addEventListener('keydown', e => {
  if (pickerOpen()) { pickerKey(e); return; }
  if (secretKey(e)) return;
  if (pickerKey(e)) return;
  if (e.key === 'f' || e.key === 'F') toggleFS();
  else if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft') prev();
  else if (e.key === ' ') { paused = !paused; hintEl.textContent = paused ? 'Paused · Space to resume' : HINT(); poke(); e.preventDefault(); }
  else if (e.key === 'h' || e.key === 'H') { hintEl.classList.add('off'); }
  else if (e.key === 'm' || e.key === 'M') { musicWanted = !Music.on; musicWanted ? Music.start() : Music.stop(); hintEl.textContent = HINT(); poke(); }
  else if (e.key === 'n' || e.key === 'N') { ambWanted = !Music.ambient; Music.ensure(); Music.setAmbientOn(ambWanted); hintEl.textContent = HINT(); poke(); }
});
// Browsers only allow sound after a user gesture: the first click or key starts the music.
export let musicWanted = true, ambWanted = true;
export const HINT = () => `Double-click or F for full screen · ← → scenes · G pick a scene · M music ${Music.on ? 'off' : 'on'} · N sounds ${Music.ambient ? 'off' : 'on'} · Space pause`;
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, e => {
  if (e.key && /^[mn]$/i.test(e.key)) return;
  Music.ensure(); Music.setAmbientOn(ambWanted);
  if (musicWanted && !Music.on) { Music.start(); hintEl.textContent = HINT(); }
}, { capture: true }));
addEventListener('dblclick', e => { if (!pickerOpen() && !e.target.closest('#pickBtn')) toggleFS(); });
export let idleT;
export function poke() { document.body.classList.remove('idle'); hintEl.classList.remove('off'); clearTimeout(idleT); idleT = setTimeout(() => { document.body.classList.add('idle'); hintEl.classList.add('off'); }, 3500); }
addEventListener('pointermove', poke);

// ---------------------------------------------------------------- boot
export const builders = [sceneCabin, sceneVillage, sceneTrain, sceneRoom, sceneLake, sceneToyShop, sceneChurch, sceneKitchen, sceneMarket, sceneRink, sceneBalcony, sceneReindeer, sceneSnowGlobe, sceneWorkshop, sceneBedroom, sceneLighthouse, sceneStation, sceneSkiLodge, sceneIceGarden, sceneLanternWood, sceneRooftops, sceneSledHill, sceneHarbour, sceneModelRailway, sceneArctic, sceneCanyon, sceneGreenhouse, sceneObservatory, scenePostOffice, sceneBakery, sceneTreehouse, sceneSleighRide];
// titles for the scene picker before a scene is built (a built scene's own title wins)
const TITLES = ['Cabin in the Pines', 'The Village Tree', 'The Night Train', 'By the Fireside', 'Lanterns on the Frozen Lake', 'The Toy Shop Window', 'Midnight at the Chapel', 'The Gingerbread Kitchen', 'The Christmas Market', 'Skating on the Square', 'Fireworks over the Valley', 'Reindeer in the Clearing', 'The Snow Globe', "Santa's Workshop", 'Christmas Eve', 'The Lighthouse', 'The Mountain Station', 'Ski Lodge after Dark', 'The Ice Garden', 'The Lantern Wood', 'Over the Rooftops', 'Sledding Hill', 'The Harbour', 'The Model Railway', 'Camp under the Aurora', 'The Frozen Falls', 'The Greenhouse', 'The Observatory', 'The Post Office', 'The Bakery', 'The Treehouse', 'Sleigh Ride'];
export const scenes = new Array(builders.length);
const BALCONY = builders.indexOf(sceneBalcony);
function build(i) {
  if (!scenes[i]) {
    const sc = builders[i](); sc.t = 0; sc.seed = Math.random() * 500;
    sc.camera.aspect = innerWidth / innerHeight; sc.camera.updateProjectionMatrix();
    sc.fogD = sc.S.fog ? sc.S.fog.density : 0;
    sc.haze = []; sc.S.traverse(o => { if (o.userData.haze) sc.haze.push(o); });
    visitRolls(sc);
    scenes[i] = sc;
  }
  return scenes[i];
}
async function warm(sc) {
  updateCamera(sc);
  try { await renderer.compileAsync(sc.S, sc.camera); } catch { /* precompiling is only a warm-up; shaders still compile on first draw */ }
}
const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 50)));
export const clock = new THREE.Timer();
export let frames = 0, ftAcc = 0, lastAdj = 0;
export async function boot() {
  const prog = $('prog');
  await loadAssets((d, n) => { prog.textContent = `unpacking ornaments ${d} of ${n}`; });
  cur = cur < 0 ? Math.floor(Math.random() * builders.length) : Math.min(cur, builders.length - 1);
  deal(cur);
  initPicker({ count: () => builders.length, title: i => (scenes[i] && scenes[i].title) || TITLES[i], current: () => (nxt >= 0 ? nxt : cur), onPick: jump });
  prog.textContent = 'building the first scene';
  await new Promise(r => requestAnimationFrame(r));
  resize(); addEventListener('resize', resize);
  const first = build(cur); await warm(first); renderScene(first, slots[0]);
  $('loader').classList.add('off');
  showTitle(first.title); poke(); Music.setAmbience(first.amb); window.__ready = true; window.__music = Music; window.__scenes = scenes;
  clock.connect(document); clock.reset();
  renderer.setAnimationLoop(frame);
  // the other scenes are built one at a time while the first one plays, next-in-line first
  for (let k = 1; k < builders.length; k++) {
    const i = order[(pos + k) % order.length];
    await idle();
    if (!scenes[i]) { build(i); await warm(scenes[i]); }
  }
  window.__built = true;
}
let stillK = 0, nyeShown = -1, frostK = 0;
// per-visit weather and light: a rare whiteout, sometimes blue hour, sometimes a frosted lens (outdoor scenes only)
function visitRolls(sc) { sc.white = Math.random() < 0.05; sc.dusk = Math.random() < 0.25; sc.frost = Math.random() < 0.3; }
const xmasMorning = () => { const d = DATE.now(); return d.getMonth() === 11 && d.getDate() === 25 && d.getHours() >= 6 && d.getHours() < 11; };
// uniforms that belong to the scene being drawn (both scenes render during a transition)
function perScene(sc) {
  const out = !!sc.outdoor, morning = out && xmasMorning();
  U.settle.value = out ? Math.min(0.8, sc.t / 50 * 0.8 + U.whiteout.value * 0.3) : 0;
  U.dusk.value = morning ? 0.75 : out && sc.dusk ? 0.9 * Math.max(0, 1 - sc.t / (DUR + TR + 4)) : 0;
  U.dawn.value = morning ? 1 : 0;
}
// heat haze: project the scene's fires to the screen, strongest (nearest) four
const HV = new THREE.Vector3(), hazeTmp = [];
function setHaze(sc, k) {
  const H = finalMat.uniforms.uHaze.value; hazeTmp.length = 0;
  for (const f of sc.haze || []) {
    f.getWorldPosition(HV); HV.y += 1.45 * f.userData.haze;
    const d = HV.distanceTo(sc.camera.position); HV.project(sc.camera);
    if (HV.z > 1 || Math.abs(HV.x) > 1.3 || Math.abs(HV.y) > 1.3) continue;
    hazeTmp.push([HV.x * 0.5 + 0.5, HV.y * 0.5 + 0.5, Math.min(0.6, f.userData.haze * 1.3 / d), k]);
  }
  hazeTmp.sort((a, b) => b[2] - a[2]);
  for (let i = 0; i < 4; i++) { const h = hazeTmp[i]; if (h) H[i].set(...h); else H[i].set(0, 0, 1, 0); }
}
// New Year's Eve: head to the balcony just before midnight, count down the last ten seconds, then a finale
function newYear(t) {
  const d = DATE.now(), mo = d.getMonth(), day = d.getDate(), h = d.getHours(), m = d.getMinutes(), sec = d.getSeconds();
  if (mo === 11 && day === 31 && h === 23 && m === 59) {
    if (sec >= 30 && cur !== BALCONY && nxt < 0 && nyeShown < 0) { nyeShown = 99; go(BALCONY); }
    if (sec >= 50 && sec !== nyeShown) { nyeShown = sec; showTitle(String(60 - sec)); }
  } else if (mo === 0 && day === 1 && h === 0 && m === 0 && sec < 2 && nyeShown !== 0) {
    nyeShown = 0; showTitle('Happy New Year!'); EGG.finaleUntil = t + 25; Music.bells();
  }
}
// per-scene colour grade: [r, g, b] tint, saturation, contrast
function setGrade(v, con, sc) { const g = sc.grade || {}; const tn = g.tint || [1, 1, 1]; v.set(tn[0], tn[1], tn[2], g.sat ?? 1); finalMat.uniforms[con].value = g.con ?? 1; }
export function frame() {
  clock.update(); const dt = Math.min(clock.getDelta(), 0.05);
  U.time.value += dt; const t = U.time.value;
  U.party.value += ((partyUntil > t ? 1 : 0) - U.party.value) * Math.min(1, dt * 1.2);
  U.gust.value = Math.pow(vn(t * 0.11 + 3.3), 2) * 1.4; U.drift.value += (0.6 + U.gust.value + U.whiteout.value * 2.5) * dt;
  // easter-egg weather: whiteouts, the 'silent' freeze and the snow-globe view
  stillK += ((EGG.silentUntil > t ? 1 : 0) - stillK) * Math.min(1, dt * 1.5);
  U.snowT.value += dt * (1 - stillK);
  const A0 = scenes[cur], wantWhite = EGG.snowUntil > t || (A0.white && A0.outdoor && A0.t > 2 && A0.t < DUR + 1);
  U.whiteout.value += ((wantWhite ? 1 : 0) - U.whiteout.value) * Math.min(1, dt * 0.35);
  U.globe.value += ((EGG.globe ? 1 : 0) - U.globe.value) * Math.min(1, dt * 1.5);
  U.burst.value = scenes[cur]._burst || 0; U.gust.value += U.burst.value * 2.2;
  Music.level((1 - 0.5 * U.whiteout.value) * (1 - 0.85 * stillK)); Music.weather(Math.max(U.whiteout.value, U.burst.value * 0.7));
  if (DATE.nye || DATE.now().getMonth() === 0) newYear(t);
  fade = Math.min(1, fade + dt / 2.5);
  const A = scenes[cur];
  A.t += dt; A._dt = dt; for (const u of A.ups) u(t, dt, A); updateCamera(A);
  if (!paused && !pickerOpen() && nxt < 0 && A.t > DUR) next();
  perScene(A); const texA = renderScene(A, slots[curSlot]);
  let texB = null;
  if (nxt >= 0) {
    const B = scenes[nxt]; B.t += dt; B._dt = dt; for (const u of B.ups) u(t, dt, B); updateCamera(B);
    perScene(B); texB = renderScene(B, slots[1 - curSlot]);
    tr = Math.min(1, tr + dt / TR);
  }
  finalMat.uniforms.tA.value = texA; finalMat.uniforms.tB.value = texB || texA;
  setGrade(finalMat.uniforms.uGradeA.value, 'uConA', A); setGrade(finalMat.uniforms.uGradeB.value, 'uConB', nxt >= 0 ? scenes[nxt] : A);
  finalMat.uniforms.uMix.value = nxt >= 0 ? tr : 0; finalMat.uniforms.uFade.value = fade;
  setHaze(A, nxt >= 0 ? 1 - tr : 1);
  frostK += (((A.outdoor && A.frost && !A.inside) ? Math.min(1, A.t / 14) * 0.75 : 0) + U.whiteout.value * 0.6 - frostK) * Math.min(1, dt * 0.5);
  finalMat.uniforms.uFrost.value = Math.min(1, frostK) * (nxt >= 0 ? 1 - tr : 1);
  perScene(A); finalMat.uniforms.uDuskF.value = U.dusk.value;
  renderer.setRenderTarget(null); fsq.render(renderer);
  // a thumbnail for the picker, the first time a scene has settled in on screen
  if (nxt < 0 && A.t > 5 && !A.thumbed && U.globe.value < 0.01 && fade >= 1) { A.thumbed = true; if (!thumbOf(A.title)) captureThumb(A.title, renderer.domElement); }
  if (nxt >= 0 && tr >= 1) { cur = nxt; nxt = -1; curSlot = 1 - curSlot; if (paused) scenes[cur].t = 0; history.replaceState(null, '', '#s' + cur); }
  for (const sc of [A, nxt >= 0 ? scenes[nxt] : null]) if (sc && sc.S.fog && sc.fogD) sc.S.fog.density = sc.fogD * (1 + 2.2 * U.whiteout.value * (sc.outdoor ? 1 : 0.3));
  // adaptive resolution
  frames++; ftAcc += dt;
  if (t - lastAdj > 3 && frames > 60) {
    const avg = ftAcc / frames;
    if (avg > 0.024 && PR > MINPR) { setPR(Math.max(MINPR, PR - 0.1)); resize(); }
    else if (avg < 0.0135 && PR < MAXPR) { setPR(Math.min(MAXPR, PR + 0.05)); resize(); }
    frames = 0; ftAcc = 0; lastAdj = t;
  }
}
boot().catch(e => { console.error(e); $('err').textContent = 'Could not start: ' + e.message; });
