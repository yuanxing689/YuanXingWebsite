import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import { toSiteHref, toSitePath } from '../app/navigation/sitePaths.js'
import {
  DETAIL_LANGUAGES,
  getDetailLanguage
} from '../features/games/detailLanguage.js'
import { useUiMessages } from './useUiMessages.js'
import { useSiteLocale } from './useSiteLocale.js'

/**
 * 语言切换的目标地址与显示信息。
 * 语言按钮复用导航星的 3D 场景，但本身不属于导航项；这里只负责
 * 路径映射和短标签，不直接产出 DOM。
 */
export function useLanguageSwitch() {
  const { page, frontmatter } = useData()
  const route = useRoute()
  const ui = useUiMessages()
  const siteLocale = useSiteLocale()

  const isEnglish = computed(() => siteLocale.value === 'en')
  const targetLang = computed(() => isEnglish.value ? 'zh-CN' : 'en')
  const label = computed(() => ui.value.languageSwitchLabel)
  const itemLabel = computed(() => '中 / EN')

  function getTargetHref() {
    const currentPath = toSitePath(route.path || '/')
    let nextPath

    if (page.value?.isNotFound) {
      nextPath = isEnglish.value ? '/' : '/en/'
    } else if (isEnglish.value) {
      nextPath = currentPath === '/'
        ? '/'
        : currentPath.replace(/^\/en(?=\/|$)/, '') || '/'
    } else if (
      frontmatter.value?.type === 'game' &&
      getDetailLanguage(frontmatter.value) !== DETAIL_LANGUAGES.EN
    ) {
      // 中文详情页没有开放英文版时，不带用户去一个不存在的详情地址。
      return toSiteHref('/en/#games')
    } else {
      nextPath = currentPath === '/' ? '/en/' : `/en${currentPath}`
    }

    const hash = typeof window !== 'undefined' ? window.location.hash : ''
    return `${toSiteHref(nextPath)}${hash}`
  }

  // 供按钮在点击时重新读取当前 hash；首页滚动会直接 replaceState，
  // computed 不会因为 window.location.hash 变化而自动失效。
  const targetHref = computed(() => getTargetHref())

  return {
    isEnglish,
    targetLang,
    label,
    itemLabel,
    getTargetHref,
    targetHref
  }
}
