// ---------------------------------------------------------------- rendering quality
// ?quality=high  — native resolution, never dropping below 1×, 8× MSAA, sharper shadows, smoother bokeh
// ?quality=ultra — as high, plus supersampling (rendered at up to 2× the screen's resolution and scaled down);
//                  meant for a fast GPU, screenshots and recordings
// Anything else keeps the default, which trades some sharpness for a smooth frame rate on laptops and phones.
const asked = new URLSearchParams(location.search).get('quality');
export const QUALITY = asked === 'high' || asked === 'ultra' ? asked : 'normal';
const dpr = window.devicePixelRatio || 1;
// keep the drawing buffer within about 33 megapixels (an 8K frame), whatever the screen
const pxCap = Math.sqrt(33e6 / Math.max(1, screen.width * screen.height));
const presets = {
  normal: { maxPR: Math.min(dpr, 1.5), startPR: Math.min(dpr, 1.25), minPR: 0.6, msaa: 4, shadow: 2048, lampShadow: 512, dof: 64 },
  high: { maxPR: Math.min(dpr, 3, pxCap), startPR: Math.min(dpr, 3, pxCap), minPR: Math.min(dpr, 1), msaa: 8, shadow: 4096, lampShadow: 1024, dof: 96 },
  ultra: { maxPR: Math.min(dpr * 2, 4, pxCap), startPR: Math.min(dpr * 2, 4, pxCap), minPR: Math.min(dpr * 2, 4, pxCap), msaa: 8, shadow: 4096, lampShadow: 2048, dof: 128 },
};
export const Q = presets[QUALITY];
