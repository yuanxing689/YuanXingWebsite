import { test, expect } from '@playwright/test'
import {
  HOME_PATH_EN,
  NAVIGATION,
  navigateHomeSection,
  waitForHomeReady
} from './helpers/site.js'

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

test('i18n：英文首页使用英文 UI，关于我们保持中文', async ({ page }) => {
  await page.goto(HOME_PATH_EN)

  await expect(page.locator('main.home-page')).toBeVisible()
  await expect(page.locator(NAVIGATION)).toHaveAttribute(
    'aria-label',
    'Main navigation'
  )
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('h1#home-title')).toHaveText('YuanXing Federation')
  await expect(page.locator('.brand-wordmark__base')).toHaveText('YuanXing')
  await expect(page.locator('#about-title')).toHaveText('元星联邦汉化组')
  await expect(page.locator('#about')).toContainText(
    '元星联邦汉化组——一个独立视觉小说的中文本地化组织'
  )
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

test('i18n：语言切换不重播游戏入场动画', async ({ page }) => {
  await page.goto('/games/markskeys/?motion=off')
  await expect(page.locator('.burn-intro')).toHaveCount(1)

  await page.evaluate(() => {
    document.querySelector('a.site-language-switch').click()
  })
  await page.waitForURL(/\/en\/games\/markskeys\//)

  await expect(page.locator('.burn-intro')).toHaveCount(0)
})

test('i18n：英文游戏详情页全部可访问', async ({ page }) => {
  for (const slug of GAME_SLUGS) {
    const response = await page.goto(`/en/games/${encodeURIComponent(slug)}/?motion=off`)
    expect(response?.ok()).toBe(true)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('.game-article-hero__title')).toHaveCount(1)
    await expect(page.locator('.game-article-body')).toBeAttached()
  }
})

test('i18n：英文游戏页保留中文正文与中文页标题', async ({ page }) => {
  await page.goto('/en/games/markskeys/?motion=off')

  await expect(
    page.locator('a.site-language-switch')
  ).toHaveCount(1)
  await expect(page.locator('.game-article-hero__title')).toHaveText('马克的钥匙')
  await expect(page.locator('.game-article-hero__status')).toHaveText('Released')
  await expect(page.locator('.game-article-body')).toContainText('我们的生命太过短暂')
  await expect(
    page.locator('a.site-language-switch')
  ).toHaveAttribute('href', '/games/markskeys/')
})

test('i18n：语言切换在详情页正确映射', async ({ page }) => {
  await page.goto('/games/Silverstone/?motion=off')
  await expect(
    page.locator('a.site-language-switch')
  ).toHaveAttribute(
    'href',
    '/en/games/Silverstone/'
  )

  await page.goto('/en/games/Silverstone/?motion=off')
  await expect(
    page.locator('a.site-language-switch')
  ).toHaveAttribute(
    'href',
    '/games/Silverstone/'
  )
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
