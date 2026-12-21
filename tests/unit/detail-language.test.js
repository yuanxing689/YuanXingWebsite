import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import {
  DETAIL_LANGUAGES,
  getDetailLanguage,
  getGameDetailPath,
  hasEnglishDetail
} from '../../src/features/games/detailLanguage.js'
import { readGameDetailLanguageIndex } from '../../docs/.vitepress/data/gameDetailLanguageIndex.js'
import siteConfig from '../../docs/.vitepress/config.mjs'

test('详情语言：缺省或非法值按 zh，只有明确写 en 才开放英文详情', () => {
  for (const frontmatter of [
    undefined,
    null,
    {},
    { detailLanguage: '' },
    { detailLanguage: 'fr' },
    { detailLanguage: 1 }
  ]) {
    assert.equal(getDetailLanguage(frontmatter), DETAIL_LANGUAGES.ZH)
    assert.equal(hasEnglishDetail(frontmatter), false)
  }

  assert.equal(getDetailLanguage({ detailLanguage: 'zh' }), DETAIL_LANGUAGES.ZH)
  assert.equal(getDetailLanguage({ detailLanguage: 'en' }), DETAIL_LANGUAGES.EN)
  assert.equal(getDetailLanguage({ detailLanguage: ' en ' }), DETAIL_LANGUAGES.EN)
  assert.equal(hasEnglishDetail({ detailLanguage: 'en' }), true)
})

test('详情语言：中文首页去中文详情，英文首页按开关去英文或回退中文', () => {
  const english = { detailLanguage: 'en' }
  const chinese = { detailLanguage: 'zh' }

  assert.equal(getGameDetailPath('/games/FELICITY/', chinese), '/games/FELICITY/')
  assert.equal(getGameDetailPath('/en/games/FELICITY/', chinese, 'en'), '/games/FELICITY/')
  assert.equal(getGameDetailPath('/games/FELICITY/', english, 'zh'), '/games/FELICITY/')
  assert.equal(getGameDetailPath('/en/games/FELICITY/', english, 'en'), '/en/games/FELICITY/')
  assert.equal(getGameDetailPath('/games/FELICITY/', english, 'en'), '/en/games/FELICITY/')
})

test('详情语言：索引覆盖中文游戏页，未开放英文的页面进入构建排除', () => {
  const index = readGameDetailLanguageIndex()
  const allowed = new Set(Object.values(DETAIL_LANGUAGES))
  assert.ok(Object.keys(index).length > 0)
  assert.ok(Object.values(index).every((language) => allowed.has(language)))

  const excluded = siteConfig.srcExclude || []
  for (const [slug, language] of Object.entries(index)) {
    assert.equal(
      excluded.includes(`en/games/${slug}/**`),
      language !== DETAIL_LANGUAGES.EN,
      `英文页构建排除应与 detailLanguage 一致：${slug}`
    )
  }
})

test('详情语言：每个中文游戏页 frontmatter 都显式声明 detailLanguage', () => {
  const root = fileURLToPath(new URL('../..', import.meta.url))

  for (const slug of Object.keys(readGameDetailLanguageIndex())) {
    const source = readFileSync(join(root, 'docs/games', slug, 'index.md'), 'utf8')
    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || ''
    assert.match(frontmatter, /^detailLanguage: (zh|en)$/m, `缺少 detailLanguage：${slug}`)
  }
})

test('详情语言：zh 详情页不输出 hreflang=en 与 og:locale:alternate', () => {
  const index = readGameDetailLanguageIndex()
  const zhSlug = Object.keys(index).find(
    (slug) => index[slug] === DETAIL_LANGUAGES.ZH
  )
  assert.ok(zhSlug, '至少需要一个只保留中文详情的游戏用于此断言')

  const head = siteConfig.transformHead({
    page: `games/${zhSlug}/index.md`,
    title: zhSlug,
    description: zhSlug
  })
  const alternates = head
    .filter(([tag, attrs]) => tag === 'link' && attrs.rel === 'alternate')
    .map(([, attrs]) => attrs.hreflang)
  assert.deepEqual(alternates, ['zh-CN', 'x-default'])

  const localeAlternates = head.filter(
    ([tag, attrs]) =>
      tag === 'meta' && attrs.property === 'og:locale:alternate'
  )
  assert.equal(localeAlternates.length, 0)
})
