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
  >
    {{ label }}
  </a>
</template>

<style scoped>
.site-language-switch {
  position: fixed;
  z-index: 42;
  top: max(18px, env(safe-area-inset-top));
  right: clamp(16px, 2vw, 28px);
  padding: 6px 10px;
  border: 1px solid rgba(157, 185, 255, 0.24);
  border-radius: 999px;
  background: rgba(4, 9, 24, 0.52);
  color: var(--site-muted);
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0.04em;
  text-decoration: none;
  white-space: nowrap;
  touch-action: manipulation;
  transition: border-color 160ms ease, color 160ms ease;
}

.site-language-switch:active {
  border-color: rgba(196, 225, 255, 0.72);
  color: var(--ink);
}

@media (hover: hover) and (pointer: fine) {
  .site-language-switch:hover {
    border-color: rgba(196, 225, 255, 0.72);
    color: var(--ink);
  }
}
</style>
