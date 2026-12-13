import assert from 'node:assert/strict'
import test from 'node:test'
import { getBrandGeometry } from '../../src/components/chrome/brandGeometry.js'
import {
  CHROME_GLASS_SURFACE,
  CHROME_MOBILE_BREAKPOINT,
  getChromeLayout
} from '../../src/components/chrome/chromeLayout.js'

const MOBILE_VIEWPORT = { width: 390, height: 844 }
const DESKTOP_VIEWPORT = { width: 1440, height: 900 }

function getBrandGlass(viewport, wordmark = '元星联邦') {
  return getBrandGeometry({
    viewport,
    scrollProgress: 0,
    isHome: false,
    wordmark
  }).brandGlass
}

function getDesktopNavigationCenters(layout, width) {
  return Array.from({ length: 3 }, (_, index) =>
    width - layout.nav.desktopRightOffset + index * layout.nav.desktopSpacing
  )
}

test('390px：语言按钮与品牌玻璃 top / height / centerY 对齐', () => {
  const layout = getChromeLayout(MOBILE_VIEWPORT)
  const brandGlass = getBrandGlass(MOBILE_VIEWPORT)

  assert.equal(layout.compact, true)
  assert.equal(layout.brand.top, brandGlass.top)
  assert.equal(layout.utility.top, brandGlass.top)
  assert.equal(layout.utility.height, brandGlass.height)
  assert.equal(layout.utility.centerY, brandGlass.centerY)
  assert.equal(layout.utility.starSlot, 32)
  assert.equal(layout.utility.glassVisible, true)
  assert.equal(layout.utility.glassRadius, 16)
  assert.ok(Math.abs(layout.utility.width - (layout.brand.width - 4)) < 0.001)
  assert.ok(Math.abs(layout.utility.width - 100) < 1)
})

test('1440px：语言星槽中心与最后一个导航项中心相距一个导航间距', () => {
  const layout = getChromeLayout(DESKTOP_VIEWPORT)
  const navigationCenters = getDesktopNavigationCenters(
    layout,
    DESKTOP_VIEWPORT.width
  )
  const lastNavigationCenter = navigationCenters.at(-1)
  const starCenter =
    DESKTOP_VIEWPORT.width -
    layout.utility.right -
    (layout.utility.width - layout.utility.starSlot / 2)

  assert.equal(layout.compact, false)
  assert.equal(layout.nav.desktopRightOffset, 500)
  assert.equal(layout.nav.desktopSpacing, 124)
  assert.equal(layout.nav.itemSize, 52)
  assert.deepEqual(
    navigationCenters.map((center) => Math.round(center)),
    [940, 1064, 1188]
  )
  assert.ok(Math.abs(starCenter - lastNavigationCenter - 124) <= 1)

  // 桌面导航玻璃右边距在 1440 下为 clamp 上限 28px，按钮右边缘必须留在玻璃内。
  assert.ok(layout.utility.right >= 28)
  assert.ok(
    DESKTOP_VIEWPORT.width - layout.utility.right <=
      DESKTOP_VIEWPORT.width - 28
  )
})

test('680/681px 断点：手机布局与桌面布局在边界处切换', () => {
  assert.equal(CHROME_MOBILE_BREAKPOINT, 680)

  const mobile = getChromeLayout({ width: 680, height: 844 })
  assert.equal(mobile.compact, true)
  assert.equal(mobile.nav.glass.left, 12)
  assert.equal(mobile.nav.glass.height, 104)
  assert.equal(mobile.nav.glass.radius, 24)
  assert.equal(mobile.nav.itemSize, 48)
  assert.equal(mobile.nav.mobileCenterOffset, 58)
  assert.equal(mobile.utility.top, mobile.brand.top)

  const desktop = getChromeLayout({ width: 681, height: 900 })
  assert.equal(desktop.compact, false)
  assert.equal(desktop.nav.glass.top, 12)
  assert.equal(desktop.nav.glass.height, 64)
  assert.equal(desktop.nav.glass.radius, 18)
  assert.equal(desktop.nav.itemSize, 52)
  assert.equal(desktop.utility.top, 45)
  assert.equal(desktop.utility.height, 32)
  assert.equal(desktop.utility.glassVisible, false)
  assert.equal(desktop.utility.right, 50)
})

test('英文品牌字标按 YuanXing 实际宽度扩展品牌玻璃', () => {
  const chinese = getChromeLayout(MOBILE_VIEWPORT)
  const english = getChromeLayout(MOBILE_VIEWPORT, { wordmark: 'YuanXing' })
  const englishBrandGlass = getBrandGlass(MOBILE_VIEWPORT, 'YuanXing')

  assert.ok(english.brand.width > chinese.brand.width + 5)
  assert.equal(english.utility.width, english.brand.width - 4)
  assert.equal(englishBrandGlass.width, english.brand.width)
})

test('三块玻璃共享同一份材质 token', () => {
  const layout = getChromeLayout(DESKTOP_VIEWPORT)

  assert.equal(layout.glassSurface, CHROME_GLASS_SURFACE)
  for (const key of [
    'border',
    'background',
    'boxShadow',
    'backdropFilter',
    'webkitBackdropFilter'
  ]) {
    assert.equal(typeof layout.glassSurface[key], 'string')
    assert.ok(layout.glassSurface[key].length > 0)
  }
})
