import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { U, V3, sstep } from '../core.js';
import { carolers, hideGnome } from '../eggs.js';
import { flicker, glow } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { snowman } from '../props/animals.js';
import { groundTrack, lantern, prism, slab, snowDrift } from '../props/buildings.js';
import { starGeo, xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { GLSL_NOISE, fogMat } from '../shaders.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, reseed } from '../util/random.js';

// ================================================================ SCENE — midnight at the church
export function stainedGlassMat(kind = 0, aspect = 2.6) {
  return fogMat({
    uniforms: { uTime: U.time, uI: { value: 2.4 }, uKind: { value: kind }, uSeed: { value: R() * 10 }, uAsp: { value: aspect } },
    vertexShader: `varying vec2 vUv;
    #include <fog_pars_vertex>
    void main(){ vUv=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
    fragmentShader: `uniform float uTime, uI, uKind, uSeed, uAsp; varying vec2 vUv;
    #include <fog_pars_fragment>
    ${GLSL_NOISE}
    vec3 pal(float h){ h=fract(h); return h<.22? vec3(.85,.04,.04) : h<.42? vec3(.05,.14,.95) : h<.56? vec3(1.,.62,.08) : h<.72? vec3(.04,.62,.16) : h<.86? vec3(.55,.08,.75) : vec3(.1,.55,.95); }
    void main(){
      vec2 p; float frame = 0.;
      if(uKind < .5){
        vec2 q = vec2(vUv.x-.5, vUv.y*uAsp); float top = uAsp-.5;
        if(q.y > top && length(vec2(q.x, q.y-top)) > .5) discard;
        float e = q.y > top ? .5-length(vec2(q.x,q.y-top)) : .5-abs(q.x); e = min(e, q.y);
        frame = 1.-smoothstep(.035,.06,e);
        p = q*vec2(4.5,3.6) + uSeed;
      } else {
        vec2 q = vUv-.5; float r = length(q)*2.; if(r > 1.) discard;
        float a = atan(q.y,q.x)/6.2832+.5;
        frame = 1.-smoothstep(.03,.06,1.-r);
        frame = max(frame, 1.-smoothstep(.0,.03,abs(fract(a*12.)-.5)*r*.9)*step(.25,r));
        frame = max(frame, 1.-smoothstep(.0,.04,abs(r-.25)));
        p = vec2(a*12.*1.3, r*4.) + uSeed;
      }
      vec2 ip = floor(p), fp = fract(p); float d1 = 8., d2 = 8.; vec2 id = vec2(0.);
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j); vec2 o = vec2(h12(ip+g), h12(ip+g+17.3)); vec2 rr = g+o-fp; float d = dot(rr,rr); if(d<d1){ d2=d1; d1=d; id=ip+g; } else if(d<d2) d2=d; }
      float lead = smoothstep(.04,.1,sqrt(d2)-sqrt(d1))*(1.-frame);
      vec3 c = pal(h12(id*1.7+floor(uSeed)));
      c *= .55 + .6*n2(p*2.7+id*3.);
      float fl = .88 + .12*sin(uTime*2.1+uSeed*5.)*sin(uTime*1.3+id.x);
      gl_FragColor = vec4(c*lead*fl*uI + vec3(.02,.015,.01)*frame, 1.);
      #include <fog_fragment>
    }`
  });
}
export function sceneChurch() {
  reseed(88);
  const sc = shell({ fog: 0x0a1230, fogD: 0.011, moonDir: [-0.5, 0.6, 0.5], moonI: 0.85, moonCol: 0x9ab0ff, hemiSky: 0x2a3a80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 40, shadowCenter: new V3(0, 0, 4),
    env: { hdr: 'winter_evening', hdrI: 0.25, top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 3, 8], [0x2040ff, 3, 4], [0xff2020, 3, 4]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [-0.45, 0.35, 0.82];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.25, glow: 0x0a1a30, milky: 1.3 });
  const hFn = (x, z) => { const d = Math.hypot(x, z + 8); return (fbm(x * 0.02 + 9, z * 0.02, 4) - 0.4) * 18 * sstep(d, 30, 80) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.18; };
  terrain(S, 340, 240, hFn);
  mountains(S, { rIn: 220, rOut: 420, height: 90, seed: 13 });
  forest(S, { count: 520, rMin: 24, rMax: 140, cz: -8, hFn, avoid: (x, z) => z > -4 && z < 48 && Math.abs(x) < 6 + Math.max(0, z) * 0.9 });
  const stoneM = new THREE.MeshStandardMaterial({ map: TEX.stone.clone(), roughness: 0.92, bumpMap: TEX.stone, bumpScale: 3, color: 0xb8b0a4 }); stoneM.map.repeat.set(5, 3); stoneM.map.needsUpdate = true;
  const B = (w, h, d, x, y, z, m = stoneM) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  // nave
  B(10, 8, 20, 0, 4, -12);
  const roof = new THREE.Group(); roof.position.set(0, 8, -12); S.add(roof);
  const gab = new THREE.Mesh(prism(10, 4.6, 20), stoneM); roof.add(gab);
  const slate = new THREE.MeshStandardMaterial({ map: TEX.shingle, color: 0x6a6a78, roughness: 0.6 });
  for (const s of [-1, 1]) { slab(roof, new V3(0, 4.85, 0), new V3(s * 5.7, -0.35, 0), 20.8, 0.2, slate); slab(roof, new V3(0, 4.9, 0), new V3(s * 5.6, -0.25, 0), 20.6, 0.36, MAT.snow, 0.26); }
  // side windows with stained glass and coloured light pools on the snow
  const pools = [0x2040ff, 0xff2a10, 0xffa020, 0x20d040, 0x9030ff];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -4 - i * 3.6;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.4), stainedGlassMat(0, 3.4 / 1.3)); w.position.set(s * 5.02, 4.2, z); w.rotation.y = s * Math.PI / 2; S.add(w);
    B(0.3, 0.12, 1.6, s * 5.1, 2.45, z); const ss = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.08, 1.5, 2, 0.03), MAT.snow); ss.position.set(s * 5.12, 2.54, z); S.add(ss);
    if (i % 2 === 0) { const L = new THREE.PointLight(pools[(i + (s > 0 ? 2 : 0)) % pools.length], 9, 14, 1.6); L.position.set(s * 6.2, 3.6, z); S.add(L); }
  }
  // tower with door, rose window and spire
  B(4.6, 16, 4.6, 0, 8, 0.3);
  B(5.0, 0.4, 5.0, 0, 16.2, 0.3, MAT.stone);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.2), new THREE.ShaderMaterial({ uniforms: { uTime: U.time }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; void main(){ vec2 q=vec2(vUv.x-.5, vUv.y*1.684); float top=1.684-.5; if(q.y>top && length(vec2(q.x,q.y-top))>.5) discard;
      float g = .55+.45*smoothstep(1.4,.0,vUv.y) ; float aisle = exp(-pow((vUv.x-.5)*5.,2.))*.5; float fl = .92+.08*sin(uTime*3.)*sin(uTime*5.3);
      gl_FragColor = vec4(vec3(1.,.55,.2)*(g+aisle)*1.6*fl, 1.); }` }));
  door.position.set(0, 1.6, 2.62); S.add(door);
  for (const s of [-1, 1]) { const dd = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.0, 0.08), MAT.darkWood); dd.position.set(s * 1.32, 1.5, 2.95); dd.rotation.y = s * 1.1; S.add(dd); }
  const dL = new THREE.PointLight(0xffa050, 16, 0, 2); dL.position.set(0, 2.2, 3.6); S.add(dL); flicker(ups, dL, 16, 0.08, 0.8);
  B(3.6, 0.2, 1.6, 0, 0.1, 3.4, MAT.stone); B(3.2, 0.2, 1.0, 0, 0.3, 3.0, MAT.stone);
  const rose = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), stainedGlassMat(1)); rose.position.set(0, 7.6, 2.62); S.add(rose);
  const rr2 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.12, 8, 48), stoneM); rr2.position.set(0, 7.6, 2.62); S.add(rr2);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.6), stainedGlassMat(0, 2.6 / 0.9)); l.position.set(s * 3.6, 4.0, -1.98); S.add(l); }
  // belfry with a lit bell
  const op = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: 0x0a0604 })); op.position.set(0, 13.4, 2.61); S.add(op);
  const bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.7], [0.12, 0.68], [0.25, 0.5], [0.3, 0.2], [0.42, 0.02], [0.45, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 24), MAT.gold); bell.position.set(0, 12.75, 2.95); S.add(bell);
  const bL = new THREE.PointLight(0xffb060, 3, 4, 2); bL.position.set(0, 13.4, 3.3); S.add(bL);
  ups.push(t => { bell.rotation.x = Math.sin(t * 0.8) * 0.2; });
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 11, 4), slate); spire.rotation.y = Math.PI / 4; spire.position.set(0, 21.9, 0.3); spire.castShadow = true; S.add(spire);
  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(3.42, 11, 4, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe8f6, roughness: 0.85, transparent: true, opacity: 0.55, alphaMap: TEX.noise })); spireSnow.rotation.y = Math.PI / 4; spireSnow.position.copy(spire.position); S.add(spireSnow);
  const star = new THREE.Mesh(starGeo(0.7, 0.3), MAT.star); star.position.set(0, 28.2, 0.3); S.add(star); glow(S, star.position, 0xffc070, 7, 0.5);
  ups.push(t => star.rotation.y = t * 0.1);
  // drifts, path lanterns, footprints, a tree by the door
  for (const s of [-1, 1]) snowDrift(S, s * 5.05, 0, -12, 18, Math.PI / 2, 0.55, 1.2);
  snowDrift(S, 0, 0, 2.6, 3, 0, 0.3, 0.6);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const z = 5.5 + i * 3.6, x = s * 2.4, y = hFn(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), MAT.darkWood); post.position.set(x, y + 0.45, z); S.add(post);
    lantern(S, new V3(x, y + 0.9, z), { scale: 2.4, light: i % 2 === 0 && s < 0, intensity: 3.2, ups });
  }
  groundTrack(S, [new V3(0.3, 0, 3.6), new V3(0.4, 0, 12), new V3(-0.3, 0, 22), new V3(0.5, 0, 34)], 0.65, TEX.footprints, hFn);
  groundTrack(S, [new V3(-0.6, 0, 4), new V3(-0.7, 0, 15), new V3(0.4, 0, 26), new V3(-0.2, 0, 36)], 0.6, TEX.footprints, hFn, { opacity: 0.45 });
  xmasTree(S, { x: 6.8, z: 4.5, y: hFn(6.8, 4.5), height: 6.5, radius: 2.3, snow: 0.6, nBulbs: 600, nOrn: 80, colors: PAL.multi, bulbSize: 0.055, ups, lights: 2, lightI: 10, seed: 81 });
  snowman(S, -6.5, hFn(-6.5, 7), 7, 0.4);
  carolers(S, -3.4, hFn(-3.4, 10.5), 10.5, 0.45, ups);
  hideGnome(S, ups, [[3.2, hFn(3.2, 7.5), 7.5, 0.3], [-2.0, hFn(-2, 13.5), 13.5, 0.2], [5.0, hFn(5, 7.2), 7.2, 0.6]], 1.5);
  snowfall(S, { center: new V3(0, 9, 4), box: new V3(60, 26, 60), speed: 0.7, count: 6000 });
  skyEggs(sc, skyM, MOON);
  return { title: 'Midnight at the Chapel', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.45, 0.35, 0.95], dof: 0.25,
    amb: { wind: 0.35, bells: 0.25, church: 1, choir: 1 },
    orbit: { target: new V3(0, 6.5, 0), radius: [25, 32], height: [2.2, 4.8], angle: [-0.65, 0.6], pan: [3, 2, 2] } };
}
