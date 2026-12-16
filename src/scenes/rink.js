import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { fireworks } from '../fx/fireworks.js';
import { bulbs, glow, lightString } from '../lights.js';
import { MAT, cobbleMat } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { snowman } from '../props/animals.js';
import { HOUSE_COLS, house, marketStall, streetLamp } from '../props/buildings.js';
import { presents, starGeo, xmasTree } from '../props/decor.js';
import { skater } from '../props/people.js';
import { shell, skyEggs } from './shell.js';
import { GLSL_NOISE } from '../shaders.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';
import { breath } from '../fx/atmosphere.js';
import { slidingPenguin } from '../eggs/critters.js';

// ================================================================ SCENE — skating on the square
export function sceneRink() {
  reseed(111);
  const sc = shell({ fog: 0x100e2a, fogD: 0.016, moonDir: [0.5, 0.6, -0.5], moonI: 0.55, moonCol: 0x9aaaff, hemiSky: 0x343a80, hemiGround: 0x18141a, hemiI: 0.6, shadowExtent: 34,
    env: { hdr: 'winter_evening', hdrI: 0.45, top: 0x080a20, hor: 0x281e40, bot: 0x201818, blobs: [[0xffa050, 4, 14], [0xff2020, 3, 4], [0x20ff50, 3, 4], [0x3050ff, 3, 3]] }, envI: 0.7 });
  const { S, camera, ups } = sc;
  const MOON = [0.5, 0.42, -0.75];
  const skyM = sky(S, { top: 0x02030c, mid: 0x0a0c30, hor: 0x2a2050, moon: MOON, glow: 0x301a30, milky: 1.1 });
  const hFn = (x, z) => { const d = Math.hypot(x, z); return (fbm(x * 0.02, z * 0.02 + 5, 4) - 0.4) * 22 * sstep(d, 44, 70); };
  terrain(S, 320, 220, hFn);
  mountains(S, { rIn: 220, rOut: 420, height: 70, seed: 17, tint: 0.8 });
  forest(S, { count: 380, rMin: 48, rMax: 130, hFn });
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 64), cobbleMat(15, 15, { snow: 0.55, rough: 0.5, env: 1 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.03; plaza.receiveShadow = true; S.add(plaza);
  const RW = 13, RD = 7, RC = 3.5;   // rink half-size and corner radius
  const ice = new Reflector(new THREE.PlaneGeometry(2 * RW, 2 * RD), {
    textureWidth: 1024, textureHeight: 576, clipBias: 0.003, color: 0xffffff,
    shader: {
      name: 'RinkIce', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uHalf: { value: new THREE.Vector3(RW, RD, RC) } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main(){ vUv=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform vec3 uHalf; varying vec4 vUv; varying vec3 vW;
        ${GLSL_NOISE}
        void main(){
          vec2 p = vW.xz; vec2 q = abs(p) - uHalf.xy + uHalf.z; float sd = length(max(q,0.)) + min(max(q.x,q.y),0.) - uHalf.z;
          if(sd > 0.) discard;
          vec2 off = vec2(fbm2(p*.9)-.5, fbm2(p*.9+7.3)-.5)*.02;
          vec4 uv = vUv; uv.xy += off*uv.w; float b = .003*uv.w;
          vec3 rf = texture2DProj(tDiffuse,uv).rgb*.4 + texture2DProj(tDiffuse,uv+vec4(b,0,0,0)).rgb*.15 + texture2DProj(tDiffuse,uv-vec4(b,0,0,0)).rgb*.15 + texture2DProj(tDiffuse,uv+vec4(0,b*2.,0,0)).rgb*.15 + texture2DProj(tDiffuse,uv-vec4(0,b*2.,0,0)).rgb*.15;
          float sc = 0.;
          for(int i=0;i<3;i++){ float fi=float(i); vec2 c = vec2(sin(fi*2.1)*4., cos(fi*1.3)*2.); float r = length((p-c)*vec2(.55+fi*.1,1.))*2.2 + fbm2(p*.25+fi)*3.;
            sc += (1.-smoothstep(0.,.05,abs(fract(r)-.5)))*smoothstep(.45,.7,n2(p*.6+fi*9.)); }
          float edge = smoothstep(-1.2,0.,sd);
          vec3 base = vec3(.05,.07,.1) + vec3(.4,.45,.55)*(sc*.12 + edge*.25 + .05*n2(p*3.));
          gl_FragColor = vec4(base + rf*.85, 1.);
        }`
    }
  });
  ice.rotation.x = -Math.PI / 2; ice.position.y = 0.06; S.add(ice);
  // boards: rounded-rectangle outline of short panels
  const outline = [];
  for (let i = 0; i < 96; i++) {
    const t = i / 96 * Math.PI * 2, cx = Math.cos(t), cz = Math.sin(t);
    const k = Math.pow(Math.pow(Math.abs(cx), 6) + Math.pow(Math.abs(cz), 6), 1 / 6);
    outline.push(new V3(cx / k * (RW + 0.15), 0, cz / k * (RD + 0.15)));
  }
  const panels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.0, 0.08), new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.4 }), outline.length);
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0xa01414, roughness: 0.4 }), outline.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), topPts = [];
  outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length], mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b) + 0.02; q.setFromAxisAngle(new V3(0, 1, 0), -Math.atan2(b.z - a.z, b.x - a.x));
    m4.compose(new V3(mid.x, 0.55, mid.z), q, new V3(len, 1, 1)); panels.setMatrixAt(i, m4); m4.compose(new V3(mid.x, 1.08, mid.z), q, new V3(len, 1, 1)); caps.setMatrixAt(i, m4); topPts.push(new V3(a.x, 1.16, a.z)); });
  panels.castShadow = panels.receiveShadow = true; S.add(panels, caps);
  bulbs(S, topPts.flatMap((p, i) => { const n2 = topPts[(i + 1) % topPts.length]; return [p, p.clone().lerp(n2, 0.5)]; }), { colors: PAL.multi, size: 0.04, intensity: 5, mode: 1, speed: 0.7 });
  // canopy of lights over the ice from eight posts
  const posts = [];
  for (const [x, z] of [[-RW, -RD], [0, -RD - 0.6], [RW, -RD], [RW + 0.6, 0], [RW, RD], [0, RD + 0.6], [-RW, RD], [-RW - 0.6, 0]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 10), MAT.metal); p.position.set(x * 1.03, 3, z * 1.05); p.castShadow = true; S.add(p);
    const st = new THREE.Mesh(starGeo(0.35, 0.15), MAT.star); st.position.set(x * 1.03, 6.35, z * 1.05); S.add(st); glow(S, st.position, 0xffc070, 2, 0.4);
    posts.push(new V3(x * 1.03, 5.9, z * 1.05));
  }
  for (let i = 0; i < 4; i++) lightString(S, [posts[i], posts[i + 4]], { perSeg: 60, sag: 1.6, colors: i % 2 ? PAL.warm : PAL.multi, size: 0.05, intensity: 5.5, random: true });
  for (let i = 0; i < 8; i++) lightString(S, [posts[i], posts[(i + 1) % 8]], { perSeg: 26, sag: 0.7, colors: PAL.gold, size: 0.045, intensity: 5 });
  for (let i = 0; i < 4; i++) { const L = new THREE.PointLight(0xffc080, 12, 0, 2); L.position.set((i % 2 ? 1 : -1) * 6, 4.2, (i < 2 ? -1 : 1) * 3); S.add(L); }
  // skaters gliding in loops
  const coats = [0xa01414, 0x1a3a7a, 0x1d5a34, 0xd8a020, 0x6a2a8a, 0xe8e2d8, 0x2a2a30, 0xc04a1a, 0x1a6a8a, 0x8a1a4a];
  const sk = [];
  for (let i = 0; i < 14; i++) {
    const kid = R() < 0.18, girl = R() < 0.5;
    const s2 = skater(S, { coat: pick(coats), hat: pick(coats), scarf: pick([0xc01010, 0xf0e8d8, 0x108030, 0xe0a020, 0x1a3a7a]), trousers: pick([0x1a1a24, 0x2a2a3a, 0x3a2a20, 0x14182a]),
      long: girl && R() < 0.6, ponytail: girl && R() < 0.5, scale: kid ? rr(0.66, 0.74) : rr(0.93, 1.04) });
    breath(s2.head, ups, { every: rr(2.8, 4.2) });
    sk.push({ ...s2, a: rr(8.5, 11), b: rr(3.6, 5.2), th: R() * Math.PI * 2, v: rr(0.7, 1.05) * (R() < 0.85 ? 1 : -1) * (kid ? 0.85 : 1), ph: R() * 6, style: R() < 0.16 ? 2 : R() < 0.3 ? 1 : 0 });
  }
  ups.push((t, dt) => {
    for (const s2 of sk) {
      s2.th += s2.v / ((s2.a + s2.b) / 2) * dt;
      const x = Math.cos(s2.th) * s2.a, z = Math.sin(s2.th) * s2.b, dx = -Math.sin(s2.th) * s2.a * Math.sign(s2.v), dz = Math.cos(s2.th) * s2.b * Math.sign(s2.v);
      s2.g.position.set(x, 0.02, z); s2.g.rotation.y = Math.atan2(dx, dz);
      s2.skate(t * Math.abs(s2.v) * 2.5 + s2.ph, s2.style, 0.05 * Math.sign(s2.v), t);
    }
  });
  // square: houses, lamps, tree, a hot-chocolate stall, benches
  for (let i = 0; i < 14; i++) {
    if (i === 3 || i === 10) continue;
    const a = i / 14 * Math.PI * 2 + 0.1, rad = 34 + rr(-1, 1.5);
    house(S, { x: Math.sin(a) * rad, z: Math.cos(a) * rad, rotY: a + Math.PI, w: rr(5.5, 7.5), d: 7, h: rr(6, 9.5), roofH: rr(2.6, 3.6), wall: pick(HOUSE_COLS), ups, colors: i % 3 ? PAL.warm : PAL.multi, lightMode: i % 5 === 2 ? 1 : 0 });
  }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; streetLamp(S, Math.cos(a) * 19, Math.sin(a) * 13, { rotY: -a, ups, light: i % 2 === 0, intensity: 14 }); }
  xmasTree(S, { x: -22, z: 0, height: 10, radius: 3.4, snow: 0.35, nBulbs: 1200, nOrn: 180, colors: PAL.multi, bulbSize: 0.06, bulbI: 5, ups, lights: 2, lightI: 30, seed: 112 });
  presents(S, -22, 0, 10, 4, 0.03);
  marketStall(S, 18, 9.5, -2.2); marketStall(S, 20, -8, -0.9);
  for (const [x, z, ry] of [[8, 10.2, 0], [-8, 10.2, 0], [8, -10.2, Math.PI], [-8, -10.2, Math.PI]]) {
    const bn = new THREE.Group(); bn.position.set(x, 0, z); bn.rotation.y = ry; S.add(bn);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 0.45), MAT.planks); seat.position.y = 0.45; seat.castShadow = true; bn.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 0.06), MAT.planks); back.position.set(0, 0.75, 0.22); bn.add(back);
    for (const s2 of [-0.9, 0.9]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), MAT.metal); l.position.set(s2, 0.22, 0); bn.add(l); }
    const sn = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.07, 0.4, 2, 0.03), MAT.snow); sn.position.y = 0.52; bn.add(sn);
  }
  snowman(S, 15, 0, -2, -1.4);
  slidingPenguin(S, ups, { a: new V3(-RW + 0.6, 0.06, -5.5), c: new V3(-1, 0.06, -1.2), b: new V3(RW - 1, 0.06, 5.6), y: 0.06, chance: 0.4 });
  fireworks(S, ups, { center: new V3(-60, 10, -260), spread: new V3(70, 10, 20), height: [50, 80], radius: [12, 20], every: [8, 16], slots: 3, sound: 0.25, size: 0.6 });
  snowfall(S, { center: new V3(0, 9, 0), box: new V3(64, 26, 64), speed: 0.75, count: 6500 });
  skyEggs(sc, skyM, MOON);
  hideGnome(S, ups, [[10, 0.03, 9.2, 0.4], [-8.5, 0.03, -9.1, 2.6], [15.2, 0.03, 2.2, 1.2], [3, 0.03, 9.4, 0.3]], 1.6);
  return { title: 'Skating on the Square', ground: hFn, S, camera, ups, exposure: 0.95, bloom: [0.42, 0.35, 1.0], dof: 0.3,
    amb: { wind: 0.25, bells: 0.6 },
    orbit: { target: new V3(0, 1.4, 0), radius: [17, 23], height: [3.0, 6.0], angle: [0.25, 1.35], pan: [4, 0.6, 2] } };
}
