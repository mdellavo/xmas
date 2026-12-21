import * as THREE from 'three';
import { V3 } from '../core.js';
import { constellation } from '../eggs.js';
import { santaFlyover, shootingStars } from '../fx/skyEvents.js';
import { Q } from '../quality.js';
import { renderer } from '../renderer.js';
import { makeEnv } from '../sky.js';
import { gusts, nearFlakes } from '../fx/atmosphere.js';

// ---------------------------------------------------------------- scene shell
export function shell(o) {
  const S = new THREE.Scene();
  S.fog = new THREE.FogExp2(o.fog, o.fogD);
  const camera = new THREE.PerspectiveCamera(o.fov || 45, innerWidth / innerHeight, 0.1, 2000);
  const hemi = new THREE.HemisphereLight(o.hemiSky ?? 0x3a4a80, o.hemiGround ?? 0x1a1a24, o.hemiI ?? 0.6); S.add(hemi);
  let moon = null;
  if (o.moonI) {
    moon = new THREE.DirectionalLight(o.moonCol ?? 0x9fb4ff, o.moonI);
    const md = new V3(...o.moonDir).normalize();
    moon.position.copy((o.shadowCenter || new V3()).clone().add(md.multiplyScalar(60))); moon.target.position.copy(o.shadowCenter || new V3());
    moon.castShadow = true; moon.shadow.mapSize.setScalar(Math.min(Q.shadow, renderer.capabilities.maxTextureSize));
    const sc = moon.shadow.camera, e = o.shadowExtent || 35; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 160;
    moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03; moon.shadow.radius = 3;
    S.add(moon, moon.target);
  }
  S.environment = makeEnv(o.env); S.environmentIntensity = o.envI ?? 0.5;
  return { S, camera, ups: [], moon };
}

// ---------------------------------------------------------------- shared scene bits
export function skyEggs(sc, skyMat, moonDir, { santa = 0.45, inside = false } = {}) {
  shootingStars(skyMat, sc.ups, sc.camera);
  if (santa) santaFlyover(sc.S, sc.ups, sc.camera, { moon: new V3(...moonDir), chance: santa });
  constellation(sc.S, sc.ups, sc.camera);
  if (!inside) { nearFlakes(sc.S); gusts(sc.S, sc.ups, sc.camera); }   // inside: the camera is behind glass
  sc.ups.push((t, dt, scene) => { if (scene) { scene.outdoor = true; scene.inside = inside; } });   // lets whiteouts find the outdoor scenes
}
// world-space smoke/steam from a moving emitter (CPU-simulated, small particle count)
