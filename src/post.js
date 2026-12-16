import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './core.js';
import { DofPass } from './fx/dof.js';
import { renderer } from './renderer.js';
import { GLSL_NOISE } from './shaders.js';

// ---------------------------------------------------------------- post / composition
export function makeSlot() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
  const c = new EffectComposer(renderer, rt); c.renderToScreen = false;
  if (!c.renderTarget2.depthTexture) c.renderTarget2.depthTexture = new THREE.DepthTexture(4, 4);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); c.addPass(rp);
  const dof = new DofPass(); c.addPass(dof);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.55, 0.85); c.addPass(bloom);
  c.addPass(new OutputPass());
  return { c, rp, bloom, dof };
}
export const slots = [makeSlot(), makeSlot()];
export const finalMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uTime: U.time, uFade: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D tA,tB; uniform float uMix,uTime,uFade; uniform vec2 uRes; varying vec2 vUv;
  ${GLSL_NOISE}
  vec3 samp(sampler2D t, vec2 uv){ vec2 c=uv-.5; float k=dot(c,c)*.014;
    return vec3(texture2D(t,uv-c*k).r, texture2D(t,uv).g, texture2D(t,uv+c*k).b); }
  void main(){
    vec3 col = samp(tA,vUv);
    if(uMix>0.){
      vec3 b = samp(tB,vUv);
      vec2 q = vUv*vec2(uRes.x/uRes.y,1.);
      float n = fbm2(q*2.2+uTime*.05);
      float m = smoothstep(n*.55, n*.55+.45, uMix);
      col = mix(col,b,m);
      col *= 1.+.12*sin(uMix*3.14159);
    }
    vec2 c=vUv-.5; c.x*=uRes.x/uRes.y;
    col *= mix(1., smoothstep(1.15,.25,length(c)), .55);
    col += (h12(vUv*uRes+fract(uTime*7.)*100.)-.5)*.028;
    gl_FragColor = vec4(col*uFade,1.);
  }`,
  depthTest: false, depthWrite: false
});
export const fsq = new FullScreenQuad(finalMat);

export function renderScene(sc, slot) {
  slot.rp.scene = sc.S; slot.rp.camera = sc.camera;
  slot.bloom.strength = sc.bloom[0]; slot.bloom.radius = sc.bloom[1]; slot.bloom.threshold = sc.bloom[2];
  renderer.toneMappingExposure = sc.exposure;
  slot.dof.enabled = (sc.dof || 0) > 0; slot.dof.camera = sc.camera; slot.dof.mat.uniforms.uAp.value = sc.dof || 0; slot.dof.mat.uniforms.uFocus.value = sc.focus || 10;
  if (!sc.shadowed) { renderer.shadowMap.needsUpdate = true; sc.shadowed = true; }
  slot.c.render();
  return slot.c.readBuffer.texture;
}
