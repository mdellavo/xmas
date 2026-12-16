import { $ } from './core.js';

export const titleEl = $('title'), hintEl = $('hint');
export let titleTimer;
export function showTitle(s) { titleEl.textContent = s; titleEl.classList.add('on'); clearTimeout(titleTimer); titleTimer = setTimeout(() => titleEl.classList.remove('on'), 5500); }
