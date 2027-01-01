<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { HEIGHT, loadFonts, WIDTH } from '../covers/pen.js';
import { addCover, removeCover, startPlayer } from '../lib/player.js';

const props = defineProps({ name: String, ground: String, locale: String });
const scenes = import.meta.glob(['../covers/*.js', '!../covers/pen.js'], { import: 'default' });
const canvas = ref();
const ready = ref(false);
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
  await Promise.all([loadFonts(), ...fonts]);

  return { scene, images: await Promise.all(images) };
}

onMounted(async () => {
  startPlayer();
  let parts;

  try {
    parts = await load();
  } catch {
    // The reader is offline. The logo under the canvas stays.
    return;
  }

  const element = canvas.value;

  if (!element) {
    return;
  }

  const { scene, images } = parts;
  const pen = element.getContext('2d');
  const state = scene.setup?.();

  const draw = () => {
    const scale = element.width / WIDTH;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.fillStyle = props.ground;
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    scene.draw(pen, time, { locale: props.locale, images, state, width: element.width });
    element.dataset.time = time.toFixed(2);
  };

  play = (passed) => {
    time = (time + passed) % scene.seconds;
    draw();
  };

  const size = new ResizeObserver(([{ contentRect }]) => {
    const width = Math.round(contentRect.width * Math.min(2, devicePixelRatio));

    if (width > 0 && width !== element.width) {
      element.width = width;
      element.height = Math.round((width * HEIGHT) / WIDTH);
      draw();
      ready.value = true;
    }
  });
  const sight = new IntersectionObserver(
    ([{ isIntersecting }]) => {
      if (isIntersecting) {
        addCover(play);
      } else {
        removeCover(play);
      }
    },
    // The part behind the header does not count.
    { rootMargin: '-49px 0px 0px', threshold: 0.25 },
  );
  size.observe(element);
  sight.observe(element);
  watchers.push(size, sight);
});

onBeforeUnmount(() => {
  watchers.forEach((watcher) => watcher.disconnect());
  removeCover(play);
});
</script>

<template>
  <canvas
    ref="canvas"
    class="absolute inset-0 size-full transition-opacity duration-300"
    :class="ready ? 'opacity-100' : 'opacity-0'"
    aria-hidden="true"
  />
</template>
