<script setup>
import { ref } from 'vue'
import { useLanguageSwitch } from '../../i18n/useLanguageSwitch.js'

defineProps({
  fallback: {
    type: Boolean,
    default: false
  }
})

const { isEnglish, label, targetLang, targetHref } = useLanguageSwitch()
const starRef = ref(null)

// 3D 导航星场景通过这个元素定位语言按钮的独立星星。
defineExpose({
  getStarElement: () => starRef.value
})
</script>

<template>
  <span class="site-language-switch__glass" aria-hidden="true" />
  <a
    class="site-language-switch"
    :href="targetHref"
    target="_self"
    :hreflang="targetLang"
    :lang="targetLang"
    :aria-label="label"
    :title="label"
  >
    <span ref="starRef" class="site-language-switch__star-slot">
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
  top: 45px;
  /* 32px 星槽 + 约 55px 标签，固定宽度让星心落在第四个 124px 槽位。 */
  right: 50px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: 94px;
  height: 32px;
  color: #e8f2ff;
  text-decoration: none;
  pointer-events: auto;
  touch-action: manipulation;
  transform: translateY(-50%);
}

.site-language-switch__glass {
  display: none;
}

.site-language-switch__star-slot {
  display: grid;
  width: 32px;
  height: 32px;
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
  transform: translateY(-50%) scale(0.98);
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

@media (max-width: 680px) {
  .site-language-switch__glass {
    position: fixed;
    z-index: 30;
    top: 8px;
    right: 14px;
    display: block;
    width: 104px;
    height: 46px;
    border: 1px solid rgba(157, 185, 255, 0.18);
    border-radius: 16px;
    background: linear-gradient(
      180deg,
      rgba(9, 18, 42, 0.72),
      rgba(5, 11, 28, 0.52)
    );
    box-shadow:
      0 14px 44px rgba(1, 5, 18, 0.3),
      inset 0 1px 0 rgba(217, 232, 255, 0.06);
    backdrop-filter: blur(18px) saturate(125%);
    -webkit-backdrop-filter: blur(18px) saturate(125%);
    pointer-events: none;
  }

  .site-language-switch {
    top: 8px;
    right: 14px;
    width: 104px;
    height: 46px;
    justify-content: center;
    transform: none;
  }

  .site-language-switch__star-slot {
    width: 32px;
    height: 32px;
  }

  .site-language-switch__label {
    font-size: 0.8125rem;
  }

  .site-language-switch:active {
    transform: scale(0.98);
  }
}
</style>
