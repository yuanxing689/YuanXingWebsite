/**
 * 游戏详情页的逐游戏语言开关。
 *
 * `detailLanguage` 只写在中文游戏页的 frontmatter；缺省或非法值都按 zh 处理，
 * 避免新游戏或写错值时误开英文详情入口。所有消费方都从这里取判定。
 */

export const DETAIL_LANGUAGES = Object.freeze({
  ZH: 'zh',
  EN: 'en'
})

const KNOWN_DETAIL_LANGUAGES = new Set(Object.values(DETAIL_LANGUAGES))

/**
 * 读取一个游戏页声明的详情语言，只接受 zh / en。
 *
 * @param {Record<string, unknown> | null | undefined} frontmatter
 * @returns {'zh' | 'en'}
 */
export function getDetailLanguage(frontmatter) {
  const declared = frontmatter?.detailLanguage
  if (typeof declared !== 'string') return DETAIL_LANGUAGES.ZH

  const language = declared.trim()
  return KNOWN_DETAIL_LANGUAGES.has(language)
    ? language
    : DETAIL_LANGUAGES.ZH
}

export function hasEnglishDetail(frontmatter) {
  return getDetailLanguage(frontmatter) === DETAIL_LANGUAGES.EN
}

/**
 * 解析当前语言首页上该游戏卡片应去的详情地址。
 * 中文首页始终去中文详情；英文首页在开放英文详情时去英文页，否则回退中文详情。
 */
export function getGameDetailPath(url, frontmatter, locale = DETAIL_LANGUAGES.ZH) {
  const source = String(url || '')
  const chinesePath = source.startsWith('/en/') ? source.slice(3) : source
  const wantsEnglish = String(locale).toLowerCase().startsWith('en')
  return wantsEnglish && hasEnglishDetail(frontmatter)
    ? `/en${chinesePath}`
    : chinesePath
}
