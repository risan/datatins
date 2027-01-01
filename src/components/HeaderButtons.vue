<script setup>
import { computed, onMounted, ref } from 'vue';
import { icon } from '../lib/icons.js';
import { moving, startPlayer, toggleMotion } from '../lib/player.js';

const props = defineProps({ words: Object, covers: Boolean });
// "System" is no stored value and no data-theme, so the CSS media query decides.
const MODES = { system: 'monitor', light: 'sun', dark: 'moon' };
const mode = ref('system');
const motionLabel = computed(() => (moving.value ? props.words.pause : props.words.play));
const button =
  'inline-flex size-(--control-h) items-center justify-center rounded-sm text-ink-2 transition-colors hover:bg-panel hover:text-ink';

onMounted(() => {
  startPlayer();
  mode.value = document.documentElement.dataset.theme ?? 'system';
});

function nextTheme() {
  const names = Object.keys(MODES);
  mode.value = names[(names.indexOf(mode.value) + 1) % names.length];
  const system = mode.value === 'system';

  if (system) {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = mode.value;
  }

  try {
    if (system) {
      localStorage.removeItem('theme');
    } else {
      localStorage.setItem('theme', mode.value);
    }
  } catch {
    // Without storage, the theme is only for this page.
  }
}
</script>

<template>
  <button
    v-if="covers"
    type="button"
    :class="button"
    :title="motionLabel"
    :aria-label="motionLabel"
    @click="toggleMotion"
    v-html="icon(moving ? 'pause' : 'play', { size: 16 })"
  />
  <button
    type="button"
    :class="button"
    :title="words.theme[mode]"
    :aria-label="words.theme[mode]"
    @click="nextTheme"
    v-html="icon(MODES[mode], { size: 16 })"
  />
</template>
