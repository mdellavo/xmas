import * as THREE from 'three';

export const DUR = 15, TR = 3;          // seconds per scene, transition length
export const V3 = THREE.Vector3, Col = THREE.Color;
export const lerp = THREE.MathUtils.lerp, sstep = THREE.MathUtils.smoothstep;
export const $ = id => document.getElementById(id);
export const U = { time: { value: 0 }, proj: { value: 800 }, gust: { value: 0.5 }, drift: { value: 0 }, party: { value: 0 } };
// extra shared uniforms: whiteout (0..1 heavy-snow weather), snowT (snow clock that can freeze), globe (snow-globe view)
U.whiteout = { value: 0 }; U.snowT = { value: 0 }; U.globe = { value: 0 };
// per-render uniforms set for whichever scene is being drawn: settled snow (0..1), dusk light (0..1), dawn colours (0/1), wind gust burst (0..1)
U.settle = { value: 0 }; U.dusk = { value: 0 }; U.dawn = { value: 0 }; U.burst = { value: 0 };

// easter-egg triggers shared between modules (times are in U.time seconds)
export const EGG = { santaAt: -1, snowUntil: -1, silentUntil: -1, finaleUntil: -1, globe: false };

// calendar: ?date=12-24 (or 12-31T23:59:30) overrides today's date for testing
export const DATE = (() => {
  const q = new URLSearchParams(location.search).get('date');
  let offset = 0;
  if (q) {
    const m = /^(\d{1,2})-(\d{1,2})(?:T(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(q);
    if (m) { const n = new Date(); const d = new Date(n.getFullYear(), +m[1] - 1, +m[2], m[3] ? +m[3] : n.getHours(), m[4] ? +m[4] : n.getMinutes(), m[5] ? +m[5] : n.getSeconds()); offset = d - n; }
  }
  const now = () => new Date(Date.now() + offset);
  const d0 = now();
  return { now, xmasEve: d0.getMonth() === 11 && d0.getDate() === 24, nye: d0.getMonth() === 11 && d0.getDate() === 31 };
})();
