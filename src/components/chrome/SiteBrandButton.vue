<script setup>
import { computed } from 'vue'
import { useUiMessages } from '../../i18n/useUiMessages.js'
import { getGlassSurfaceStyle } from './chromeLayout.js'

const props = defineProps({
  href: {
    type: String,
    required: true
  },
  markSrc: {
    type: String,
    required: true
  },
  layoutStyle: {
    type: Object,
    default: null
  },
  markOpacity: {
    type: Number,
    default: 1
  },
  glassVisible: {
    type: Boolean,
    default: true
  },
  glassSurface: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['brand-select'])
const ui = useUiMessages()
const glassStyle = computed(() => getGlassSurfaceStyle(props.glassSurface))
</script>

<template>
  <div
    class="brand-glass"
    :class="{ 'brand-glass--visible': glassVisible }"
    :style="[layoutStyle, glassStyle]"
    aria-hidden="true"
  />

  <a
    class="brand-home"
    :class="{ 'brand-home--ready': markOpacity > 0.02 }"
    :style="[
      layoutStyle,
      { '--brand-mark-opacity': String(markOpacity) }
    ]"
    :href="href"
    target="_self"
    :tabindex="markOpacity > 0.02 ? 0 : -1"
    :aria-hidden="markOpacity > 0.02 ? undefined : true"
    :aria-label="ui.brandHomeLabel"
    data-site-brand
    @click="emit('brand-select', $event)"
  >
    <img
      class="brand-home__mark"
      :src="markSrc"
      :alt="ui.brandAlt"
      aria-hidden="true"
      decoding="async"
    />
  </a>
</template>

<style scoped>
.brand-home {
  position: fixed;
  z-index: 40;
  display: block;
  border-radius: 10px;
  opacity: var(--chrome-transition-opacity, 1);
  pointer-events: none;
  transition: opacity 180ms ease;
}

.brand-home--ready {
  pointer-events: auto;
}

.brand-home:focus-visible {
  outline: 2px solid #b8d8ff;
  outline-offset: 4px;
}

.brand-home__mark {
  position: absolute;
  top: var(--brand-padding, 8px);
  left: var(--brand-padding, 8px);
  width: var(--brand-logo-size, 38px);
  height: var(--brand-logo-size, 38px);
  object-fit: contain;
  opacity: calc(
    var(--chrome-transition-opacity, 1) * var(--brand-mark-opacity, 1)
  );
  transform: scale(1.24);
  transform-origin: center;
  user-select: none;
  transition: opacity 180ms ease;
}

.brand-glass {
  display: none;
}

@media (max-width: 680px) {
  .brand-glass {
    position: fixed;
    z-index: 2;
    display: block;
    border: var(--chrome-glass-border);
    border-radius: 16px;
    background: var(--chrome-glass-background);
    box-shadow: var(--chrome-glass-box-shadow);
    backdrop-filter: var(--chrome-glass-backdrop-filter);
    -webkit-backdrop-filter: var(--chrome-glass-webkit-backdrop-filter);
    opacity: 0;
    pointer-events: none;
    transition: opacity 220ms ease;
  }

  .brand-glass--visible {
    opacity: var(--chrome-transition-opacity, 1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .brand-home,
  .brand-home__mark,
  .brand-glass {
    transition: none;
  }
}
</style>
