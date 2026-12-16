import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3, lerp, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { fireworks } from '../fx/fireworks.js';
import { glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { fire, snowfall } from '../particles.js';
import { reindeer, snowman } from '../props/animals.js';
import { groundTrack, lantern } from '../props/buildings.js';
import { shell, skyEggs } from './shell.js';
import { GLSL_NOISE } from '../shaders.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, reseed, rr } from '../util/random.js';
import { slidingPenguin } from '../eggs/critters.js';

// ================================================================ SCENE 3 — frozen lake
export function sceneLake() {
  reseed(33);
  const LR = 22;
  const { S, camera, ups } = shell({ fog: 0x0a1630, fogD: 0.009, moonDir: [0.25, 0.45, 0.9], moonI: 0.8, moonCol: 0x9ab4ff, hemiSky: 0x2a4080, hemiGround: 0x101820, hemiI: 0.5, shadowExtent: 40, shadowCenter: new V3(0, 0, 8),
    env: { top: 0x061028, hor: 0x1a3a50, bot: 0x101828, blobs: [[0xffa040, 3, 10], [0x30ff80, 2, 8], [0xff40c0, 2, 3]] }, envI: 0.5 });
  const skyM = sky(S, { top: 0x010310, mid: 0x061436, hor: 0x18305c, moon: [0.25, 0.32, 0.92], aurora: 0.8, aurA: C(.06, 1, .45), aurB: C(.7, .1, .9), glow: 0x08203a });
  const hFn = (x, z) => { const d = Math.hypot(x, z); if (d < LR - 0.5) return -0.4; const s = sstep(d, LR - 0.5, LR + 4); return lerp(-0.4, 0.7, s) + sstep(d, 30, 70) * (fbm(x * 0.03, z * 0.03, 4) - 0.35) * 16 + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.2 * s; };
  terrain(S, 340, 280, hFn);
  mountains(S, { rIn: 170, rOut: 400, height: 110, seed: 11 });
  forest(S, { count: 620, rMin: LR + 6, rMax: 130, hFn, avoid: (x, z) => Math.hypot(x - 3, z - 28) < 5 });
  // ice (planar reflection with frosted shader)
  const ice = new Reflector(new THREE.CircleGeometry(LR + 1, 96), {
    textureWidth: 1024, textureHeight: 576, clipBias: 0.003, color: 0xffffff,
    shader: {
      name: 'Ice', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uR: { value: LR } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main(){ vUv=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime, uR; varying vec4 vUv; varying vec3 vW;
        ${GLSL_NOISE}
        void main(){
          vec2 p=vW.xz;
          vec2 off=vec2(fbm2(p*1.1)-.5, fbm2(p*1.1+7.3)-.5)*.035 + vec2(n2(p*9.)-.5, n2(p*9.+3.)-.5)*.006;
          vec4 uv=vUv; uv.xy+=off*uv.w;
          float b=.0045*uv.w;
          vec3 rf=texture2DProj(tDiffuse,uv).rgb*.36;
          rf+=texture2DProj(tDiffuse,uv+vec4(b,0,0,0)).rgb*.16; rf+=texture2DProj(tDiffuse,uv-vec4(b,0,0,0)).rgb*.16;
          rf+=texture2DProj(tDiffuse,uv+vec4(0,b*2.,0,0)).rgb*.16; rf+=texture2DProj(tDiffuse,uv-vec4(0,b*2.,0,0)).rgb*.16;
          float dist=length(p);
          float frost=smoothstep(.62,.85,fbm2(p*.16)+.3*fbm2(p*1.3)) + smoothstep(uR-3.,uR+.5,dist);
          frost=clamp(frost,0.,1.);
          float cr=1.-smoothstep(0.,.012,abs(fbm2(p*.45)-.5));
          float cr2=1.-smoothstep(0.,.008,abs(fbm2(p*1.2+4.)-.5));
          vec3 iceC=vec3(.01,.03,.06)+rf*.9;
          iceC+=vec3(.25,.35,.45)*(cr*.12+cr2*.05);
          vec3 snowC=vec3(.07,.085,.13)*(.8+.4*n2(p*3.))+rf*.06;
          gl_FragColor=vec4(mix(iceC,snowC,frost*.92),1.);
        }`
    }
  });
  ice.rotation.x = -Math.PI / 2; ice.position.y = 0.0; S.add(ice);
  // shore light poles
  const poles = []; const NP = 30;
  for (let i = 0; i < NP; i++) {
    const a = i / NP * Math.PI * 2; const rad = LR + 1.2, x = Math.sin(a) * rad, z = Math.cos(a) * rad, y = hFn(x, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8), MAT.log); p.position.set(x, y + 1.3, z); p.castShadow = true; S.add(p);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), MAT.snow); cap.position.set(x, y + 2.72, z); S.add(cap);
    poles.push(new V3(x, y + 2.65, z));
  }
  for (let i = 0; i < NP; i++) lightString(S, [poles[i], poles[(i + 1) % NP]], { perSeg: 14, sag: 0.55, colors: i % 3 === 0 ? PAL.multi : PAL.warm, size: 0.055, intensity: 6, random: true });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, L = new THREE.PointLight(0xffa860, 12, 0, 2); L.position.set(Math.sin(a) * (LR + 1), 2.2, Math.cos(a) * (LR + 1)); S.add(L); }
  // pier with lanterns
  const pier = new THREE.Group(); pier.position.set(-14, 0, 15); pier.rotation.y = Math.atan2(14, -15); S.add(pier);
  const pd = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 9), MAT.planks); pd.position.set(0, 0.45, 4); pd.castShadow = pd.receiveShadow = true; pier.add(pd);
  const ps = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.1, 8.6, 2, 0.04), MAT.snow); ps.position.set(0, 0.56, 4.1); pier.add(ps);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 8), MAT.log); st.position.set(s * 1.05, 0.1, 0.5 + k * 2.6); pier.add(st); }
  for (const s2 of [-1, 1]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.3, 8), MAT.log); pp.position.set(s2, 1.2, 8.3); pier.add(pp); lantern(pier, new V3(s2, 1.85, 8.3), { scale: 2.6, light: s2 < 0, intensity: 6, ups, glowSize: 1.4 }); }
  // bonfire
  const bx = 3, bz = 28, by = hFn(bx, bz);
  for (let i = 0; i < 6; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.3, 8), MAT.bark); const a = i / 6 * Math.PI * 2; lg.position.set(bx + Math.cos(a) * 0.3, by + 0.35, bz + Math.sin(a) * 0.3); lg.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); S.add(lg); }
  for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), MAT.stone); const a = i / 10 * Math.PI * 2; st.position.set(bx + Math.cos(a) * 1.0, by + 0.05, bz + Math.sin(a) * 1.0); S.add(st); }
  fire(S, new V3(bx, by + 0.1, bz), { scale: 1.1, intensity: 40, ups });
  for (const a of [0.6, 2.4]) { const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 12), MAT.log); bench.rotation.z = Math.PI / 2; bench.rotation.y = a; bench.position.set(bx + Math.sin(a) * 2.6, by + 0.22, bz + Math.cos(a) * 2.6); bench.castShadow = true; S.add(bench); }
  // sky lanterns
  const lmat = new THREE.MeshStandardMaterial({ color: 0xffc080, emissive: 0xff7a20, emissiveIntensity: 4, side: THREE.DoubleSide });
  const lgeo = new THREE.CylinderGeometry(0.2, 0.15, 0.38, 12, 1, true);
  for (let i = 0; i < 28; i++) {
    const g = new THREE.Group(); S.add(g);
    g.add(new THREE.Mesh(lgeo, lmat)); glow(g, new V3(), 0xff8a30, 1.6, 0.8);
    const sx = rr(-16, 16), sz = rr(-10, 24), sp = rr(0.22, 0.42), ph = R() * 100, y0 = rr(0, 45);
    ups.push(t => { const y = (y0 + t * sp) % 48; g.position.set(sx + Math.sin(t * 0.2 + ph) * 1.5 + y * 0.15, 1.2 + y, sz + Math.cos(t * 0.17 + ph) * 1.2 - y * 0.1); g.scale.setScalar(Math.min(1, y * 0.5 + 0.05)); });
  }
  snowfall(S, { center: new V3(0, 8, 4), box: new V3(64, 24, 64), speed: 0.55, count: 4000, size: [0.016, 0.04] });
  groundTrack(S, [new V3(-13, 0, 24), new V3(-7, 0, 25.5), new V3(-1, 0, 27), new V3(2, 0, 27.5)], 0.6, TEX.footprints, hFn);
  reindeer(S, { x: -9.5, y: hFn(-9.5, 27), z: 27, rotY: 1.9, s: 0.95, ups });
  reindeer(S, { x: -11.5, y: hFn(-11.5, 28.6), z: 28.6, rotY: 1.2, s: 0.85, ups });
  snowman(S, 7.5, hFn(7.5, 25.5), 25.5, -0.4, 0.9);
  slidingPenguin(S, ups, { a: new V3(-13, 0, 5), c: new V3(-3, 0, 7.5), b: new V3(5, 0, 13), y: 0 });
  hideGnome(S, ups, [[6.0, hFn(6, 26.9), 26.9, 2.8], [-6, hFn(-6, 25.4), 25.4, 3.3], [2.5, hFn(2.5, 27.8), 27.8, 3.1]], 1.5);
  fireworks(S, ups, { center: new V3(70, 0, 260), spread: new V3(90, 10, 30), height: [50, 80], radius: [12, 20], every: [8, 16], slots: 3, sound: 0.2, size: 0.6 });
  skyEggs({ S, ups, camera }, skyM, [0.25, 0.32, 0.92]);
  return { title: 'Lanterns on the Frozen Lake', ground: (x, z) => Math.max(0, hFn(x, z)), S, camera, ups, exposure: 1.0, bloom: [0.45, 0.35, 0.95], dof: 0.3,
    amb: { wind: 0.5, fire: 0.45, bells: 0.3 },
    orbit: { target: new V3(0, 2.8, 6), radius: [20, 16], height: [2.6, 1.7], angle: [2.65, 3.55], pan: [4, 1.2, 3] } };
}
