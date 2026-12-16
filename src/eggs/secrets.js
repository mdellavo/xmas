import { Music } from '../audio/music.js';
import { EGG, U } from '../core.js';
import { showTitle } from '../ui.js';

// ---------------------------------------------------------------- secret words and the Konami code
// Type a word anywhere: jingle (party lights), snow (a whiteout), hohoho (Santa right now), silent (everything holds still).
export let partyUntil = -1;
const WORDS = {
  jingle: () => { partyUntil = U.time.value + 12; showTitle('Jingle all the way!'); Music.bells(); },
  snow: () => { EGG.snowUntil = U.time.value + 14; showTitle('Let it snow'); },
  hohoho: () => { EGG.santaAt = U.time.value; showTitle('Ho ho ho!'); Music.bells(); },
  silent: () => { EGG.silentUntil = U.time.value + 9; showTitle('Silent night…'); },
};
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let typed = '', kon = [];
// returns true when the key was used by a secret and should not also trigger its usual shortcut
export function secretKey(e) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  kon = kon.concat(k).slice(-KONAMI.length);
  if (kon.join() === KONAMI.join()) { EGG.globe = !EGG.globe; kon = []; showTitle(EGG.globe ? 'Shake, shake, shake…' : 'Out of the snow globe'); return true; }
  // part-way through the code (after up up down down) the arrows stop changing scenes
  for (let n = Math.min(kon.length, KONAMI.length - 1); n >= 4; n--) if (kon.slice(-n).join() === KONAMI.slice(0, n).join()) return true;
  if (e.key.length !== 1) return false;
  typed = (typed + k).slice(-12);
  for (const w in WORDS) if (typed.endsWith(w)) { typed = ''; WORDS[w](); return true; }
  // swallow letters while a word is being typed (so the n in "snow" doesn't toggle sound)
  for (let n = 2; n <= typed.length; n++) { const tail = typed.slice(-n); for (const w in WORDS) if (w.startsWith(tail)) return true; }
  return false;
}
