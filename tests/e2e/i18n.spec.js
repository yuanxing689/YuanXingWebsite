import { test, expect } from '@playwright/test'
import {
  HOME_PATH_EN,
  NAVIGATION,
  navigateHomeSection,
  waitForHomeReady
} from './helpers/site.js'
import { readGameDetailLanguageIndex } from '../../docs/.vitepress/data/gameDetailLanguageIndex.js'

const GAME_SLUGS = [
  'BIG SIR',
  'FELICITY',
  'markskeys',
  'Prehistoric Relations',
  'roadsyettraveled',
  'SihaiDatingSimR',
  'Silverstone',
  'UNDERHEAVEN',
  'WANDERER'
]
const detailLanguages = readGameDetailLanguageIndex()

test('i18n：英文首页使用英文 UI 与英文导航地址', async ({ page }) => {
  await page.goto(HOME_PATH_EN)

  await expect(page.locator('main.home-page')).toBeVisible()
  await expect(page.locator(NAVIGATION)).toHaveAttribute(
    'aria-label',
    'Main navigation'
  )
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('h1#home-title')).toHaveText('YuanXing Federation')
  await expect(page.locator('.brand-wordmark__base')).toHaveText('YuanXing')
  await expect(page.locator('.game-carousel')).toHaveAttribute(
    'aria-label',
    'Localized games'
  )
  for (const id of ['about', 'games', 'links']) {
    await expect(
      page.locator(`${NAVIGATION} a[data-section-link="${id}"]`)
    ).toHaveAttribute('href', `/en/#${id}`)
  }
})

test('i18n：语言切换使用当前首页板块的 hash', async ({ page }) => {
  await page.goto('/en/?intro=off#games')
  await waitForHomeReady(page)

  await navigateHomeSection(page, 'about')

  await page.locator('a.site-language-switch').click()
  await expect(page).toHaveURL(/\/#about$/)
})

test('i18n：英文首页卡片按 detailLanguage 指向对应详情', async ({ page }) => {
  await page.goto(HOME_PATH_EN)
  await waitForHomeReady(page)

  const hrefs = await page.locator('a.game-card__link').evaluateAll(
    (links) => links.map((link) => link.getAttribute('href'))
  )
  expect(hrefs).toHaveLength(GAME_SLUGS.length)
  for (const [slug, language] of Object.entries(detailLanguages)) {
    const href = language === 'en' ? `/en/games/${slug}/` : `/games/${slug}/`
    expect(hrefs).toContain(href)
  }

  await page.goto('/games/markskeys/?motion=off')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.locator('.game-article-hero__title')).toHaveText('马克的钥匙')
  await expect(page.locator('.game-article-body')).toContainText('我们的生命太过短暂')
})

test('i18n：detailLanguage: en 的游戏开放英文详情并双向切换', async ({ page }) => {
  const enabledSlugs = Object.entries(detailLanguages)
    .filter(([, language]) => language === 'en')
    .map(([slug]) => slug)
  expect(enabledSlugs.length).toBeGreaterThan(0)

  for (const slug of enabledSlugs) {
    await page.goto(`/en/games/${encodeURIComponent(slug)}/?motion=off`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('.game-article-body')).toBeAttached()
    await expect(page.locator('a.site-language-switch')).toHaveAttribute(
      'href',
      `/games/${slug}/`
    )

    await page.goto(`/games/${encodeURIComponent(slug)}/?motion=off`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await expect(page.locator('a.site-language-switch')).toHaveAttribute(
      'href',
      `/en/games/${slug}/`
    )
  }
})

test('i18n：中文详情页的语言入口退回英文首页游戏区', async ({ page }) => {
  await page.goto('/games/Silverstone/?motion=off')
  await expect(
    page.locator('a.site-language-switch')
  ).toHaveAttribute(
    'href',
    '/en/#games'
  )
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(0)

  await page.locator('a.site-language-switch').click()
  await page.waitForURL(/\/en\/#games$/)
  await expect(page.locator('main.home-page')).toBeVisible()
})

test('i18n：英文 404 使用英文 UI', async ({ page }) => {
  await page.goto('/en/does-not-exist')

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.not-found__title')).toHaveText(
    'This star is not on the star map'
  )
  await expect(
    page.locator('a.site-language-switch')
  ).toHaveAttribute(
    'href',
    '/'
  )
})

test('i18n：390px 英文首页没有横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(HOME_PATH_EN)
  await expect(page.locator('main.home-page')).toBeVisible()

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  )
  expect(hasHorizontalOverflow).toBe(false)
})
