/**
 * 入场动画的声明解析：把 frontmatter 转成动画 id 和参数。
 *
 * 这里只做纯数据转换，不依赖 Vue、不决定挂载，因此内容侧、宿主和测试
 * 都读同一份判定，避免“每加一个动画就多一个 if”。
 */

export const ENTRY_ANIMATIONS = Object.freeze({
  BURN: 'burn',
  SUNRISE: 'sunrise',
  TEARWAVE: 'tearwave',
  BLASTDOOR: 'blastdoor'
})

const KNOWN_ENTRY_ANIMATIONS = new Set(Object.values(ENTRY_ANIMATIONS))

/**
 * 只认 `entryAnimation` 一个字段；没有它、或值不在注册范围内，都当作没有入场动画。
 * 这样“是否挂浮层”和“是否让出共享元素过渡”用的是同一个判定。
 *
 * @param {Record<string, unknown> | null | undefined} frontmatter
 * @returns {string | null}
 */
export function getEntryAnimationId(frontmatter) {
  const declared = frontmatter?.entryAnimation
  if (typeof declared !== 'string') return null

  const id = declared.trim()
  return KNOWN_ENTRY_ANIMATIONS.has(id) ? id : null
}

/**
 * 只接受对象形式的 entryOptions；动画相关的数组/字符串在这里规范化。
 *
 * @param {Record<string, unknown> | null | undefined} frontmatter
 * @param {string | null} id
 * @returns {import('./contracts.js').EntryAnimationOptions}
 */
export function getEntryAnimationOptions(frontmatter, id) {
  const declared = frontmatter?.entryOptions
  const options =
    declared && typeof declared === 'object' && !Array.isArray(declared)
      ? { ...declared }
      : {}

  if (id !== ENTRY_ANIMATIONS.BURN) return options

  // 单行字符串对作者更自然，组件统一按数组消费。
  if (typeof options.lines === 'string' && options.lines.trim()) {
    options.lines = [options.lines]
  }
  return options
}
