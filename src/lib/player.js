// Plays the covers that are on the screen, all from one loop.
import { ref } from 'vue';

const STORAGE_KEY = 'pictures';
// A cover is slow and flat, so 30 pictures a second look the same as 60 and cost half.
const PAUSE = 1000 / 30;
const covers = new Set();
let frame = 0;
let last = 0;
let started = false;

/** True while the covers may move. */
export const moving = ref(true);

function loop(now) {
  frame = requestAnimationFrame(loop);

  if (now - last >= PAUSE - 2) {
    // After a pause the covers go on from where they were.
    const passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    covers.forEach((play) => play(passed));
  }
}

function refresh() {
  cancelAnimationFrame(frame);
  frame = 0;

  if (moving.value && covers.size > 0 && !document.hidden) {
    frame = requestAnimationFrame(loop);
  }
}

/** Starts the player with the wish of the reader: a saved pause, or a system that asks for less motion. */
export function startPlayer() {
  if (started) {
    return;
  }

  started = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let still = false;

  try {
    still = localStorage.getItem(STORAGE_KEY) === 'still';
  } catch {
    // Without storage, a pause is only for this page.
  }

  moving.value = !calm.matches && !still;
  // Only a click on the button can start the covers again.
  calm.addEventListener('change', () => {
    if (calm.matches) {
      moving.value = false;
      refresh();
    }
  });
  document.addEventListener('visibilitychange', refresh);
  refresh();
}

export function toggleMotion() {
  moving.value = !moving.value;
  refresh();

  try {
    if (moving.value) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, 'still');
    }
  } catch {
    // Same as above.
  }
}

/** `play` gets the seconds since the picture before. */
export function addCover(play) {
  covers.add(play);
  refresh();
}

export function removeCover(play) {
  covers.delete(play);
  refresh();
}
