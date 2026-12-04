<template>
  <!-- 燃烧转场层：纯叠加浮层，播完自身淡出并卸载，不影响页面任何原有逻辑 -->
  <div v-if="!burned" class="burn-intro" :class="{ done: fading }">
    <!-- 舞台一：引言 -->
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

    <div ref="hint" class="burn-intro__hint">点 击 点 燃</div>
    <!-- 火焰层 + 燃烧痕迹层 -->
    <canvas ref="fire" class="burn-intro__fire"></canvas>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'

// 入场动画统一契约：只接收 options，只通过 done 结束。
// 会话去重、挂载时机和卸载由 GameEntryOverlay 负责，组件本身不碰存储和路由。
const props = defineProps({
  options: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['done'])

// 文案同时用于 DOM 舞台和 canvas 采样，保持同一来源。
const lines = computed(() => props.options.lines ?? [])

const intro = ref(null)
const hint = ref(null)
const fire = ref(null)
const burned = ref(false)
const fading = ref(false)
const hidingText = ref(false)

let canvas, ctx, W, H, DPR
let burning = false
let imgData, ignitions, burnLevel = 0
let particles = []
let rafId = null
let lastT = 0
let watchdogId = null

// 运算分辨率：跟物理像素对齐（上限 2 倍），绘制时 1:1 不再放大，文字才清晰
let SIM = 1
// 燃烧边缘宽度：加宽后火线更厚，灼烧的过程看得更清楚
const EDGE = 0.09
const MAX_PARTICLES = 90
let simCanvas, simCtx, SW, SH
let outImg = null, out32 = null
let simAlpha = null

// ★ 包围盒区域（用于只遍历文字所在的像素，极大幅度提升性能）
let minX = 0, maxX = 0, minY = 0, maxY = 0

function log(...args) {
  if (props.options.debug) console.log('[BurnEntry]', ...args)
}

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2)
  W = window.innerWidth
  H = window.innerHeight
  
  // 主画布
  canvas.width = W * DPR
  canvas.height = H * DPR
  canvas.style.width = W + 'px'
  canvas.style.height = H + 'px'
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
  
  // 运算画布：按物理像素算，文字在画布上就是物理分辨率，不再被放大
  SIM = DPR
  SW = Math.round(W * SIM)
  SH = Math.round(H * SIM)
  if (!simCanvas) simCanvas = document.createElement('canvas')
  simCanvas.width = SW
  simCanvas.height = SH
  simCtx = simCanvas.getContext('2d', { willReadFrequently: true })
  outImg = ctx.createImageData(SW, SH)
  out32 = new Uint32Array(outImg.data.buffer)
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

// 视口变化时字号要重新收敛，否则窄屏会溢出
function onResize() {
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
let noise

function captureText() {
  const off = document.createElement('canvas')
  off.width = SW
  off.height = SH
  const o = off.getContext('2d')
  o.clearRect(0, 0, SW, SH)
  o.textBaseline = 'top'

  let textLines = []
  if (lines.value.length) {
    textLines = lines.value
  } else if (intro.value) {
    const els = intro.value.querySelectorAll('.burn-intro__line')
    textLines = els.length 
      ? Array.from(els).map(el => el.textContent.trim())
      : Array.from(intro.value.children).map(el => el.textContent.trim())
  }

  // 所有尺寸都按运算分辨率放大，画出来才是物理像素级的清晰度
  let realSize = Math.max(20, Math.min(W * 0.045, 44)) * SIM
  let realWeight = '400'
  let realFamily = '"PingFang SC","Microsoft YaHei","WenQuanYi Micro Hei",sans-serif'
  let realColor = '#e9e4da'
  // 字距也按 DOM 采样：手机端会收紧，采样值不跟随就会与页面错位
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

  return o.getImageData(0, 0, SW, SH)
}

// ★ 灰烬（飘落的纸灰）与火星
function spawnParticle(x, y, isAsh) {
  particles.push({
    x, y,
    // 火苗基本只往上窜，横向只带一点飘移；灰烬是被气流托起的碎屑，慢慢飘
    vx: (Math.random() - 0.5) * (isAsh ? 1.1 : 1),
    vy: -1.1 - Math.random() * (isAsh ? 1.5 : 4.4),
    g: isAsh ? 0.05 : 0.014,
    life: 1,
    decay: isAsh ? 0.008 + Math.random() * 0.014 : 0.024 + Math.random() * 0.026,
    r: isAsh ? 1 + Math.random() * 2.2 : 1.2 + Math.random() * 2,
    isAsh,
    flick: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI,
    rotV: (Math.random() - 0.5) * 0.2
  })
}

function startBurn() {
  if (burning || burned.value) return
  log('startBurn 触发')
  burning = true
  if (hint.value) hint.value.style.display = 'none'

  try {
    imgData = captureText()
  } catch (e) {
    log('captureText 异常：', e)
    imgData = null
  }

  let hasText = false
  if (imgData) {
    const d = imgData.data
    for (let i = 3; i < d.length; i += 4) { if (d[i] > 10) { hasText = true; break } }
  }
  if (!hasText) {
    burning = false
    finish()
    return
  }

  hidingText.value = true
  const { data } = imgData
  
  simAlpha = new Uint8Array(SW * SH)
  for (let i = 0; i < simAlpha.length; i++) {
    simAlpha[i] = data[i * 4 + 3]
  }
  
  // ★ 计算包围盒（大幅提升性能的核心）
  minX = SW; maxX = 0; minY = SH; maxY = 0;
  ignitions = new Float32Array(SW * SH)
  
  for (let y = 0; y < SH; y++) {
    for (let x = 0; x < SW; x++) {
      const idx = y * SW + x
      if (simAlpha[idx] > 10) {
        // 更新包围盒
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y

        // 纸张燃烧的蔓延逻辑：自下而上 + 噪点扰动（频率按运算分辨率归一，换屏效果一致）
        const n =
          noise((x * 0.03) / SIM, (y * 0.03) / SIM) * 0.5 +
          noise((x * 0.1) / SIM, (y * 0.1) / SIM) * 0.2
        ignitions[idx] = (y / SH) + n - 0.15
      } else {
        ignitions[idx] = Infinity
      }
    }
  }
  
  // 预留一点边界
  minX = Math.max(0, minX - 20); maxX = Math.min(SW - 1, maxX + 20);
  minY = Math.max(0, minY - 20); maxY = Math.min(SH - 1, maxY + 20);

  burnLevel = -0.1
  lastT = performance.now()

  if (watchdogId) clearTimeout(watchdogId)
  watchdogId = setTimeout(() => {
    if (burning) { log('看门狗触发，强制收尾'); finish() }
  }, 6000)

  rafId = requestAnimationFrame(tick)
}

function tick(now) {
  if (!burning) return
  const dt = Math.min(2.5, (now - lastT) / 16.67 || 1)
  lastT = now
  
  // 燃烧速度
  burnLevel += 0.006 * dt
  const od32 = out32
  // 只清包围盒：框外像素从来没被写过，一直是透明的，不必每帧整屏清零
  for (let y = minY; y <= maxY; y++) {
    od32.fill(0, y * SW + minX, y * SW + maxX + 1)
  }
  let alive = 0

  // ★ 只遍历包围盒内部的像素，比全屏遍历快 10 倍以上
  for (let y = minY; y <= maxY; y++) {
    const yOffset = y * SW
    for (let x = minX; x <= maxX; x++) {
      const idx = yOffset + x
      const ig = ignitions[idx]
      if (ig === Infinity) continue
      const diff = ig - burnLevel
      let r, g, b, a

      if (diff > EDGE * 1.9) {
        // 1. 远离火焰：原本的偏白文字
        r = 240; g = 235; b = 225; a = simAlpha[idx]
        alive++
      } else if (diff > EDGE * 1.15) {
        // 2. 预热区：纸着火前会先被烤黄、泛橙，这样烧起来才有前兆
        const k = (diff - EDGE * 1.15) / (EDGE * 0.75)
        r = 240
        g = 235 - 105 * (1 - k)
        b = 225 - 178 * (1 - k)
        a = simAlpha[idx]
        alive++
      } else if (diff > 0) {
        // 3. 火焰前沿：白热 → 亮黄 → 橙 → 暗红余烬，并逐帧轻微抖动
        const t = diff / (EDGE * 1.15)
        const fl = 0.9 + 0.1 * Math.sin(now * 0.014 + x * 0.6 + y * 0.9)
        if (t > 0.72) {
          r = 255; g = 248; b = 214
        } else if (t > 0.5) {
          const k = (0.72 - t) / 0.22
          r = 255; g = 248 - 34 * k; b = 214 - 104 * k
        } else if (t > 0.28) {
          const k = (0.5 - t) / 0.22
          r = 255; g = 214 - 84 * k; b = 110 - 80 * k
        } else if (t > 0.12) {
          const k = (0.28 - t) / 0.16
          r = 255 - 55 * k; g = 130 - 82 * k; b = 30 - 18 * k
        } else {
          const k = t / 0.12
          r = 200 - 110 * k; g = 48 - 30 * k; b = 12 - 6 * k
        }
        r = r * fl; g = g * fl; b = b * fl
        // 火焰略微溢出文字轮廓，看起来是"字在烧"而不是"字变色"
        a = Math.min(255, (simAlpha[idx] * 1.4) | 0)

        // 抛出灰烬和火苗（粒子画在主画布的 CSS 像素坐标系里，坐标要换算回去）
        if (Math.random() < 0.011) {
          spawnParticle(x / SIM, y / SIM, Math.random() < 0.55)
        }
      } else {
        // 4. 烧毁区域：保留残缺的焦炭感（随机噪点灰烬）
        const n = noise((x * 0.1) / SIM, (y * 0.1) / SIM)
        if (n > 0.55) {
          r = 15; g = 10; b = 5; a = (simAlpha[idx] * 0.4) | 0;
        } else {
          a = 0;
        }
      }
      
      od32[idx] = (a << 24) | (b << 16) | (g << 8) | r
    }
  }

  // 只提交包围盒区域：运算分辨率提高后整屏提交太贵
  simCtx.putImageData(outImg, 0, 0, minX, minY, maxX - minX + 1, maxY - minY + 1)
  ctx.clearRect(0, 0, W, H)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(simCanvas, 0, 0, SW, SH, 0, 0, W, H)

  // 粒子层渲染 (去掉了全局背景闪烁)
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

    const a = Math.max(0, pt.life)

    if (pt.isAsh) {
      // 灰烬：像碎纸片一样旋转、飘落，使用 source-over 正常混合
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = `rgba(20, 15, 10, ${a})`
      ctx.save()
      ctx.translate(pt.x, pt.y)
      ctx.rotate(pt.rot)
      ctx.fillRect(-pt.r, -pt.r, pt.r * 2, pt.r * 1.5)
      ctx.restore()
      ctx.globalCompositeOperation = 'lighter'
    } else {
      // 火苗：沿速度方向拉长的一小束光，根部亮黄、尾端渐隐到透明，
      // 拖尾长度跟着速度走，比一个圆点更像火焰
      const tailX = pt.x - pt.vx * 1.8
      const tailY = pt.y - pt.vy * 1.8
      const grad = ctx.createLinearGradient(pt.x, pt.y, tailX, tailY)
      grad.addColorStop(0, `rgba(255, 246, 200, ${a})`)
      grad.addColorStop(0.45, `rgba(255, 150, 40, ${a * 0.85})`)
      grad.addColorStop(1, 'rgba(190, 46, 8, 0)')

      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 1
      ctx.strokeStyle = grad
      ctx.lineCap = 'round'
      ctx.lineWidth = pt.r * 1.4 * (0.5 + pt.life * 0.5)
      ctx.beginPath()
      ctx.moveTo(pt.x, pt.y)
      ctx.lineTo(tailX, tailY)
      ctx.stroke()
      ctx.globalCompositeOperation = 'source-over'
    }
  }
  
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1

  if (alive > 0 || particles.length > 0) {
    rafId = requestAnimationFrame(tick)
  } else {
    ctx.clearRect(0, 0, W, H)
    finish()
  }
}

function finish() {
  if (watchdogId) { clearTimeout(watchdogId); watchdogId = null }
  burning = false
  fading.value = true
  setTimeout(() => {
    burned.value = true
    emit('done')
    if (props.options.autoScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, 700)
}

function onKey(e) { if (e.key === 'Enter' || e.key === ' ') startBurn() }

function onTap(e) {
  e.stopPropagation()
  e.preventDefault()
  startBurn()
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
  setTimeout(() => hint.value && hint.value.classList.add('show'), 3200)
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  if (watchdogId) clearTimeout(watchdogId)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('click', startBurn)
  document.removeEventListener('keydown', onKey)
})
</script>

<style src="./burn.css"></style>
