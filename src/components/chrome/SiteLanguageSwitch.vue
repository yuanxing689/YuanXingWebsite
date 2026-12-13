<script setup>
import { computed, ref, toValue } from 'vue'
import { getGlassSurfaceStyle, toCssLength } from './chromeLayout.js'
import { useLanguageSwitch } from '../../i18n/useLanguageSwitch.js'
import {
  getEntrySessionStorage,
  markEntrySkip
} from '../../features/games/entry/entrySession.js'

const props = defineProps({
  fallback: {
    type: Boolean,
    default: false
  },
  layout: {
    type: Object,
    required: true
  },
  glassSurface: {
    type: Object,
    required: true
  }
})

const {
  isEnglish,
  label,
  targetLang,
  targetHref,
  getTargetHref
} = useLanguageSwitch()
const starRef = ref(null)
const activeLayout = computed(() => toValue(props.layout) || {})

// 玻璃和按钮共用同一组盒子尺寸；差异只在玻璃额外带圆角和共享材质。
const boxStyle = computed(() => {
  const layout = activeLayout.value

  return {
    top: toCssLength(layout.top),
    right: toCssLength(layout.right),
    width: toCssLength(layout.width),
    height: toCssLength(layout.height),
    '--language-switch-transform': layout.translateY || 'translateY(0)'
  }
})

const glassStyle = computed(() => ({
  ...boxStyle.value,
  borderRadius: toCssLength(activeLayout.value.glassRadius),
  ...getGlassSurfaceStyle(props.glassSurface)
}))

const anchorStyle = computed(() => ({
  ...boxStyle.value,
  justifyContent: activeLayout.value.justifyContent
}))

const starSlotStyle = computed(() => ({
  width: toCssLength(activeLayout.value.starSlot),
  height: toCssLength(activeLayout.value.starSlot)
}))

function handleLanguageClick(event) {
  // 首页滚动只更新 history.replaceState，不会触发 hashchange；
  // 点击时重新取当前 hash，避免一直使用初次渲染时的 #games。
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }

  event.preventDefault()
  markEntrySkip(getEntrySessionStorage())
  window.location.assign(getTargetHref())
}

// 3D 导航星场景通过描述对象定位语言按钮的独立星星，不把 DOM 直接混进导航项。
defineExpose({
  getStarTarget: () => {
    const layout = toValue(props.layout) || {}
    return {
      element: starRef.value,
      scale: layout.starScale ?? 1,
      glowScale: layout.glowScale ?? 1
    }
  }
})
</script>

<template>
  <span
    class="site-language-switch__glass"
    :class="{ 'site-language-switch__glass--visible': activeLayout.glassVisible }"
    :style="glassStyle"
    aria-hidden="true"
  />
  <a
    class="site-language-switch"
    :style="anchorStyle"
    :href="targetHref"
    target="_self"
    :hreflang="targetLang"
    :lang="targetLang"
    :aria-label="label"
    :title="label"
    @click="handleLanguageClick"
  >
    <span
      ref="starRef"
      class="site-language-switch__star-slot"
      :style="starSlotStyle"
    >
      <span
        v-if="fallback"
        class="site-language-switch__fallback"
        aria-hidden="true"
      >
        ✦
      </span>
    </span>
    <span class="site-language-switch__label" aria-hidden="true">
      <span :class="{ 'is-active': !isEnglish }">中</span>
      <span class="site-language-switch__divider">/</span>
      <span :class="{ 'is-active': isEnglish }">EN</span>
    </span>
  </a>
</template>

<style scoped>
.site-language-switch {
  position: fixed;
  z-index: 36;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #e8f2ff;
  text-decoration: none;
  pointer-events: auto;
  touch-action: manipulation;
  transform: var(--language-switch-transform, translateY(-50%));
}

.site-language-switch__glass {
  position: fixed;
  z-index: 30;
  display: none;
  border: var(--chrome-glass-border);
  background: var(--chrome-glass-background);
  box-shadow: var(--chrome-glass-box-shadow);
  backdrop-filter: var(--chrome-glass-backdrop-filter);
  -webkit-backdrop-filter: var(--chrome-glass-webkit-backdrop-filter);
  pointer-events: none;
}

.site-language-switch__glass--visible {
  display: block;
}

.site-language-switch__star-slot {
  display: grid;
  place-items: center;
  flex: none;
}

.site-language-switch__label {
  display: inline-flex;
  gap: 2px;
  color: #8b97b8;
  font-family: 'Smiley Sans', 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 0.8125rem;
  font-weight: 400;
  font-synthesis: none;
  letter-spacing: 0.06em;
  line-height: 1.2;
  text-shadow:
    0 1px 10px rgba(3, 7, 20, 0.98),
    0 0 18px rgba(107, 159, 255, 0.7);
  white-space: nowrap;
  pointer-events: none;
}

.site-language-switch__label .is-active {
  color: #fff6ce;
  text-shadow:
    0 1px 10px rgba(3, 7, 20, 0.98),
    0 0 18px rgba(255, 240, 174, 0.55);
}

.site-language-switch__divider {
  opacity: 0.4;
}

.site-language-switch__fallback {
  color: var(--star-warm);
  font-size: 1.8rem;
  line-height: 1;
  text-shadow:
    0 0 10px rgba(255, 236, 173, 0.9),
    0 0 24px rgba(110, 166, 255, 0.75);
}

.site-language-switch:active {
  transform: var(--language-switch-transform, translateY(-50%)) scale(0.98);
}

.site-language-switch:focus-visible {
  outline: 2px solid #b8d8ff;
  outline-offset: 3px;
  border-radius: 8px;
}

@media (hover: hover) and (pointer: fine) {
  .site-language-switch:hover .site-language-switch__label {
    color: #d9e4ff;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-language-switch,
  .site-language-switch__label {
    transition: none;
  }
}
</style>
