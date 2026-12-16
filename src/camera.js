import { V3, lerp } from './core.js';
import { drift, vn } from './util/random.js';

// Free-floating camera: every parameter drifts on its own smooth noise curve
// (a fresh random path each visit), kept inside each scene's safe envelope.
export function updateCamera(sc) {
  const o = sc.orbit, t = sc.t + sc.seed, c = sc.camera;
  let F = null;
  if (o.follow) {   // ease toward the followed object rather than locking onto it
    const f = o.follow(); if (!sc._F || sc.t < 0.05) sc._F = { p: f.p.clone(), a: f.a };
    const k = Math.min(1, (sc._dt || 0.016) * 0.8); sc._F.p.lerp(f.p, k);
    let da = f.a - sc._F.a; da = Math.atan2(Math.sin(da), Math.cos(da)); sc._F.a += da * k; F = sc._F;
  }
  const OT = F ? F.p.clone().add(o.target) : o.target;
  const sp = 0.024;   // how fast the wandering evolves
  const a = lerp(o.angle[0], o.angle[1], drift(t * sp, 1)) + (F ? F.a : 0);
  const r = lerp(o.radius[0], o.radius[1], drift(t * sp * 0.8, 2));
  const h = lerp(o.height[0], o.height[1], drift(t * sp * 0.9, 3)) + (F && o.relHeight ? F.p.y : 0);
  const P = o.pan || [0, 0, 0], tg = sc._tg || (sc._tg = new V3());
  tg.set(OT.x + (drift(t * sp * 0.7, 4) - 0.5) * 2 * P[0],
         OT.y + (drift(t * sp * 0.75, 5) - 0.5) * 2 * P[1],
         OT.z + (drift(t * sp * 0.65, 6) - 0.5) * 2 * P[2]);
  // the camera trucks along with roughly half of the pan, the rest is a look-around
  const x = lerp(OT.x, tg.x, 0.5) + Math.sin(a) * r, z = lerp(OT.z, tg.z, 0.5) + Math.cos(a) * r;
  let y = h + (drift(t * 0.05, 7) - 0.5) * 0.08; if (sc.ground) y = Math.max(y, sc.ground(x, z) + 1.4);
  c.position.set(x, y, z);
  // a little handheld breathing on top of the slow drift
  c.lookAt(tg.x + (vn(t * 0.08 + 9) - 0.5) * 0.06, tg.y + (vn(t * 0.07 + 19) - 0.5) * 0.04, tg.z);
  c.rotateZ((drift(t * sp * 0.7, 8) - 0.5) * 0.016);
  // slow zoom in and out
  if (sc.fov0 === undefined) sc.fov0 = c.fov;
  c.fov = sc.fov0 * (1.04 - 0.14 * drift(t * sp * 0.7, 10)); c.updateProjectionMatrix();
  sc.focus = c.position.distanceTo(tg);
}
