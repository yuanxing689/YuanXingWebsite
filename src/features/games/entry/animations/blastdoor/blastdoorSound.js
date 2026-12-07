import doorSoundUrl from './blastdoor-door.mp3'
import circuitSoundUrl from './blastdoor-circuit.mp3'
import gearSoundUrl from './blastdoor-gear.mp3'
import clangSoundUrl from './blastdoor-clang.mp3'

/**
 * 机械闸门音效：
 * - 电路音效从挂载开始，充能结束、电路汇聚时收尾。
 * - 齿轮音效覆盖整个旋转阶段，齿轮停下时淡出。
 * - 电梯门 MP3 在门叶开始移动时播放。
 * 浏览器自动播放策略可能拦截没有用户手势的加载；失败时静默退出。
 */
export function createBlastdoorSound({
  doorDelay = 0,
  doorVolume = .85,
  circuitDuration = 3030,
  circuitVolume = .245, // 在原 0.49 基础上再降低 50%
  gearDuration = 3630,
  gearVolume = .7, // 回退到上次修改前的音量
  clangDelay = 0,
  clangVolume = .98 // 在原 0.7 基础上提高 40%
} = {}) {
  let doorAudio = null
  let circuitAudio = null
  let gearAudio = null
  let clangAudio = null
  let doorTimer = null
  let circuitStopTimer = null
  let gearStopTimer = null
  let gearFadeFrame = null
  let clangTimer = null
  let doorFadeTimer = null
  let doorFadeFrame = null
  let doorDurationMs = 0
  let doorStarted = false
  let stopped = false

  function play(audio) {
    if (!audio || stopped) return
    const attempt = audio.play()
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {})
  }

  function dispose(audio) {
    if (!audio) return
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }

  function startGearFade() {
    if (!gearAudio || stopped) return
    const from = gearAudio.volume
    const startedAt = performance.now()
    const fadeDuration = 120
    const step = (now) => {
      if (!gearAudio || stopped) return
      const progress = Math.min(1, (now - startedAt) / fadeDuration)
      gearAudio.volume = from * (1 - progress)
      if (progress < 1) {
        gearFadeFrame = requestAnimationFrame(step)
        return
      }
      gearFadeFrame = null
      gearAudio.pause()
      gearAudio.currentTime = 0
    }
    gearFadeFrame = requestAnimationFrame(step)
  }

  function fadeDoorOut(duration = 400) {
    if (!doorAudio) return
    const node = doorAudio
    const from = node.volume
    const startedAt = performance.now()
    const step = (now) => {
      if (stopped || doorAudio !== node) return
      const progress = Math.min(1, (now - startedAt) / duration)
      node.volume = from * (1 - progress)
      if (progress < 1) {
        doorFadeFrame = requestAnimationFrame(step)
        return
      }
      doorFadeFrame = null
      node.pause()
      node.removeAttribute('src')
      node.load()
      doorAudio = null
    }
    doorFadeFrame = requestAnimationFrame(step)
  }

  function scheduleDoorFade() {
    if (!doorStarted || doorFadeTimer || doorDurationMs <= 400) return
    doorFadeTimer = setTimeout(() => {
      doorFadeTimer = null
      fadeDoorOut(400)
    }, Math.max(0, doorDurationMs - 400))
  }

  function start() {
    if (stopped || typeof window === 'undefined') return false

    circuitAudio = new Audio(circuitSoundUrl)
    circuitAudio.preload = 'auto'
    circuitAudio.loop = false
    circuitAudio.volume = Math.max(0, Math.min(1, circuitVolume))
    circuitAudio.load()
    play(circuitAudio)

    // 文件本身约 3.03s；给 30ms 余量，避免不同设备上提前截断
    circuitStopTimer = setTimeout(() => {
      circuitStopTimer = null
      if (!circuitAudio) return
      circuitAudio.pause()
      circuitAudio.currentTime = 0
    }, Math.max(0, circuitDuration + 30))

    gearAudio = new Audio(gearSoundUrl)
    gearAudio.preload = 'auto'
    gearAudio.loop = true
    gearAudio.volume = Math.max(0, Math.min(1, gearVolume))
    gearAudio.load()
    play(gearAudio)

    // 在齿轮停止前 120ms 开始淡出，正好在旋转结束时静音
    gearStopTimer = setTimeout(startGearFade, Math.max(0, gearDuration - 120))

    doorAudio = new Audio(doorSoundUrl)
    doorAudio.preload = 'auto'
    doorAudio.volume = Math.max(0, Math.min(1, doorVolume))
    doorAudio.addEventListener('loadedmetadata', () => {
      if (!doorAudio || !Number.isFinite(doorAudio.duration)) return
      doorDurationMs = doorAudio.duration * 1000
      scheduleDoorFade()
    }, { once: true })
    doorAudio.load()
    doorTimer = setTimeout(() => {
      doorTimer = null
      doorStarted = true
      play(doorAudio)
      scheduleDoorFade()
    }, Math.max(0, doorDelay))

    // 齿轮停下、门叶开始移动的瞬间补一记金属撞击
    clangAudio = new Audio(clangSoundUrl)
    clangAudio.preload = 'auto'
    clangAudio.volume = Math.max(0, Math.min(1, clangVolume))
    clangAudio.load()
    clangTimer = setTimeout(() => {
      clangTimer = null
      play(clangAudio)
    }, Math.max(0, clangDelay))

    return true
  }

  function stop() {
    stopped = true
    if (doorTimer) clearTimeout(doorTimer)
    if (circuitStopTimer) clearTimeout(circuitStopTimer)
    if (gearStopTimer) clearTimeout(gearStopTimer)
    if (gearFadeFrame) cancelAnimationFrame(gearFadeFrame)
    if (clangTimer) clearTimeout(clangTimer)
    if (doorFadeTimer) clearTimeout(doorFadeTimer)
    if (doorFadeFrame) cancelAnimationFrame(doorFadeFrame)
    doorTimer = null
    circuitStopTimer = null
    gearStopTimer = null
    gearFadeFrame = null
    clangTimer = null
    doorFadeTimer = null
    doorFadeFrame = null
    dispose(circuitAudio)
    dispose(gearAudio)
    dispose(doorAudio)
    dispose(clangAudio)
    circuitAudio = null
    gearAudio = null
    doorAudio = null
    clangAudio = null
  }

  return { start, stop }
}
