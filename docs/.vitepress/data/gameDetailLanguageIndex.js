import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDetailLanguage } from '../../../src/features/games/detailLanguage.js'

const GAMES_DIR = fileURLToPath(new URL('../../games', import.meta.url))

/**
 * 只读中文游戏页的 frontmatter，生成 slug → detailLanguage 的索引。
 * 英文 loader 和 config 的构建排除都读这一份，不能各自判断。
 */
export function readGameDetailLanguageIndex() {
  const index = {}

  for (const entry of readdirSync(GAMES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue

    let source
    try {
      source = readFileSync(join(GAMES_DIR, entry.name, 'index.md'), 'utf8')
    } catch {
      continue
    }

    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/)?.[1] || ''
    const declared = frontmatter.match(/^detailLanguage\s*:\s*(.+?)\s*$/m)?.[1]
    const value = declared?.replace(/^['"]|['"]$/g, '').trim()
    index[entry.name] = getDetailLanguage({ detailLanguage: value })
  }

  return index
}

export function getGameSlugFromUrl(url) {
  const path = String(url || '').replace(/^\/en(?=\/)/, '')
  const matched = path.match(/^\/games\/(.+?)\/?$/)
  if (!matched) return null

  try {
    return decodeURIComponent(matched[1])
  } catch {
    return matched[1]
  }
}
