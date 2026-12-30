import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import { toSitePath } from '../app/navigation/sitePaths.js'

/**
 * 返回当前页面的有效语言。
 *
 * 正常页面直接使用 VitePress 的 localeIndex；静态 404 由根目录 404.html
 * 承载时 localeIndex 可能仍是 root，因此再用 URL 前缀兜底，保证 /en/**
 * 的 404 也使用英文 UI 和 /en/ 首页。
 */
export function useSiteLocale() {
  const { localeIndex } = useData()
  const route = useRoute()

  return computed(() => {
    const path = toSitePath(route.path || '')
    if (path === '/en' || path.startsWith('/en/')) return 'en'
    return localeIndex.value === 'en' ? 'en' : 'root'
  })
}
