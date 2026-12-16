// ---------------------------------------------------------------- scene picker
// A grid of every scene, opened with G or the button in the corner. Thumbnails are captured the
// first time each scene plays and kept in localStorage, so they are there on the next visit too.
const KEY = 'winter-lights-thumbs-v1';
let thumbs = {};
try { thumbs = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { thumbs = {}; }
export const thumbOf = title => thumbs[title];

const small = document.createElement('canvas'); small.width = 320; small.height = 180;
// copy the frame just drawn (call right after rendering, in the same frame)
export function captureThumb(title, canvas) {
  try {
    const ctx = small.getContext('2d'), w = canvas.width, h = canvas.height, a = 16 / 9;
    const sw = Math.min(w, h * a), sh = sw / a;
    ctx.drawImage(canvas, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, small.width, small.height);
    thumbs[title] = small.toDataURL('image/jpeg', 0.72);
    localStorage.setItem(KEY, JSON.stringify(thumbs));
  } catch { /* storage full or canvas unreadable: thumbnails are only a nicety */ }
  if (isOpen()) refresh();
}

let root, grid, opts, focus = 0;
export const isOpen = () => !!root && root.classList.contains('on');

export function initPicker(o) {
  opts = o;
  root = document.createElement('div'); root.id = 'picker'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Choose a scene');
  root.innerHTML = '<div class="pk-head"><span>Scenes</span><button class="pk-close" aria-label="Close">×</button></div><div class="pk-grid" role="listbox"></div><div class="pk-foot">← → ↑ ↓ to move · Enter to play · Esc to close</div>';
  grid = root.querySelector('.pk-grid');
  document.body.appendChild(root);
  root.querySelector('.pk-close').addEventListener('click', close);
  root.addEventListener('click', e => { if (e.target === root) close(); });
  const btn = document.createElement('button'); btn.id = 'pickBtn'; btn.textContent = 'Scenes'; btn.title = 'Choose a scene (G)';
  btn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
  document.body.appendChild(btn);
}

function refresh() {
  const n = opts.count(), cur = opts.current();
  grid.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const title = opts.title(i), th = title && thumbs[title];
    const card = document.createElement('button');
    card.className = 'pk-card' + (i === cur ? ' cur' : '') + (i === focus ? ' focus' : '');
    card.setAttribute('role', 'option'); card.setAttribute('aria-selected', i === cur ? 'true' : 'false');
    card.innerHTML = `<div class="pk-img"${th ? ` style="background-image:url(${th})"` : ''}>${th ? '' : '<span>❄</span>'}</div><div class="pk-t">${title || 'Scene ' + (i + 1)}</div>`;
    card.addEventListener('click', e => { e.stopPropagation(); pick(i); });
    card.addEventListener('mouseenter', () => setFocus(i, false));
    grid.appendChild(card);
  }
}
function setFocus(i, scroll = true) {
  const cards = grid.children; if (!cards.length) return;
  focus = (i + cards.length) % cards.length;
  for (let k = 0; k < cards.length; k++) cards[k].classList.toggle('focus', k === focus);
  if (scroll) cards[focus].scrollIntoView({ block: 'nearest' });
}
function pick(i) { close(); opts.onPick(i); }
export function open() { focus = opts.current(); refresh(); root.classList.add('on'); setFocus(focus); }
export function close() { root.classList.remove('on'); }
export function toggle() { isOpen() ? close() : open(); }

// keys while the picker is open; returns true when it used the key
export function pickerKey(e) {
  if (!isOpen()) { if (e.key === 'g' || e.key === 'G') { open(); return true; } return false; }
  const cols = Math.max(1, Math.floor((grid.clientWidth + 14) / ((grid.children[0]?.offsetWidth || 1) + 14)));
  if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') close();
  else if (e.key === 'ArrowRight') setFocus(focus + 1);
  else if (e.key === 'ArrowLeft') setFocus(focus - 1);
  else if (e.key === 'ArrowDown') setFocus(Math.min(focus + cols, grid.children.length - 1));
  else if (e.key === 'ArrowUp') setFocus(Math.max(focus - cols, 0));
  else if (e.key === 'Enter' || e.key === ' ') pick(focus);
  else return true;   // swallow everything else while open
  e.preventDefault();
  return true;
}
