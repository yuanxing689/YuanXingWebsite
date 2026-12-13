<script setup>
import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import { toSiteHref, toSitePath } from '../../app/navigation/sitePaths.js'
import { useUiMessages } from '../../i18n/useUiMessages.js'
import { useSiteLocale } from '../../i18n/useSiteLocale.js'

const { page } = useData()
const route = useRoute()
const ui = useUiMessages()
const siteLocale = useSiteLocale()

const isEnglish = computed(() => siteLocale.value === 'en')
const targetLang = computed(() => isEnglish.value ? 'zh-CN' : 'en')
const label = computed(() => ui.value.languageSwitchLabel)
/**
 * 在中文根路径与英文 /en/ 路径之间映射。
 * 语言切换使用整页导航，避免 VitePress 把另一个 locale 当成 SPA 页面。
 */
const targetHref = computed(() => {
  const currentPath = toSitePath(route.path || '/')
  let nextPath

  if (page.value?.isNotFound) {
    nextPath = isEnglish.value ? '/' : '/en/'
  } else if (isEnglish.value) {
    nextPath = currentPath === '/'
      ? '/'
      : currentPath.replace(/^\/en(?=\/|$)/, '') || '/'
  } else {
    nextPath = currentPath === '/' ? '/en/' : `/en${currentPath}`
  }

  const hash = typeof window !== 'undefined' ? window.location.hash : ''
  return `${toSiteHref(nextPath)}${hash}`
})
</script>

<template>
  <a
    class="site-language-switch"
    :href="targetHref"
    target="_self"
    :hreflang="targetLang"
    :lang="targetLang"
    :aria-label="label"
    :title="label"
  >
    <span class="site-language-switch__star" aria-hidden="true">✦</span>
    <span
      class="site-language-switch__option"
      :class="{ 'is-active': !isEnglish }"
      aria-hidden="true"
    >
      中
    </span>
    <span class="site-language-switch__divider" aria-hidden="true">/</span>
    <span
      class="site-language-switch__option"
      :class="{ 'is-active': isEnglish }"
      aria-hidden="true"
    >
      EN
    </span>
  </a>
</template>

<style scoped>
.site-language-switch {
  position: fixed;
  z-index: 33;
  top: 45px;
  /* 62px 宽、右侧留 57px：按钮中心正好落在第三个导航选项右侧 124px 处。 */
  right: 57px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 62px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #d9e4ff;
  font-family: 'Smiley Sans', 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 0.8125rem;
  font-weight: 400;
  font-synthesis: none;
  letter-spacing: 0.08em;
  line-height: 1.2;
  text-decoration: none;
  text-shadow:
    0 1px 10px rgba(3, 7, 20, 0.98),
    0 0 18px rgba(107, 159, 255, 0.7);
  pointer-events: auto;
  touch-action: manipulation;
  transform: translateY(-50%);
  transition:
    color 180ms ease,
    transform 180ms ease;
}

.site-language-switch__star {
  color: var(--star-warm);
  font-size: 0.72rem;
  line-height: 1;
  text-shadow:
    0 0 7px rgba(255, 240, 174, 0.9),
    0 0 16px rgba(107, 159, 255, 0.55);
}

.site-language-switch__option {
  opacity: 0.5;
  transition: opacity 160ms ease, color 160ms ease;
}

.site-language-switch__option.is-active {
  color: #fff6ce;
  opacity: 1;
  text-shadow:
    0 1px 10px rgba(3, 7, 20, 0.98),
    0 0 18px rgba(255, 240, 174, 0.55);
}

.site-language-switch__divider {
  opacity: 0.34;
  font-size: 0.72rem;
}

.site-language-switch:active {
  transform: translateY(-50%) scale(0.96);
}

.site-language-switch:focus-visible {
  outline: 2px solid #b8d8ff;
  outline-offset: 3px;
  border-radius: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .site-language-switch:hover {
    color: #fff6ce;
  }

  .site-language-switch:hover .site-language-switch__option {
    opacity: 0.82;
  }

  .site-language-switch:hover .site-language-switch__option.is-active {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-language-switch,
  .site-language-switch__option {
    transition: none;
  }
}

@media (max-width: 680px) {
  .site-language-switch {
    top: calc(var(--site-viewport-height, 100svh) - 58px);
    right: auto;
    left: 87.5%;
    min-width: 58px;
    font-size: 0.75rem;
    transform: translate(-50%, -50%);
  }

  .site-language-switch:active {
    transform: translate(-50%, -50%) scale(0.96);
  }
}
</style>
