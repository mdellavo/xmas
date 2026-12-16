import * as THREE from 'three';
import { Music } from '../audio/music.js';
import { Col, EGG, U, V3 } from '../core.js';
import { C } from '../palette.js';
import { R, pick, rr } from '../util/random.js';

// ---------------------------------------------------------------- fireworks
export const FW_COLS = [[C(1, .25, .05), C(1, .7, .2)], [C(.1, 1, .3), C(.9, 1, .5)], [C(.2, .4, 1), C(.8, .4, 1)], [C(1, .1, .5), C(1, .6, .8)], [C(1, .75, .3), C(1, .35, .05)], [C(.7, .9, 1), C(1, 1, 1)], [C(1, .1, .05), C(.1, 1, .2)]];
export function fireworks(S, ups, { center, spread = new V3(80, 15, 30), height = [35, 60], radius = [10, 18], every = [1.5, 4], slots = 6, sound = 0, launchY = 0, light = 0, size = 0.5 } = {}) {
  const N = 150, TR = 3, M = slots, n = M * N * TR;
  const aB = new Float32Array(n), aI = new Float32Array(n), aT = new Float32Array(n), aD = new Float32Array(n * 3), aR = new Float32Array(n);
  let k = 0;
  for (let b = 0; b < M; b++) for (let i = 0; i < N; i++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = 0.75 + 0.25 * Math.cbrt(R()), rnd = R();
    for (let t = 0; t < TR; t++) { aB[k] = b; aI[k] = i; aT[k] = t; aD[k * 3] = Math.cos(a) * s * sp; aD[k * 3 + 1] = u * sp; aD[k * 3 + 2] = Math.sin(a) * s * sp; aR[k] = rnd; k++; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aB', new THREE.BufferAttribute(aB, 1)); g.setAttribute('aI', new THREE.BufferAttribute(aI, 1)); g.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  g.setAttribute('aD', new THREE.BufferAttribute(aD, 3)); g.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  const un = { uTime: U.time, uProj: U.proj, uSize: { value: size }, uOrig: { value: Array.from({ length: M }, () => new V3(0, -1e4, 0)) }, uLaunch: { value: Array.from({ length: M }, () => new V3()) },
    uStart: { value: new Array(M).fill(-100) }, uCol: { value: Array.from({ length: M }, () => new Col()) }, uCol2: { value: Array.from({ length: M }, () => new Col()) }, uRad: { value: new Array(M).fill(10) }, uType: { value: new Array(M).fill(0) } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: un,
    vertexShader: `#define M ${M}
    attribute float aB, aI, aT, aR; attribute vec3 aD;
    uniform float uTime, uProj, uSize; uniform vec3 uOrig[M], uLaunch[M], uCol[M], uCol2[M]; uniform float uStart[M], uRad[M], uType[M];
    varying vec3 vC; varying float vA;
    void main(){
      int b = int(aB + .5); float age = uTime - uStart[b]; float rise = 1.5;
      vec3 p = vec3(0., -1e4, 0.); float a = 0.; vec3 c = vec3(1.,.75,.45); float sz = 1.;
      if(age > 0. && age < rise){
        if(aI < .5){ float t = max(0., age - aT*.07)/rise; p = mix(uLaunch[b], uOrig[b], 1.-(1.-t)*(1.-t)); a = .9 - aT*.3; sz = .7; }
      } else if(age >= rise){
        float tt = age - rise - aT*.05;
        if(tt > 0.){
          float sp = uRad[b]*1.9;
          p = uOrig[b] + aD*sp*(1.-exp(-1.9*tt))/1.9 + vec3(0.,-2.4,0.)*tt*tt*.5;
          float life = tt/(2.2 + aR*.9);
          a = (1.-smoothstep(.45,1.,life))*(1.-aT*.32);
          if(uType[b] > .5) a *= .35 + .65*step(.45, fract(sin(aR*91.7 + floor(uTime*18.))*43758.5453));
          c = mix(uCol[b], uCol2[b], smoothstep(.15,.75,life));
          c = mix(vec3(1.,.95,.85), c, smoothstep(0.,.25,tt));
          if(life > 1.) a = 0.;
        }
      }
      vec4 mv = modelViewMatrix*vec4(p,1.);
      gl_PointSize = clamp(uSize*sz*uProj/max(-mv.z,1.)*(1.-aT*.2), 1.2, 14.);
      vC = c; vA = a; gl_Position = projectionMatrix*mv;
    }`,
    fragmentShader: `varying vec3 vC; varying float vA;
    void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d); if(vA*a < .003) discard; gl_FragColor = vec4(vC*a*vA*3.2, 1.); }`
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; S.add(pts);
  let L = null; if (light) { L = new THREE.PointLight(0xffffff, 0, 0, 1.4); S.add(L); }
  let next = 0, last = -1, flash = null;
  ups.push(t => {
    if (t - last > 1) next = t + rr(0.3, 2);   // a new visit: start soon
    last = t;
    if (t >= next) {
      const age = un.uStart.value.map(s => t - s); let slot = age.indexOf(Math.max(...age));
      const o = center.clone().add(new V3(rr(-1, 1) * spread.x, rr(height[0], height[1]) + rr(-1, 1) * spread.y, rr(-1, 1) * spread.z));
      un.uOrig.value[slot].copy(o); un.uLaunch.value[slot].set(o.x + rr(-4, 4), launchY, o.z + rr(-4, 4));
      const [c1, c2] = pick(FW_COLS); un.uCol.value[slot].copy(c1); un.uCol2.value[slot].copy(c2);
      un.uRad.value[slot] = rr(radius[0], radius[1]); un.uType.value[slot] = R() < 0.35 ? 1 : 0; un.uStart.value[slot] = t;
      flash = { slot, t, col: c1 };
      if (sound) Music.boom(1.5 + o.length() / 340, sound * un.uRad.value[slot] / radius[1]);
      next = t + rr(every[0], every[1]) * (R() < 0.2 ? 0.25 : 1) * (EGG.finaleUntil > t ? 0.15 : 1);   // sometimes a quick double; rapid fire for the New Year finale
    }
    if (L && flash) { const a = t - flash.t - 1.5; L.position.copy(un.uOrig.value[flash.slot]); L.color.copy(flash.col); L.intensity = a > 0 ? light * Math.exp(-a * 2.2) : 0; }
  });
  return pts;
}
