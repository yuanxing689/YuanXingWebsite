import { createContentLoader } from 'vitepress'
import { getEntryAnimationId } from '../../../src/features/games/entry/entryConfig.js'

export default createContentLoader('games/**/*.md', {
  transform(items) {
    return items
      .filter(
        (item) =>
          item.frontmatter.type === 'game' &&
          item.frontmatter.draft !== true
      )
      .map((item) => ({
        id: item.frontmatter.id || item.url,
        title: item.frontmatter.title || '未命名游戏',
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
          a.title.localeCompare(b.title, 'zh-CN')
      )
  }
})
