function isRootRelative(source) {
  return (
    typeof source === 'string' &&
    source.startsWith('/') &&
    !source.startsWith('//')
  )
}

export function createSiteImagePlugin(siteBase) {
  const normalizedBase = siteBase.endsWith('/') ? siteBase : `${siteBase}/`

  function rewriteHtmlSources(html, env) {
    if (normalizedBase === '/' || typeof html !== 'string') return html
    if (env?.relativePath) return html

    // 原生 <img> 不经过 image token，子路径部署时要单独补 base。
    return html.replace(
      /(\bsrc\s*=\s*["'])(\/(?!\/)[^"']*)/gi,
      (match, prefix, source) => {
        if (source.startsWith(normalizedBase)) return match
        return `${prefix}${normalizedBase}${source.slice(1)}`
      }
    )
  }

  return function configureSiteImages(md) {
    const renderImage = md.renderer.rules.image

    md.renderer.rules.image = (tokens, index, options, env, self) => {
      const token = tokens[index]
      const source = token.attrGet('src')

      if (
        normalizedBase !== '/' &&
        isRootRelative(source) &&
        !env?.relativePath &&
        !source.startsWith(normalizedBase)
      ) {
        token.attrSet('src', `${normalizedBase}${source.slice(1)}`)
      }

      return renderImage(tokens, index, options, env, self)
    }

    const renderHtmlBlock = md.renderer.rules.html_block
    md.renderer.rules.html_block = (tokens, index, options, env, self) => {
      tokens[index].content = rewriteHtmlSources(tokens[index].content, env)
      return renderHtmlBlock
        ? renderHtmlBlock(tokens, index, options, env, self)
        : tokens[index].content
    }

    const renderHtmlInline = md.renderer.rules.html_inline
    md.renderer.rules.html_inline = (tokens, index, options, env, self) => {
      tokens[index].content = rewriteHtmlSources(tokens[index].content, env)
      return renderHtmlInline
        ? renderHtmlInline(tokens, index, options, env, self)
        : tokens[index].content
    }
  }
}
