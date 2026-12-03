/**
 * 入场动画的会话去重。
 *
 * 默认不开启；宿主统一实现，避免以后每个动画各自往 sessionStorage
 * 写不同键。存储不可用（隐私模式、禁用 cookie）时静默退化为每次播放。
 */

export function getEntrySessionStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage
  } catch (_) {
    return null
  }
}

export function hasPlayedEntry(storage, key) {
  if (!storage || !key) return false
  try {
    return storage.getItem(key) === '1'
  } catch (_) {
    return false
  }
}

export function markEntryPlayed(storage, key) {
  if (!storage || !key) return
  try {
    storage.setItem(key, '1')
  } catch (_) {
    // 存储写入失败不影响入场动画本身。
  }
}
