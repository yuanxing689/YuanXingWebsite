const MOBILE_BREAKPOINT = 680
const BRAND_PADDING = 8

function lerp(from, to, progress) {
  return from + (to - from) * progress
}

function getBrandLayout(viewport) {
  const compact = viewport.width <= MOBILE_BREAKPOINT
  const insetX = compact ? 18 : 34
  const insetY = compact ? 16 : 26
  const logoSize = compact ? 30 : 38
  const gap = compact ? 7 : 9

  return {
    insetX,
    insetY,
    logoSize,
    logoCenterX: insetX + logoSize / 2,
    logoCenterY: insetY + logoSize / 2,
    wordmarkLeft: insetX + logoSize + gap,
    // 收拢字标比桌面导航标签（0.8125rem / 13px）大一号。字标用的是低饱和
    // 蓝色渐变，同字号下比亮色的导航标签显得更轻，需要 14px 才撑住体量。
    wordmarkFontSize: compact ? 13 : 14
  }
}

// 品牌玻璃的数值几何：既是 SiteBrandButton 的定位来源，也供 chromeLayout 复用。
function createBrandGlass(layout) {
  // 字标宽度 = 字号 × (4 个汉字 + 5 段字距)，5 段 = 4 个字距 + 1 个左侧补偿。
  // 得意黑是窄体，汉字步进只有 0.8em，和雅黑的 1em 不同，系数须随之重算：
  // 4 × 0.8 + 5 × 0.14 = 3.9。改字号或 letter-spacing 时必须同步这里。
  const wordmarkWidth = layout.wordmarkFontSize * 3.9
  const top = layout.insetY - BRAND_PADDING
  const height = layout.logoSize + BRAND_PADDING * 2

  return {
    top,
    left: layout.insetX - BRAND_PADDING,
    width:
      layout.wordmarkLeft - layout.insetX + wordmarkWidth + BRAND_PADDING * 2,
    height,
    centerY: top + height / 2
  }
}

function getHeroAnchorStyle(viewport, layout, progress) {
  const startSize = Math.min(viewport.width * 0.68, 620, viewport.height * 0.72)
  const size = lerp(startSize, layout.logoSize, progress)

  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${lerp(viewport.width / 2, layout.logoCenterX, progress)}px`,
    top: `${lerp(viewport.height / 2, layout.logoCenterY, progress)}px`
  }
}

function getWordmarkStyle(viewport, layout, progress) {
  const startSize = Math.min(viewport.width * 0.68, 620, viewport.height * 0.72)
  const startFontSize = startSize * 0.21
  const startTop = viewport.height / 2 + startSize * 0.425 + 20

  return {
    left: `${lerp(viewport.width / 2, layout.wordmarkLeft, progress)}px`,
    top: `${lerp(startTop, layout.logoCenterY, progress)}px`,
    fontSize: `${lerp(startFontSize, layout.wordmarkFontSize, progress)}px`,
    transform: `translate(${lerp(-50, 0, progress)}%, ${lerp(-56, -50, progress)}%)`
  }
}

function getBrandHomeStyle(layout) {
  const brandGlass = createBrandGlass(layout)

  return {
    left: `${brandGlass.left}px`,
    top: `${brandGlass.top}px`,
    width: `${brandGlass.width}px`,
    height: `${brandGlass.height}px`,
    '--brand-logo-size': `${layout.logoSize}px`,
    '--brand-padding': `${BRAND_PADDING}px`
  }
}

/** 供 chromeLayout 直接获取品牌玻璃的数值几何。 */
export function getBrandGlassMetrics(viewport) {
  return createBrandGlass(getBrandLayout(viewport))
}

export function getBrandGeometry({
  viewport,
  scrollProgress,
  isHome
}) {
  const progress = isHome
    ? scrollProgress * scrollProgress * (3 - 2 * scrollProgress)
    : 1
  const layout = getBrandLayout(viewport)

  return {
    layout,
    progress,
    heroAnchorStyle: getHeroAnchorStyle(viewport, layout, progress),
    wordmarkStyle: getWordmarkStyle(viewport, layout, progress),
    brandHomeStyle: getBrandHomeStyle(layout),
    brandGlass: createBrandGlass(layout),
    brandReady: isHome && progress > 0.96
  }
}
