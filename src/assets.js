import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Col } from './core.js';
import { maxAniso } from './renderer.js';

// ---------------------------------------------------------------- assets (CC0 models & HDRIs from Poly Haven, polyhaven.com)
export const MODEL_IDS = ['ArmChair_01', 'Sofa_01', 'Rockingchair_01', 'Lantern_01', 'WoodenTable_01', 'wooden_display_shelves_01', 'rubber_duck_toy', 'horse_statue_01',
  'mantel_clock_01', 'street_lamp_01', 'outdoor_table_chair_set_01', 'food_apple_01', 'jug_01', 'tea_set_01', 'pot_enamel_01', 'wooden_cutting_board',
  'vintage_oil_lamp', 'stone_fire_pit', 'wooden_crate_01', 'wooden_bowl_01'];
export const HDRI_IDS = ['christmas_photo_studio_01', 'winter_evening'];
export const MODELS = {}, HDR = {};
export function prepModel(id, root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.map) m.map.anisotropy = maxAniso;
      const glass = /glass/i.test(m.name);
      if (m.transmission > 0 || glass) {   // no costly transmission pass: plain thin glass instead
        m.transmission = 0; m.transparent = true; m.opacity = 0.28; m.roughness = 0.05; m.depthWrite = false; o.castShadow = false;
      }
      if (glass && /Lantern|oil_lamp|street_lamp/.test(id)) { m.emissive = new Col(0xffa050); m.emissiveIntensity = 0.7; m.opacity = 0.35; }
      if (/bulb|flame/i.test(m.name)) { m.emissive = new Col(0xffb060); m.emissiveIntensity = 8; m.toneMapped = true; o.castShadow = false; }
    }
  });
}
export async function loadAssets(onProg) {
  const gl = new GLTFLoader(), rl = new RGBELoader(); let done = 0; const total = MODEL_IDS.length + HDRI_IDS.length;
  const tick = () => onProg(++done, total);
  await Promise.all([
    ...MODEL_IDS.map(id => gl.loadAsync(`assets/models/${id}/${id}.json`).then(g => { prepModel(id, g.scene); MODELS[id] = g.scene; }).catch(e => console.warn('model failed', id, e.message)).finally(tick)),
    ...HDRI_IDS.map(h => fetch(`assets/hdri/${h}_1k.hdr.txt`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(b64 => { const bin = atob(b64.trim()), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const d = rl.parse(u8.buffer), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.needsUpdate = true; return t; }).then(t => { HDR[h] = t; }).catch(e => console.warn('hdri failed', h, e.message)).finally(tick)),
  ]);
}
// place a clone of a loaded model; returns null when the model is unavailable (callers fall back to procedural props)
export function model(parent, id, { pos = [0, 0, 0], rotY = 0, scale = 1, shadow = true } = {}) {
  const src = MODELS[id]; if (!src) return null;
  const m = src.clone(true); m.position.set(...pos); m.rotation.y = rotY;
  typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (!shadow) m.traverse(o => { if (o.isMesh) o.castShadow = false; });
  parent.add(m); return m;
}
