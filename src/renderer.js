import * as THREE from 'three';
import { Q } from './quality.js';

// ---------------------------------------------------------------- renderer
export const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement);
export const maxAniso = renderer.capabilities.getMaxAnisotropy();
export const MAXPR = Q.maxPR, MINPR = Math.min(Q.minPR, Q.maxPR);
export let PR = Q.startPR;
export function setPR(v) { PR = v; }
