import fireSoundUrl from './burn-fire.mp3'

/**
 * 燃烧音效：点击点燃后循环播放，动画收尾时随淡出一起结束。
 * 自动播放被拦截时静默失败，不阻塞燃烧动画。
 */
export function createBurnSound({ volume = .55 } = {}) {
  let audio = null
  let frame = null
  let fadingOut = false
  let stopped = false

  const targetVolume = Math.max(0, Math.min(1, volume))

  function cancelFrame() {
    if (frame) cancelAnimationFrame(frame)
    frame = null
  }

  function fadeTo(to, duration, done) {
    if (!audio) return
    const node = audio
    const from = node.volume
    const startedAt = performance.now()
    const span = Math.max(16, duration)
    cancelFrame()
    const step = (now) => {
      if (audio !== node) return
      const progress = Math.min(1, (now - startedAt) / span)
      node.volume = Math.max(0, Math.min(1, from + (to - from) * progress))
      if (progress < 1) {
        frame = requestAnimationFrame(step)
        return
      }
      frame = null
      if (done) done()
    }
    frame = requestAnimationFrame(step)
  }

  function prepare() {
    if (stopped || audio || typeof window === 'undefined') return false
    audio = new Audio(fireSoundUrl)
    audio.loop = true
    audio.preload = 'auto'
    audio.volume = 0
    audio.load()
    return true
  }

  function start() {
    if (stopped) return false
    if (!audio && !prepare()) return false
    audio.volume = 0
    const attempt = audio.play()
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {})
    fadeTo(targetVolume, 220)
    return true
  }

  function fadeOut(duration = 700) {
    if (!audio || fadingOut) return
    fadingOut = true
    fadeTo(0, duration, () => {
      if (!audio) return
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audio = null
      fadingOut = false
    })
  }

  function stop() {
    stopped = true
    cancelFrame()
    fadingOut = false
    if (!audio) return
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    audio = null
  }

  return { prepare, start, fadeOut, stop }
}
