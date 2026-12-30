import { createContentLoader } from 'vitepress'

/**
 * 首页 section 内容加载器工厂。
 * 中英文只差 glob 路径，过滤和渲染结构保持同一份实现。
 */
export function createHomeLoader(pattern) {
  return createContentLoader(pattern, {
    render: true,
    transform(items) {
      return items
        .filter((item) => item.frontmatter.id)
        .map((item) => ({
          id: item.frontmatter.id,
          meta: item.frontmatter,
          html: item.html || '',
          url: item.url
        }))
    }
  })
}
