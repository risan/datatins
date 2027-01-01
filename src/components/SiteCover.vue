<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { HEIGHT, loadFonts, WIDTH } from '../covers/pen.js';
import { addCover, removeCover, startPlayer } from '../lib/player.js';

const props = defineProps({ name: String, ground: String, locale: String });
const scenes = import.meta.glob(['../covers/*.js', '!../covers/pen.js'], { import: 'default' });
// How much of a cover must be on the screen before it moves.
const SEEN = 0.25;
const canvas = ref();
const state = ref('loading');
const watchers = [];
let time = 0;
let play;

async function load() {
  const scene = await scenes[`../covers/${props.name}.js`]();
  const fonts = (scene.fonts ?? []).map(async ([family, url]) => {
    document.fonts.add(await new FontFace(family, `url(${url})`).load());
  });
  const images = (scene.images ?? []).map(async (url) => {
    const image = new Image();
    image.src = url;
    await image.decode();

    return image;
  });
  const [loaded] = await Promise.all([Promise.all(images), loadFonts(), ...fonts]);

  return { scene, images: loaded };
}

/** Gives up this cover only. The logo under the canvas stays. */
function stop() {
  state.value = 'failed';
  watchers.forEach((watcher) => watcher.disconnect());
  removeCover(play);
}

const guarded =
  (action) =>
  (...values) => {
    try {
      action(...values);
    } catch {
      stop();
    }
  };

const start = guarded(({ scene, images }) => {
  const element = canvas.value;

  // The reader left the page while the cover was loading.
  if (!element) {
    return;
  }

  const pen = element.getContext('2d');
  const memory = scene.setup?.();

  const draw = () => {
    const scale = element.width / WIDTH;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.fillStyle = props.ground;
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    scene.draw(pen, time, { locale: props.locale, images, state: memory, width: element.width });
    element.dataset.time = time.toFixed(2);
  };

  play = guarded((passed) => {
    time = (time + passed) % scene.seconds;
    draw();
  });

  const size = new ResizeObserver(
    guarded((entries) => {
      const width = Math.round(entries.at(-1).contentRect.width * Math.min(2, devicePixelRatio));

      if (width > 0 && (width !== element.width || state.value !== 'ready')) {
        element.width = width;
        element.height = Math.round((width * HEIGHT) / WIDTH);
        draw();
        state.value = 'ready';
      }
    }),
  );
  const sight = new IntersectionObserver(
    (entries) => {
      // Only the newest entry says where the cover is now.
      if (entries.at(-1).intersectionRatio >= SEEN) {
        addCover(play);
      } else {
        removeCover(play);
      }
    },
    // The part behind the header does not count.
    { rootMargin: '-49px 0px 0px', threshold: SEEN },
  );
  watchers.push(size, sight);
  size.observe(element);
  sight.observe(element);
});

onMounted(() => {
  startPlayer();
  load().then(start, stop);
});

onBeforeUnmount(stop);
</script>

<template>
  <canvas
    ref="canvas"
    class="absolute inset-0 size-full transition-opacity duration-300"
    :class="state === 'ready' ? 'opacity-100' : 'opacity-0'"
    :data-state="state"
    aria-hidden="true"
  />
</template>
