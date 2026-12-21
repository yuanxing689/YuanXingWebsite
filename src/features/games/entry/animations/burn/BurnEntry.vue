<template>
  <!-- 整页燃烧转场：纸面覆盖全屏，点燃后从落点向四周烧穿，露出真实页面 -->
  <div
    v-if="!burned"
    class="burn-intro"
    :class="{ done: fading, igniting: hidingText }"
  >
    <!-- 舞台一：引言；燃烧开始后隐藏，由画布里的纸面文字接管 -->
    <section ref="intro" class="burn-intro__intro" :class="{ hidden: hidingText }">
      <div
        v-for="(l, i) in lines"
        :key="i"
        class="burn-intro__line"
        :style="{ animationDelay: 0.3 + i * 0.8 + 's' }"
      >
        {{ l }}
      </div>
      <slot v-if="!lines.length" />
    </section>

    <div ref="hint" class="burn-intro__hint">{{ hintText }}</div>
    <!-- 纸面、火焰、灰烬和烧穿的洞都画在这块全屏画布上 -->
    <canvas ref="fire" class="burn-intro__fire"></canvas>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { createBurnSound } from './burnSound'

// 入场动画统一契约：只接收 options，只通过 done 结束。
// 会话去重、挂载时机和卸载由 GameEntryOverlay 负责，组件本身不碰存储和路由。
const props = defineProps({
  options: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['done'])

// 文案同时用于 DOM 舞台和画布纸面，保持同一来源。
const lines = computed(() => props.options.lines ?? [])
const hintText = computed(() => props.options.hint || '点 击 点 燃')

const intro = ref(null)
const hint = ref(null)
const fire = ref(null)
const burned = ref(false)
const fading = ref(false)
const hidingText = ref(false)

let canvas, ctx, W, H, DPR, SIM, SW, SH
let burning = false
let rafId = null
let lastT = 0
let watchdogId = null
let fadeTimer = null
let hintTimer = null
let fireSound = null

let noise
let sheetCanvas
let maskCanvas, maskCtx, maskImage
let fireCanvas, fireCtx, fireImage
let ignitions
let GW = 0, GH = 0, CELL = 8
let maxIgnition = 1
let burnLevel = -0.35
let particles = []

// 纸面燃烧的像素分级：低于 EDGE 的格子是半透明的火线，烧穿后完全透明。
const EDGE = 0.055
const BURN_SPEED = 0.0075
const MAX_PARTICLES = 120

function log(...args) {
  if (props.options.debug) console.log('[BurnEntry]', ...args)
}

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2)
  W = window.innerWidth
  H = window.innerHeight
  SIM = DPR
  SW = Math.round(W * SIM)
  SH = Math.round(H * SIM)
  canvas.width = W * DPR
  canvas.height = H * DPR
  canvas.style.width = W + 'px'
  canvas.style.height = H + 'px'
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
  ctx.imageSmoothingEnabled = true
}

/**
 * 让每句引言在可用宽度内保持单行：按最长行的实际渲染宽度等比缩小字号。
 * 直接量 DOM（已含字距），最多收敛三轮；下限 11px 保证还能读。
 */
function fitLines() {
  const stage = intro.value
  if (!stage) return
  const rows = Array.from(stage.querySelectorAll('.burn-intro__line'))
  if (!rows.length) return

  const style = getComputedStyle(stage)
  const available =
    stage.clientWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0')
  if (available <= 0) return

  stage.style.removeProperty('--burn-font-size')
  let size = parseFloat(getComputedStyle(rows[0]).fontSize) || 20
  for (let pass = 0; pass < 3; pass++) {
    const widest = rows.reduce((max, row) => Math.max(max, row.scrollWidth), 0)
    if (widest <= available || size <= 11) break
    size = Math.max(11, size * (available / widest) * 0.985)
    stage.style.setProperty('--burn-font-size', `${size.toFixed(1)}px`)
  }
  log('文字字号', size.toFixed(1), '可用宽', Math.round(available))
}

// 燃烧开始后不再响应尺寸变化，避免把正在燃烧的纸面和画布尺寸改乱。
function onResize() {
  if (burning || fading.value) return
  resize()
  fitLines()
}

function makeNoise() {
  const size = 256, g = new Float32Array(size * size)
  for (let i = 0; i < g.length; i++) g[i] = Math.random()
  const smooth = t => t * t * (3 - 2 * t)
  return (x, y) => {
    const xi = Math.floor(x) & (size - 1), yi = Math.floor(y) & (size - 1)
    const xf = x - Math.floor(x), yf = y - Math.floor(y)
    const a = g[yi * size + xi], b = g[yi * size + ((xi + 1) & (size - 1))]
    const c = g[((yi + 1) & (size - 1)) * size + xi], d = g[((yi + 1) & (size - 1)) * size + ((xi + 1) & (size - 1))]
    const sx = smooth(xf), sy = smooth(yf)
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
  }
}

/** 画一张覆盖全屏的旧纸：暖黑底、灰斑、纤维和暗角，和页面深色背景衔接。 */
function paintPaper(o) {
  const base = o.createLinearGradient(0, 0, SW * 0.25, SH)
  base.addColorStop(0, '#0a0908')
  base.addColorStop(0.5, '#14110e')
  base.addColorStop(1, '#1d1712')
  o.fillStyle = base
  o.fillRect(0, 0, SW, SH)

  // 大块灰斑让纸面不是均匀色块
  for (let i = 0; i < 9; i++) {
    const x = Math.random() * SW
    const y = Math.random() * SH
    const r = (0.18 + Math.random() * 0.34) * Math.max(SW, SH)
    const stain = o.createRadialGradient(x, y, 0, x, y, r)
    stain.addColorStop(0, `rgba(82, 67, 49, ${0.05 + Math.random() * 0.09})`)
    stain.addColorStop(1, 'rgba(82, 67, 49, 0)')
    o.fillStyle = stain
    o.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // 细颗粒与纤维
  for (let i = 0; i < 2200; i++) {
    const warm = i % 3 !== 0
    o.fillStyle = warm
      ? `rgba(216, 202, 178, ${Math.random() * 0.07})`
      : `rgba(38, 31, 24, ${Math.random() * 0.12})`
    o.fillRect(Math.random() * SW, Math.random() * SH, 1 + Math.random() * 2, 1)
  }

  // 暗角压住四周，让纸面中心和引言更聚焦
  const vignette = o.createRadialGradient(
    SW / 2, SH / 2, Math.min(SW, SH) * 0.2,
    SW / 2, SH / 2, Math.max(SW, SH) * 0.75
  )
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)')
  vignette.addColorStop(1, 'rgba(0, 0, 0, .58)')
  o.fillStyle = vignette
  o.fillRect(0, 0, SW, SH)
}

/**
 * 把引言按 DOM 采样后的字号、字距和颜色画进纸面，
 * 这样燃烧时文字和纸是同一张图像，不会被单独抠出来。
 */
function drawQuote(o) {
  let textLines = []
  if (lines.value.length) {
    textLines = lines.value
  } else if (intro.value) {
    const els = intro.value.querySelectorAll('.burn-intro__line')
    textLines = els.length
      ? Array.from(els).map(el => el.textContent.trim())
      : Array.from(intro.value.children).map(el => el.textContent.trim())
  }
  if (!textLines.length) return

  let realSize = Math.max(20, Math.min(W * 0.045, 44)) * SIM
  let realWeight = '400'
  let realFamily = '"PingFang SC","Microsoft YaHei","WenQuanYi Micro Hei",sans-serif'
  let realColor = '#e9e4da'
  let realSpacing = null

  if (intro.value) {
    const sampleEl = intro.value.querySelector('.burn-intro__line') || intro.value.firstElementChild
    if (sampleEl) {
      const cs = window.getComputedStyle(sampleEl)
      if (cs.fontWeight) realWeight = cs.fontWeight
      if (cs.fontFamily) realFamily = cs.fontFamily
      if (cs.color) realColor = cs.color
      const parsedSize = parseFloat(cs.fontSize)
      if (!isNaN(parsedSize)) realSize = parsedSize * SIM
      const parsedSpacing = parseFloat(cs.letterSpacing)
      if (!isNaN(parsedSpacing)) realSpacing = parsedSpacing * SIM
    }
  }

  o.textBaseline = 'top'
  o.fillStyle = realColor
  const spacing = realSpacing ?? realSize * 0.15
  const lineHeight = realSize * 1.5
  const padX = SW * 0.08

  o.font = `${realWeight} ${realSize}px ${realFamily}`

  let totalH = 0
  const wrappedLines = []

  textLines.forEach(text => {
    if (!text) {
      wrappedLines.push('')
      totalH += lineHeight
      return
    }
    let currentLine = ''
    let currentW = 0
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      const chW = o.measureText(ch).width
      if (currentW + chW + spacing > SW - padX * 2 && currentLine.length > 0) {
        wrappedLines.push(currentLine)
        totalH += lineHeight
        currentLine = ch
        currentW = chW + spacing
      } else {
        currentLine += ch
        currentW += chW + spacing
      }
    }
    if (currentLine.length > 0) {
      wrappedLines.push(currentLine)
      totalH += lineHeight
    }
  })

  let startY = (SH - totalH) / 2

  wrappedLines.forEach(lineText => {
    if (!lineText) {
      startY += lineHeight
      return
    }
    let lineW = 0
    for (let i = 0; i < lineText.length; i++) {
      lineW += o.measureText(lineText[i]).width + spacing
    }
    lineW -= spacing

    let x = SW - padX - lineW
    for (let i = 0; i < lineText.length; i++) {
      const ch = lineText[i]
      const chW = o.measureText(ch).width
      if (ch.trim() !== '') o.fillText(ch, x, startY)
      x += chW + spacing
    }
    startY += lineHeight
  })
}

function createSheet() {
  sheetCanvas = document.createElement('canvas')
  sheetCanvas.width = SW
  sheetCanvas.height = SH
  const o = sheetCanvas.getContext('2d')
  paintPaper(o)
  drawQuote(o)
}

/**
 * 粗网格燃烧场：每个格子记录点燃阈值，燃烧等级超过阈值就烧穿。
 * 用低分辨率网格放大绘制，既保留纸张边缘的毛糙感，又避免逐像素处理整屏。
 */
function createBurnField(origin) {
  CELL = Math.max(7, Math.round(Math.min(W, H) / 110))
  GW = Math.ceil(W / CELL)
  GH = Math.ceil(H / CELL)

  maskCanvas = document.createElement('canvas')
  maskCanvas.width = GW
  maskCanvas.height = GH
  maskCtx = maskCanvas.getContext('2d')
  maskImage = maskCtx.createImageData(GW, GH)

  fireCanvas = document.createElement('canvas')
  fireCanvas.width = GW
  fireCanvas.height = GH
  fireCtx = fireCanvas.getContext('2d')
  fireImage = fireCtx.createImageData(GW, GH)

  const md = maskImage.data
  for (let i = 3; i < md.length; i += 4) md[i] = 255

  ignitions = new Float32Array(GW * GH)
  const farthest = Math.hypot(
    Math.max(origin.x, 1 - origin.x),
    Math.max(origin.y, 1 - origin.y)
  ) || 1
  maxIgnition = -Infinity

  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      const idx = y * GW + x
      const nx = (x + 0.5) / GW
      const ny = (y + 0.5) / GH
      const dist = Math.hypot(nx - origin.x, ny - origin.y) / farthest
      const n =
        noise((x * 0.04) + 0.7, (y * 0.04) + 0.7) * 0.36 +
        noise((x * 0.11) + 2.1, (y * 0.11) + 2.1) * 0.12
      const ignition = dist * 0.95 + n - 0.3
      ignitions[idx] = ignition
      if (ignition > maxIgnition) maxIgnition = ignition
    }
  }
}

function spawnParticle(x, y, isAsh) {
  if (particles.length >= MAX_PARTICLES) return
  particles.push({
    x, y,
    vx: (Math.random() - 0.5) * (isAsh ? 1.4 : 1.1),
    vy: -1.2 - Math.random() * (isAsh ? 1.8 : 4.6),
    g: isAsh ? 0.045 : 0.014,
    life: 1,
    decay: isAsh ? 0.008 + Math.random() * 0.012 : 0.02 + Math.random() * 0.025,
    r: isAsh ? 1 + Math.random() * 2.2 : 1.2 + Math.random() * 2,
    isAsh,
    rot: Math.random() * Math.PI,
    rotV: (Math.random() - 0.5) * 0.2
  })
}

/** 更新纸面 mask 与火焰贴图：火线附近半透明，烧穿后 mask 归零。 */
function paintBurnLayers() {
  const md = maskImage.data
  const fd = fireImage.data
  const fireEdge = EDGE * 2.4

  for (let i = 0; i < ignitions.length; i++) {
    const diff = ignitions[i] - burnLevel
    let alpha = 0
    if (diff > EDGE) {
      alpha = 255
    } else if (diff > 0) {
      alpha = Math.round((diff / EDGE) * 255)
    }
    md[i * 4 + 3] = alpha

    let r = 0, g = 0, b = 0, a = 0
    if (diff > 0 && diff < fireEdge) {
      const heat = 1 - diff / fireEdge
      r = 255
      g = 110 + Math.round(145 * heat)
      b = 20 + Math.round(120 * heat * heat)
      a = Math.round(210 * heat)

      // 只在火线附近抛火星/纸灰，避免整屏随机数开销
      if (Math.random() < 0.0055) {
        const x = ((i % GW) + 0.5) * CELL
        const y = (Math.floor(i / GW) + 0.5) * CELL
        spawnParticle(x, y, Math.random() < 0.6)
      }
    }
    fd[i * 4] = r
    fd[i * 4 + 1] = g
    fd[i * 4 + 2] = b
    fd[i * 4 + 3] = a
  }

  maskCtx.putImageData(maskImage, 0, 0)
  fireCtx.putImageData(fireImage, 0, 0)
}

function drawParticles(dt) {
  ctx.globalCompositeOperation = 'lighter'

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]
    pt.x += pt.vx * dt
    pt.y += pt.vy * dt
    pt.vy += pt.g * dt
    pt.life -= pt.decay * dt
    pt.rot += pt.rotV * dt

    if (pt.life <= 0) {
      particles.splice(i, 1)
      continue
    }

    const alpha = Math.max(0, pt.life)
    if (pt.isAsh) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = `rgba(24, 18, 12, ${alpha})`
      ctx.save()
      ctx.translate(pt.x, pt.y)
      ctx.rotate(pt.rot)
      ctx.fillRect(-pt.r, -pt.r, pt.r * 2, pt.r * 1.5)
      ctx.restore()
      ctx.globalCompositeOperation = 'lighter'
    } else {
      const tailX = pt.x - pt.vx * 1.8
      const tailY = pt.y - pt.vy * 1.8
      const grad = ctx.createLinearGradient(pt.x, pt.y, tailX, tailY)
      grad.addColorStop(0, `rgba(255, 246, 200, ${alpha})`)
      grad.addColorStop(0.45, `rgba(255, 150, 40, ${alpha * 0.85})`)
      grad.addColorStop(1, 'rgba(190, 46, 8, 0)')
      ctx.strokeStyle = grad
      ctx.lineCap = 'round'
      ctx.lineWidth = pt.r * 1.4 * (0.5 + pt.life * 0.5)
      ctx.beginPath()
      ctx.moveTo(pt.x, pt.y)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
    }
  }

  ctx.globalCompositeOperation = 'source-over'
}

function drawFrame(dt) {
  ctx.clearRect(0, 0, W, H)
  ctx.globalCompositeOperation = 'source-over'
  ctx.drawImage(sheetCanvas, 0, 0, W, H)

  // 只保留 mask 还有 alpha 的纸面；烧穿的格子直接透出页面
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(maskCanvas, 0, 0, GW, GH, 0, 0, W, H)
  ctx.globalCompositeOperation = 'source-over'

  // 低分辨率火线放大并模糊，得到连续的火焰前沿
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.filter = 'blur(7px)'
  ctx.drawImage(fireCanvas, 0, 0, GW, GH, 0, 0, W, H)
  ctx.restore()

  drawParticles(dt)
}

function tick(now) {
  if (!burning) return
  const dt = Math.min(2.5, (now - lastT) / 16.67 || 1)
  lastT = now

  burnLevel += BURN_SPEED * dt
  paintBurnLayers()
  drawFrame(dt)

  if (burnLevel > maxIgnition + 0.12) {
    finish()
    return
  }
  rafId = requestAnimationFrame(tick)
}

function normalizeOrigin(event) {
  const fallback = { x: 0.7, y: 0.55 }
  if (!event || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) {
    return fallback
  }
  return {
    x: Math.min(0.95, Math.max(0.05, event.clientX / W)),
    y: Math.min(0.95, Math.max(0.05, event.clientY / H))
  }
}

function startBurn(event) {
  if (burning || burned.value || fading.value) return
  log('startBurn 触发')
  if (!fireSound) fireSound = createBurnSound()
  fireSound.start()
  burning = true
  if (hint.value) hint.value.style.display = 'none'

  try {
    createSheet()
    createBurnField(normalizeOrigin(event))
    burnLevel = -0.35
    paintBurnLayers()
    drawFrame(0)
  } catch (error) {
    log('整页燃烧初始化失败：', error)
    finish()
    return
  }

  // 第一帧纸面已经画好，再隐藏 DOM 文字，避免露出页面闪一下
  hidingText.value = true
  lastT = performance.now()

  if (watchdogId) clearTimeout(watchdogId)
  watchdogId = setTimeout(() => {
    if (burning) {
      log('看门狗触发，强制收尾')
      finish()
    }
  }, 8000)

  rafId = requestAnimationFrame(tick)
}

function finish() {
  if (fading.value || burned.value) return
  if (watchdogId) {
    clearTimeout(watchdogId)
    watchdogId = null
  }
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  burning = false
  fading.value = true

  const fade = Number(props.options.fade) > 0 ? Number(props.options.fade) : 700
  fireSound?.fadeOut(fade)
  fadeTimer = setTimeout(() => {
    burned.value = true
    emit('done')
    if (props.options.autoScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, fade)
}

function onKey(event) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    startBurn(event)
  }
}

onMounted(async () => {
  await nextTick()
  canvas = fire.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  noise = makeNoise()
  resize()
  fitLines()

  window.addEventListener('resize', onResize)
  document.addEventListener('click', startBurn)
  document.addEventListener('keydown', onKey)
  hintTimer = setTimeout(() => hint.value && hint.value.classList.add('show'), 3200)

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    // 减少动态效果直接呈现终态：不点燃纸面，快速淡出后露出页面
    if (hintTimer) {
      clearTimeout(hintTimer)
      hintTimer = null
    }
    hidingText.value = true
    if (hint.value) hint.value.style.display = 'none'
    fadeTimer = setTimeout(finish, 60)
  }
  if (!reduceMotion && !fireSound) {
    fireSound = createBurnSound()
    fireSound.prepare()
  }
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  if (watchdogId) clearTimeout(watchdogId)
  if (fadeTimer) clearTimeout(fadeTimer)
  if (hintTimer) clearTimeout(hintTimer)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('click', startBurn)
  document.removeEventListener('keydown', onKey)
  if (fireSound) {
    fireSound.stop()
    fireSound = null
  }
})
</script>

<style src="./burn.css"></style>
