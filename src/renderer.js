import * as THREE from 'three';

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
export const MAXPR = Math.min(window.devicePixelRatio || 1, 1.5);
export let PR = Math.min(MAXPR, 1.25);
export function setPR(v) { PR = v; }
