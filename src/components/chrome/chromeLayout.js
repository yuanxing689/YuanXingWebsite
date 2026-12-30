import { getBrandGlassMetrics } from './brandGeometry.js'

// 手机断点与 brandGeometry 的布局断点保持一致，避免品牌玻璃和语言按钮在不同宽度下错位。
export const CHROME_MOBILE_BREAKPOINT = 680

// 品牌、导航、语言三块玻璃共用同一份材质 token，样式只在这里维护。
export const CHROME_GLASS_SURFACE = Object.freeze({
  border: '1px solid rgba(157, 185, 255, 0.18)',
  background: 'linear-gradient(180deg, rgba(9, 18, 42, 0.72), rgba(5, 11, 28, 0.52))',
  boxShadow:
    '0 14px 44px rgba(1, 5, 18, 0.3), inset 0 1px 0 rgba(217, 232, 255, 0.06)',
  backdropFilter: 'blur(18px) saturate(125%)',
  webkitBackdropFilter: 'blur(18px) saturate(125%)'
})

const DESKTOP_NAV_CENTER_Y = 45
const DESKTOP_NAV_ITEM_SIZE = 52
const DESKTOP_NAV_SPACING = 124
const DESKTOP_NAV_RIGHT_OFFSET = 500
const DESKTOP_NAV_GLASS = {
  top: 12,
  left: 'clamp(20px, 2vw, 28px)',
  right: 'clamp(20px, 2vw, 28px)',
  height: 64,
  radius: 18
}

const MOBILE_NAV_ITEM_SIZE = 48
const MOBILE_NAV_CENTER_OFFSET = 58
const MOBILE_NAV_GLASS = {
  top: 'calc(var(--site-viewport-height, 100svh) - 116px)',
  left: 12,
  right: 12,
  height: 104,
  radius: 24
}

const DESKTOP_UTILITY_TOP = 45
const DESKTOP_UTILITY_WIDTH = 94
const DESKTOP_UTILITY_HEIGHT = 32
const DESKTOP_UTILITY_STAR_SLOT = 32
const MOBILE_UTILITY_RIGHT = 14
const MOBILE_UTILITY_GLASS_RADIUS = 16

function resolveViewportWidth(viewport) {
  const width = Number(viewport?.width)
  return Number.isFinite(width) && width > 0 ? width : 0
}

function resolveNavigationItemCount(navigationItemCount) {
  const count = Number(navigationItemCount)
  if (!Number.isFinite(count) || count < 1) return 3
  return Math.floor(count)
}

/**
 * 桌面语言按钮右边缘到视口右侧的距离。
 * 语言星槽在按钮最左侧，星槽中心 = 最后一个导航项中心 + 一个导航间距。
 */
function getDesktopUtilityRight(navigationItemCount, utilityWidth, starSlot) {
  const starCenterFromRight = DESKTOP_NAV_RIGHT_OFFSET -
    navigationItemCount * DESKTOP_NAV_SPACING
  return starCenterFromRight - (utilityWidth - starSlot / 2)
}

/**
 * 生成右上角 chrome 的完整几何模型，不读取 DOM，可直接在 node 环境测试。
 * @param {{ width: number, height?: number }} viewport
 * @param {{ navigationItemCount?: number }} [options]
 */
export function getChromeLayout(
  viewport,
  { navigationItemCount = 3, wordmark = '元星联邦' } = {}
) {
  const width = resolveViewportWidth(viewport)
  const compact = width <= CHROME_MOBILE_BREAKPOINT
  const brandGlass = getBrandGlassMetrics(
    {
      width,
      height: Number(viewport?.height) || 0
    },
    wordmark
  )
  const itemCount = resolveNavigationItemCount(navigationItemCount)

  const nav = {
    compact,
    glass: compact ? { ...MOBILE_NAV_GLASS } : { ...DESKTOP_NAV_GLASS },
    itemSize: compact ? MOBILE_NAV_ITEM_SIZE : DESKTOP_NAV_ITEM_SIZE,
    // 桌面导航中心和品牌玻璃中心同为 45px；手机端改用底部锚点偏移。
    centerY: compact ? null : brandGlass.centerY,
    desktopSpacing: DESKTOP_NAV_SPACING,
    desktopRightOffset: DESKTOP_NAV_RIGHT_OFFSET,
    mobileCenterOffset: MOBILE_NAV_CENTER_OFFSET
  }

  const utility = compact
    ? {
        // 手机端语言玻璃与品牌玻璃同 top / height / centerY，宽度只比品牌玻璃窄 4px。
        top: brandGlass.top,
        right: MOBILE_UTILITY_RIGHT,
        width: brandGlass.width - 4,
        height: brandGlass.height,
        centerY: brandGlass.centerY,
        starSlot: DESKTOP_UTILITY_STAR_SLOT,
        starScale: 1,
        glowScale: 1,
        glassVisible: true,
        glassRadius: MOBILE_UTILITY_GLASS_RADIUS,
        // 手机端 top 是盒子顶边，不需要桌面端的中心对齐位移。
        translateY: 'translateY(0)',
        justifyContent: 'center'
      }
    : {
        top: DESKTOP_UTILITY_TOP,
        right: getDesktopUtilityRight(
          itemCount,
          DESKTOP_UTILITY_WIDTH,
          DESKTOP_UTILITY_STAR_SLOT
        ),
        width: DESKTOP_UTILITY_WIDTH,
        height: DESKTOP_UTILITY_HEIGHT,
        // 桌面端 top 是星槽中心 Y，由 translateY(-50%) 完成垂直对齐。
        centerY: DESKTOP_UTILITY_TOP,
        starSlot: DESKTOP_UTILITY_STAR_SLOT,
        starScale: 1,
        glowScale: 1,
        glassVisible: false,
        glassRadius: MOBILE_UTILITY_GLASS_RADIUS,
        translateY: 'translateY(-50%)',
        justifyContent: 'flex-start'
      }

  return {
    compact,
    brand: brandGlass,
    nav,
    utility,
    glassSurface: CHROME_GLASS_SURFACE
  }
}

/** 数字长度统一转成 px；字符串（如 clamp/calc）原样透传。 */
export function toCssLength(value) {
  return typeof value === 'number' ? `${value}px` : value
}

/** 把共享玻璃 token 转成可继承的 CSS 变量，避免各组件重复声明材质。 */
export function getGlassSurfaceStyle(glassSurface = CHROME_GLASS_SURFACE) {
  return {
    '--chrome-glass-border': glassSurface.border,
    '--chrome-glass-background': glassSurface.background,
    '--chrome-glass-box-shadow': glassSurface.boxShadow,
    '--chrome-glass-backdrop-filter': glassSurface.backdropFilter,
    '--chrome-glass-webkit-backdrop-filter': glassSurface.webkitBackdropFilter
  }
}
