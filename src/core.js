import * as THREE from 'three';

export const DUR = 15, TR = 3;          // seconds per scene, transition length
export const V3 = THREE.Vector3, Col = THREE.Color;
export const lerp = THREE.MathUtils.lerp, sstep = THREE.MathUtils.smoothstep;
export const $ = id => document.getElementById(id);
export const U = { time: { value: 0 }, proj: { value: 800 }, gust: { value: 0.5 }, drift: { value: 0 }, party: { value: 0 } };
