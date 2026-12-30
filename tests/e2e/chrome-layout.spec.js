import { test, expect } from '@playwright/test'
import {
  NAVIGATION,
  navigateHomeSection,
  openHome
} from './helpers/site.js'

const SELECTORS = {
  brandGlass: '.brand-glass',
  languageGlass: '.site-language-switch__glass',
  languageAnchor: '.site-language-switch',
  languageStarSlot: '.site-language-switch__star-slot',
  navigationGlass: '.star-navigation-glass',
  navigationLink: '.star-navigation__link'
}

async function readChromeGeometry(page) {
  return page.evaluate((selectors) => {
    const readRect = (element) => {
      if (!element) return null
      const rect = element.getBoundingClientRect()
      return {
        top: rect.top,
        left: rect.left,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
        centerX: rect.left + rect.width / 2,
        centerY: rect.top + rect.height / 2
      }
    }

    return {
      brandGlass: readRect(document.querySelector(selectors.brandGlass)),
      languageGlass: readRect(document.querySelector(selectors.languageGlass)),
      languageAnchor: readRect(document.querySelector(selectors.languageAnchor)),
      languageStarSlot: readRect(
        document.querySelector(selectors.languageStarSlot)
      ),
      navigationGlass: readRect(
        document.querySelector(selectors.navigationGlass)
      ),
      navigationLinks: [
        ...document.querySelectorAll(selectors.navigationLink)
      ].map(readRect)
    }
  }, SELECTORS)
}

function expectCloseTo(actual, expected, tolerance, message) {
  expect(
    Math.abs(actual - expected),
    `${message}（实际 ${actual}，期望 ${expected} ±${tolerance}）`
  ).toBeLessThanOrEqual(tolerance)
}

test('390px：品牌玻璃与语言玻璃 top / height / centerY 对齐', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openHome(page)

  const geometry = await readChromeGeometry(page)
  expect(geometry.brandGlass).not.toBeNull()
  expect(geometry.languageGlass).not.toBeNull()

  expectCloseTo(
    geometry.languageGlass.top,
    geometry.brandGlass.top,
    1,
    '语言玻璃 top 应与品牌玻璃对齐'
  )
  expectCloseTo(
    geometry.languageGlass.height,
    geometry.brandGlass.height,
    1,
    '语言玻璃 height 应与品牌玻璃一致'
  )
  expectCloseTo(
    geometry.languageGlass.centerY,
    geometry.brandGlass.centerY,
    1,
    '语言玻璃 centerY 应与品牌玻璃一致'
  )
  expect(geometry.languageGlass.left).toBeGreaterThanOrEqual(
    geometry.brandGlass.right
  )
})

test('1440px：导航项等距，语言星槽与第三个导航项相距 124px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openHome(page)
  // 首页滚动到位后导航项才收拢到顶部玻璃，量测的是稳定态几何。
  await navigateHomeSection(page, 'links')

  const geometry = await readChromeGeometry(page)
  expect(geometry.navigationLinks).toHaveLength(3)
  const [first, second, third] = geometry.navigationLinks

  const firstGap = second.centerX - first.centerX
  const secondGap = third.centerX - second.centerX
  expectCloseTo(firstGap, secondGap, 1, '三个导航项应保持等距')
  expectCloseTo(firstGap, 124, 1, '导航项间距应为 124px')
  expectCloseTo(
    geometry.languageStarSlot.centerX,
    third.centerX + 124,
    1,
    '语言星槽中心应比第三个导航项中心远一个导航间距'
  )

  // 语言按钮应落在导航玻璃内，且竖向不压导航标签。
  expect(geometry.languageAnchor.left).toBeGreaterThanOrEqual(
    geometry.navigationGlass.left
  )
  expect(geometry.languageAnchor.right).toBeLessThanOrEqual(
    geometry.navigationGlass.right
  )
  expect(geometry.languageStarSlot.centerY).toBeGreaterThanOrEqual(
    geometry.navigationGlass.top
  )
  expect(geometry.languageStarSlot.centerY).toBeLessThanOrEqual(
    geometry.navigationGlass.bottom
  )
})

test('681/768/390/1440：无横向溢出与右上角控件重叠', async ({ page }) => {
  const viewports = [
    { width: 681, height: 900 },
    { width: 768, height: 900 },
    { width: 390, height: 844 },
    { width: 1440, height: 900 }
  ]

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await openHome(page)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(
      overflow,
      `${viewport.width}px 视口不应出现横向溢出`
    ).toBeLessThanOrEqual(1)

    const geometry = await readChromeGeometry(page)
    if (viewport.width <= 680) {
      expect(
        geometry.brandGlass.right,
        `${viewport.width}px：品牌玻璃不应压住语言玻璃`
      ).toBeLessThanOrEqual(geometry.languageGlass.left)
    } else {
      expect(
        geometry.languageAnchor.left,
        `${viewport.width}px：语言按钮不应超出导航玻璃左侧`
      ).toBeGreaterThanOrEqual(geometry.navigationGlass.left)
      expect(
        geometry.languageAnchor.right,
        `${viewport.width}px：语言按钮不应超出导航玻璃右侧`
      ).toBeLessThanOrEqual(geometry.navigationGlass.right)
    }
  }
})

test('导航链路仍使用三个导航项，语言按钮不进入导航项列表', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openHome(page)

  await expect(page.locator(`${NAVIGATION} a[data-section-link]`)).toHaveCount(3)
  await expect(page.locator(NAVIGATION)).not.toContainText('中/EN')
})
