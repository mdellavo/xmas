import { Reflector } from 'three/addons/objects/Reflector.js';
import { Col, U } from '../core.js';
import { GLSL_NOISE } from '../shaders.js';

// ---------------------------------------------------------------- reflective water
// A planar mirror (the scene is re-rendered from below) seen through moving ripples, with Fresnel,
// a deep-water colour and distance fog. waves: ripple strength; calm: 0..1 flattens it toward a mirror.
export function reflectiveWater(S, geo, { y = 0, deep = 0x02060e, tint = 0xb8c8e0, waves = 1, fog = 0x0a1228, fogD = 0.006, res = 0.5, frozen = 0 } = {}) {
  const w = new Reflector(geo, {
    textureWidth: Math.round(innerWidth * res * 2), textureHeight: Math.round(innerHeight * res * 2), clipBias: 0.003, color: 0xffffff,
    shader: {
      name: 'Water',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uDeep: { value: new Col(deep) }, uTint: { value: new Col(tint) }, uWaves: { value: waves }, uFog: { value: new Col(fog) }, uFogD: { value: fogD }, uFrozen: { value: frozen } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main(){ vUv = textureMatrix*vec4(position,1.); vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 color, uDeep, uTint, uFog; uniform sampler2D tDiffuse; uniform float uTime, uWaves, uFogD, uFrozen; varying vec4 vUv; varying vec3 vW;
        ${GLSL_NOISE}
        void main(){
          vec2 p = vW.xz; float t = uTime*(1. - uFrozen);
          // long swells plus fine chop: the gradient bends the reflection
          vec2 g = vec2(n2(p*.35 + vec2(t*.25, t*.1)), n2(p*.35 + vec2(-t*.18, t*.22) + 7.)) - .5;
          g += (vec2(n2(p*1.7 + t*.7), n2(p*1.9 - t*.6 + 3.)) - .5)*.55;
          g += (vec2(n2(p*6.3 + t*1.4), n2(p*5.7 - t*1.2 + 9.)) - .5)*.2;
          vec3 V = normalize(cameraPosition - vW);
          float dist = length(cameraPosition - vW);
          vec4 uv = vUv; uv.xy += g*uWaves*.07*uv.w/(1. + dist*.02);
          // streak the reflections of lights vertically, as on real water
          float b = .004*uv.w*uWaves;
          vec3 rf = texture2DProj(tDiffuse, uv).rgb*.4 + texture2DProj(tDiffuse, uv + vec4(0, b*3., 0, 0)).rgb*.2 + texture2DProj(tDiffuse, uv - vec4(0, b*3., 0, 0)).rgb*.2
                  + texture2DProj(tDiffuse, uv + vec4(0, b*7., 0, 0)).rgb*.1 + texture2DProj(tDiffuse, uv - vec4(0, b*7., 0, 0)).rgb*.1;
          float fr = .12 + .88*pow(1. - max(V.y, 0.), 4.);
          vec3 col = mix(uDeep, rf*uTint, fr);
          // frozen: a frosted, cracked sheet that only half reflects
          if(uFrozen > 0.){
            float fz = smoothstep(.55, .85, fbm2(p*.3) + .3*fbm2(p*1.6));
            float cr = 1. - smoothstep(0., .012, abs(fbm2(p*.5) - .5));
            vec3 ic = vec3(.03,.06,.1) + rf*uTint*.8 + vec3(.25,.35,.45)*cr*.15;
            col = mix(col, mix(ic, vec3(.1,.12,.17) + rf*.08, fz), uFrozen);
          }
          col = mix(uFog, col, exp(-pow(dist*uFogD, 2.)*1.2));
          gl_FragColor = vec4(col, 1.);
        }`,
    },
  });
  w.material.uniforms.uTime = U.time;
  w.rotation.x = -Math.PI / 2; w.position.y = y; S.add(w);
  return w;
}
