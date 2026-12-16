import * as THREE from 'three';
import { Col, U } from './core.js';
import { fogMat, injectWorldPos } from './shaders.js';
import { TEX } from './textures.js';

// ---------------------------------------------------------------- materials
// cobbles with snow lying in world-space noise patches (settles in the joints first) and large-scale tone variation
export function cobbleMat(rx, ry, { snow = 0.55, rough = 0.42, env = 1.3 } = {}) {
  const map = TEX.cobble.clone(); map.repeat.set(rx, ry); map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, roughness: rough, envMapIntensity: env });
  m.onBeforeCompile = sh => {
    injectWorldPos(sh); sh.uniforms.uSnow = { value: snow };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 wq = vPW.xz;
      float lum = dot(diffuseColor.rgb, vec3(.333));
      float joint = 1. - smoothstep(.012, .03, lum);
      diffuseColor.rgb *= mix(.7, 1.3, fbm2(wq * .15)) * mix(vec3(1.06, 1., .93), vec3(.94, 1., 1.06), n2(wq * .5 + 7.));
      float sm = fbm2(wq * .38 + 3.1) * .8 + n2(wq * 4.3) * .2 + joint * .22;
      float snowAmt = smoothstep(uSnow - .07, uSnow + .07, sm);
      snowAmt = max(snowAmt, joint * smoothstep(uSnow - .25, uSnow, sm) * .85);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .9) * (.92 + .16 * n2(wq * 9.)), snowAmt);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = mix(roughnessFactor, .85, snowAmt);');
  };
  return m;
}
export const MAT = {};
MAT.snow = new THREE.MeshStandardMaterial({ color: 0xdfe8f6, roughness: 0.8, bumpMap: TEX.noise, bumpScale: 0.8 });
MAT.snow.onBeforeCompile = s => {
  injectWorldPos(s);
  s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec2 g = vPW.xz*42.; vec2 id = floor(g); vec2 f = fract(g)-.5; float r = h12(id);
    vec2 o = vec2(h12(id+7.1), h12(id+3.3))-.5;
    float d = length(f-o*.6);
    vec3 V = normalize(cameraPosition - vPW);
    float tw = pow(max(0., sin(dot(V, vec3(r*60., h12(id+1.3)*60., 23.)) + uTime*(.5+r))), 30.);
    float dist = length(cameraPosition - vPW);
    totalEmissiveRadiance += vec3(.85,.92,1.)*step(.965, r)*smoothstep(.16,.0,d)*tw*8.*smoothstep(28.,3.,dist);
    diffuseColor.rgb *= .93 + .07*n2(vPW.xz*.35);
  }`);
  // moonlit snow under slowly drifting cloud shadows
  s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float cl = fbm2(vPW.xz*.012 + vec2(uTime*.010, uTime*.004));
    reflectedLight.directDiffuse *= mix(1., .5 + .5*smoothstep(.38, .62, cl), .7); }`);
};
MAT.pine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, bumpMap: TEX.needle, bumpScale: 1.2 });
MAT.pine.onBeforeCompile = s => {
  injectWorldPos(s);
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float nz = h13(floor(vPW*30.));
    float lum = dot(diffuseColor.rgb, vec3(.33));
    float nd = texture2D(bumpMap, vBumpMapUv).r;
    diffuseColor.rgb *= mix((.7 + .5*nz)*(.45+.9*nd), (.94 + .1*nz)*(.85+.25*nd), smoothstep(.3,.6,lum));
    if(!gl_FrontFacing) diffuseColor.rgb = vec3(.01,.026,.016)*(.6+.8*nz);`);
};
MAT.bark = new THREE.MeshStandardMaterial({ map: TEX.log, color: 0x6b4a35, roughness: 0.95 });
MAT.log = new THREE.MeshStandardMaterial({ map: TEX.log, color: 0xb07a52, roughness: 0.85, bumpMap: TEX.log, bumpScale: 2 });
MAT.planks = new THREE.MeshStandardMaterial({ map: TEX.planks, roughness: 0.8, color: 0xc89a78 });
MAT.boards = new THREE.MeshStandardMaterial({ map: TEX.boards, roughness: 0.8, color: 0xd0a080 });
MAT.darkWood = new THREE.MeshStandardMaterial({ map: TEX.planks, color: 0x5a3a28, roughness: 0.6 });
MAT.stone = new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.9, bumpMap: TEX.stone, bumpScale: 3 });
MAT.brick = new THREE.MeshStandardMaterial({ map: TEX.brick, roughness: 0.9, bumpMap: TEX.brick, bumpScale: 3 });
MAT.shingle = new THREE.MeshStandardMaterial({ map: TEX.shingle, roughness: 0.75, color: 0x9a8a88 });
MAT.metal = new THREE.MeshStandardMaterial({ color: 0x15161b, metalness: 0.8, roughness: 0.38 });
MAT.wire = new THREE.MeshStandardMaterial({ color: 0x0c120c, roughness: 0.6 });
MAT.trim = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.6 });
MAT.lampGlass = new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffa040, emissiveIntensity: 2.6, roughness: 0.3 });
MAT.ice = new THREE.MeshStandardMaterial({ color: 0xcfe6ff, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.8, envMapIntensity: 3 });
MAT.ice.onBeforeCompile = s => {
  injectWorldPos(s);
  s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 q = vPW*55.; vec3 id = floor(q); float r = h13(id);
    vec3 V = normalize(cameraPosition - vPW);
    float tw = pow(max(0., sin(dot(V, vec3(r*80., h13(id+2.1)*80., 31.)))), 40.);
    totalEmissiveRadiance += vec3(.9,.95,1.)*step(.9, r)*tw*6.; }`);
};
MAT.greenery = new THREE.MeshStandardMaterial({ color: 0x0e3a1c, roughness: 0.85 });
MAT.greenery.onBeforeCompile = s => {
  injectWorldPos(s);
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb *= .6 + .8*h13(floor(vPW*40.));`);
};
MAT.darkGlass = new THREE.MeshStandardMaterial({ color: 0x0a1020, roughness: 0.05, metalness: 0.5 });
MAT.red = new THREE.MeshPhysicalMaterial({ color: 0x8a0d10, roughness: 0.7, sheen: 1, sheenColor: new Col(0xff6060), sheenRoughness: 0.5 });
MAT.white = new THREE.MeshPhysicalMaterial({ color: 0xf4f0ea, roughness: 0.9, sheen: 1, sheenColor: new Col(0xffffff) });
MAT.gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.25 });
export const wallMats = {};
export function wallMat(hex) {
  if (!wallMats[hex]) wallMats[hex] = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: hex, roughness: 0.85 });
  return wallMats[hex];
}

// window glow shader (shared)
MAT.window = fogMat({
  uniforms: { uTime: U.time, uI: { value: 1.5 }, uSeed: { value: -1 } },
  vertexShader: `varying vec2 vUv; varying vec3 vSeed;
  #include <fog_pars_vertex>
  void main(){ vUv=uv; vSeed=modelMatrix[3].xyz; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader: `uniform float uTime; uniform float uI; uniform float uSeed; varying vec2 vUv; varying vec3 vSeed;
  #include <fog_pars_fragment>
  float hs(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  void main(){
    float s = uSeed >= 0. ? uSeed : hs(floor(vSeed*3.1)+.5);   // windows on moving things need a fixed seed
    vec3 warm = mix(vec3(1.,.5,.17), vec3(1.,.36,.1), s);
    float fl = s>.55 ? .12*sin(uTime*(7.+s*5.)+s*30.)*sin(uTime*(3.1+s*2.)) + .06*sin(uTime*17.+s*9.) : 0.;
    vec2 uv=vUv;
    float glow = .45 + .55*smoothstep(1.2,.0,uv.y);
    float lamp = exp(-length((uv-vec2(.3+.4*s,.3))*vec2(1.6,1.))*3.)*1.3;
    vec3 col = warm*(glow+lamp)*(1.+fl);
    float cw = .15 + .08*s;
    float cur = smoothstep(cw, cw-.025, uv.x) + smoothstep(1.-cw, 1.-cw+.025, uv.x);
    vec3 cc = mix(vec3(.55,.04,.03), vec3(.85,.7,.45), step(.5, fract(s*7.)));
    if(fract(s*13.)>.7) cc = vec3(.05,.25,.12);
    col = mix(col, cc*warm*1.4*(.7+.3*sin(uv.x*95.)), clamp(cur,0.,1.)*.92);
    if(fract(s*29.)>.9){   // now and then a cat sits in the window
      float body = length((uv-vec2(.58,.12))/vec2(.15,.12))-1.;
      float head = length((uv-vec2(.6,.3))/vec2(.08,.065))-1.;
      float e1 = length((uv-vec2(.55,.365))/vec2(.022,.04))-1., e2 = length((uv-vec2(.65,.365))/vec2(.022,.04))-1.;
      float tl = abs(length((uv-vec2(.8,.2))*vec2(1.,.8))-.1)-.016; tl = max(tl, -(uv.x-.73)); tl = max(tl, uv.y-.22);
      float m = step(min(min(body,head),min(min(e1,e2),tl)), 0.);
      col = mix(col, col*.05, m);
    }
    gl_FragColor = vec4(col*uI,1.);
    #include <fog_fragment>
  }`
});

// a window with its own fixed look, for windows that move (the train): the default seeds each window by its position
export function windowMat(seed) {
  const m = MAT.window.clone(); m.uniforms.uTime = U.time; m.uniforms.uSeed.value = seed % 1; return m;
}

// twinkling bulbs
export const bulbMats = {};
export function bulbMat(intensity = 4, mode = 0, speed = 1) {
  const k = intensity + '|' + mode + '|' + speed;
  if (bulbMats[k]) return bulbMats[k];
  return bulbMats[k] = fogMat({
    uniforms: { uTime: U.time, uParty: U.party, uI: { value: intensity * 0.42 }, uMode: { value: mode }, uSpeed: { value: speed } },
    vertexShader: `attribute float aPhase; attribute float aSeq;
    uniform float uTime; uniform float uMode; uniform float uSpeed; uniform float uParty;
    varying vec3 vCol; varying float vI; varying vec3 vN; varying vec3 vV;
    #include <fog_pars_vertex>
    void main(){
      vec4 wp = modelMatrix*instanceMatrix*vec4(position,1.);
      vec4 mvPosition = viewMatrix*wp;
      vN = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      vV = normalize(cameraPosition-wp.xyz);
      vCol = instanceColor;
      float t = uTime*uSpeed;
      float I = .72 + .28*sin(t*1.9+aPhase*6.283) + pow(.5+.5*sin(t*.71+aPhase*37.),24.)*1.8;
      if(uMode>.5 && uMode<1.5) I = .22 + 1.3*pow(.5+.5*sin(aSeq*60.-t*2.6),4.);
      else if(uMode>1.5 && uMode<2.5) I = .55 + .55*(.5+.5*sin(t*.9+aPhase*6.283));
      else if(uMode>2.5) I = .9 + .1*sin(t*3.+aPhase*9.);
      if(uParty > .001){ float fl = .15 + 1.9*step(.5, fract(uTime*1.6 + aPhase*3. + aSeq*4.));
        vec3 rb = .5 + .5*cos(6.283*(uTime*.35 + aSeq*2. + aPhase + vec3(0.,.33,.67)));
        I = mix(I, fl, uParty); vCol = mix(vCol, rb*1.3, uParty*.75); }
      vI = I;
      gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `uniform float uI; varying vec3 vCol; varying float vI; varying vec3 vN; varying vec3 vV;
    #include <fog_pars_fragment>
    void main(){
      float f = clamp(dot(normalize(vN),normalize(vV)),0.,1.);
      vec3 c = vCol*(.45+.8*f) + vec3(1.,.85,.7)*pow(f,6.)*.22;
      gl_FragColor = vec4(c*vI*uI,1.);
      #include <fog_fragment>
    }`
  });
}

// ---------------------------------------------------------------- settling snow
// Upward-facing surfaces gather patchy snow as U.settle rises (0 indoors, creeping up over an outdoor visit).
export function settleSnow(...mats) {
  for (const mat of mats) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      if (prev) prev.call(mat, s, r);
      if (!s.fragmentShader.includes('varying vec3 vPW')) injectWorldPos(s);
      s.uniforms.uSettle = U.settle;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSettle;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(uSettle > .001){
          vec3 wN = normal*mat3(viewMatrix);
          float up = smoothstep(.4,.85,wN.y);
          float n = n2(vPW.xz*2.7)*.55 + n2(vPW.xz*9.3 + 3.)*.45;
          float thr = 1.25 - uSettle*1.1;
          float k = up*smoothstep(thr, thr+.18, n+.1);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.9,1.), k*.92);
        }`);
    };
    const key = prev ? prev.toString() : '';
    mat.customProgramCacheKey = () => 'settle|' + mat.type + '|' + key;
  }
}
settleSnow(MAT.bark, MAT.shingle, MAT.pine, MAT.planks, MAT.darkWood, MAT.stone, MAT.metal, MAT.boards, MAT.log, MAT.brick, MAT.trim);
