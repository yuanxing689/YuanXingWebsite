import { createContentLoader } from 'vitepress'
import { getEntryAnimationId } from '../../../src/features/games/entry/entryConfig.js'

/**
 * 游戏目录数据加载器工厂。
 * 英文页与中文页共用相同的字段投影，避免列表和详情判定分叉。
 */
export function createGamesLoader(pattern, locale = 'zh-CN', titleFallback = '未命名游戏') {
  return createContentLoader(pattern, {
    transform(items) {
      return items
        .filter(
          (item) =>
            item.frontmatter.type === 'game' &&
            item.frontmatter.draft !== true
        )
        .map((item) => ({
          id: item.frontmatter.id || item.url,
          title: item.frontmatter.title || titleFallback,
          description: item.frontmatter.description || '',
          status: item.frontmatter.status || '',
          cover: item.frontmatter.cover || '',
          order: item.frontmatter.order ?? 999,
          url: item.url,
          // 卡片进入时据此决定是否让出共享元素过渡；判定与浮层挂载同源。
          hasEntryAnimation: Boolean(getEntryAnimationId(item.frontmatter))
        }))
        .sort(
          (a, b) =>
            a.order - b.order ||
            a.title.localeCompare(b.title, locale)
        )
    }
  })
}
