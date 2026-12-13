import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { getMessages } from '../../src/i18n/messages.js'
import { getGameStatusLabel } from '../../src/features/games/gameStatus.js'
import siteConfig from '../../docs/.vitepress/config.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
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

function stripFrontmatter(text) {
  return String(text).replace(/^---[\s\S]*?---\s*/, '').trim()
}

test('i18n：英文 UI 文案与状态标签使用英文', () => {
  assert.equal(getMessages('en').navAriaLabel, 'Main navigation')
  assert.equal(getMessages('en').languageSwitchLabel, '简体中文')
  assert.equal(getGameStatusLabel('released', 'en'), 'Released')
  assert.equal(getGameStatusLabel('translating', 'en'), 'In translation')
  assert.equal(getGameStatusLabel('unknown-status', 'en'), 'unknown-status')
})

test('i18n：未知 locale 回退到中文文案', () => {
  assert.equal(getMessages('missing').navAriaLabel, '主导航')
  assert.equal(getGameStatusLabel('released', 'missing'), '已发布')
})

test('i18n：游戏详情正文在翻译前与中文页保持一致', () => {
  for (const slug of GAME_SLUGS) {
    const zh = stripFrontmatter(
      readFileSync(join(ROOT, 'docs/games', slug, 'index.md'), 'utf8')
    )
    const en = stripFrontmatter(
      readFileSync(join(ROOT, 'docs/en/games', slug, 'index.md'), 'utf8')
    )
    assert.equal(en, zh, `英文页正文应与中文页一致：${slug}`)
  }
})

test('i18n：关于我们正文在翻译前与中文页保持一致', () => {
  const zh = stripFrontmatter(
    readFileSync(join(ROOT, 'docs/home/about.md'), 'utf8')
  )
  const en = stripFrontmatter(
    readFileSync(join(ROOT, 'docs/en/home/about.md'), 'utf8')
  )
  assert.equal(en, zh)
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
