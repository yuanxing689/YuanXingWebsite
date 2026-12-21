import test from 'node:test'
import assert from 'node:assert/strict'
import { getMessages } from '../../src/i18n/messages.js'
import { getGameStatusLabel } from '../../src/features/games/gameStatus.js'
import siteConfig from '../../docs/.vitepress/config.mjs'

test('i18n：英文 UI 文案与状态标签使用英文', () => {
  assert.equal(getMessages('en').navAriaLabel, 'Main navigation')
  assert.equal(getMessages('en').languageSwitchLabel, '简体中文')
  assert.equal(getGameStatusLabel('released', 'en'), 'Released')
  assert.equal(getGameStatusLabel('translating', 'en'), 'translating')
  assert.equal(getGameStatusLabel('unknown-status', 'en'), 'unknown-status')
})

test('i18n：未知 locale 回退到中文文案', () => {
  assert.equal(getMessages('missing').navAriaLabel, '主导航')
  assert.equal(getGameStatusLabel('released', 'missing'), '已发布')
})

test('i18n：英文首页生成 canonical 与 hreflang', () => {
  const head = siteConfig.transformHead({
    page: 'en/index.md',
    title: 'YuanXing Federation · YXLB',
    description: 'YuanXing Federation'
  })
  const canonical = head.find(
    ([tag, attrs]) => tag === 'link' && attrs.rel === 'canonical'
  )
  assert.match(canonical[1].href, /\/en\/$/)

  const alternates = head.filter(
    ([tag, attrs]) => tag === 'link' && attrs.rel === 'alternate'
  )
  assert.deepEqual(
    alternates.map(([, attrs]) => attrs.hreflang),
    ['zh-CN', 'en', 'x-default']
  )
})
