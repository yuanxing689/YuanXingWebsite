<template>
  <!-- 黑泪浪潮转场层：裂口划开 → 粘稠泪滴拉丝坠落 → 沥青液面上涨并铺满 -->
  <div ref="root" class="tearwave" :class="{ done: fading }" :style="cssVars">
    <!-- 共用渐变宿主：只占 0×0，不能 display:none，否则部分浏览器取不到渐变 -->
    <svg class="tearwave__defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient :id="`${uid}-vent`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#6b657d" />
          <stop offset=".5" stop-color="#c9c2dc" />
          <stop offset="1" stop-color="#f6f3fd" />
        </linearGradient>
        <radialGradient :id="`${uid}-glow`">
          <stop offset="0" stop-color="#c4bcd8" stop-opacity=".6" />
          <stop offset="1" stop-color="#c4bcd8" stop-opacity="0" />
        </radialGradient>
        <radialGradient :id="`${uid}-bead`" cx=".34" cy=".3" r=".9">
          <stop offset="0" stop-color="#5a536e" />
          <stop offset=".42" stop-color="#241f2e" />
          <stop offset="1" stop-color="#09070d" />
        </radialGradient>
      </defs>
    </svg>

    <!-- 裂口：斜柳叶形的伤口，泪从下缘滴出 -->
    <svg class="tearwave__vent" viewBox="0 -4 60 26" aria-hidden="true">
      <ellipse class="tearwave__vent-glow" :fill="`url(#${uid}-glow)`" cx="30" cy="8" rx="30" ry="13" />
      <path class="tearwave__vent-path" :fill="`url(#${uid}-vent)`" d="M2 6 C18 -3 40 3 58 18 C40 11 16 7 2 6 Z" />
    </svg>

    <!-- 泪丝：被坠落的泪滴从裂口拉出，液面涨到半高前收回 -->
    <svg class="tearwave__thread" viewBox="0 0 8 1000" preserveAspectRatio="none" aria-hidden="true">
      <path class="tearwave__thread-core" d="M4 0 L4 1000" />
      <path class="tearwave__thread-gloss" d="M2.6 0 L2.6 1000" />
    </svg>

    <!-- 泪滴：先膨胀成梨形，再被拉丝、分节坠落 -->
    <svg
      v-for="bead in 3"
      :key="bead"
      class="tearwave__bead"
      :class="`tearwave__bead--${bead}`"
      viewBox="-20 0 40 78"
      aria-hidden="true"
    >
      <path
        class="tearwave__bead-body"
        :fill="`url(#${uid}-bead)`"
        d="M0 0 C-4 22 -17 38 -17 56 C-17 72 -9 78 0 78 C9 78 17 72 17 56 C17 38 4 22 0 0 Z"
      />
      <ellipse class="tearwave__bead-glint" cx="-5.5" cy="47" rx="3.6" ry="6.5" transform="rotate(-16 -5.5 47)" />
    </svg>

    <!-- 浪潮后层：同一条轮廓抬高 10px 的亮边，先一步冒头，表现液面的厚度 -->
    <div class="tearwave__flood tearwave__flood--back" aria-hidden="true">
      <div class="tearwave__stage" :style="stageStyle">
        <div class="tearwave__sheet" :style="{ clipPath: `path('${back.closed}')` }">
          <div class="tearwave__skin"></div>
        </div>
      </div>
    </div>

    <!-- 浪潮前层：液面主体，皱纹贴图 + 边缘下的暗带 -->
    <div class="tearwave__flood tearwave__flood--front" aria-hidden="true">
      <div class="tearwave__stage" :style="stageStyle">
        <div class="tearwave__sheet" :style="{ clipPath: `path('${front.closed}')` }">
          <div class="tearwave__skin"></div>
          <canvas ref="grain" class="tearwave__grain"></canvas>
          <svg class="tearwave__shade" :viewBox="viewBox" preserveAspectRatio="none">
            <path class="tearwave__shade-line tearwave__shade-line--wide" :d="front.crest" />
            <path class="tearwave__shade-line tearwave__shade-line--mid" :d="front.crest" />
            <path class="tearwave__shade-line tearwave__shade-line--core" :d="front.crest" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { buildCrestPaths, createInkTile, CREST_PROFILES, INK_TILE } from './tearwaveTexture.js'

// 入场动画统一契约：只接收 options，只通过 done 结束。
// 会话去重、挂载时机和卸载由 GameEntryOverlay 负责，组件本身不碰存储和路由。
const props = defineProps({
  options: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['done'])

// 窄屏时轮廓保持最小宽度并居中溢出，避免鼓包被压扁成密集尖刺。
const MIN_CREST_WIDTH = 980
// 后层液面比前层早冒头的时间（毫秒）。
const BACK_LEAD = 50
// 前后两层共用同一个随机种子，形状才完全平行。
const CREST_SEED = 7
// 封面独狼眼睛在原图中的相对坐标（由像素分析得到），让裂口贴住背景上的眼睛。
const EYE_SOURCE = { x: 0.598, y: 0.31 }

const uid = (useId() || 'tw').replace(/[^a-zA-Z0-9-]/g, '')
const root = ref(null)
const grain = ref(null)
const fading = ref(false)
// 初始为 0：首屏（含 SSR）不依赖 window，挂载后再测量视口。
const viewport = ref({ width: 0, height: 0 })
// 裂口在视口中的位置（像素）；拿不到封面时退回默认百分比。
const ventBox = ref(null)
let inkTile = null

let finishTimer = null
let doneTimer = null
let textureTimer = null
let resizeFrame = 0
let observer = null

function positiveNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

// eyeOpenDuration 控制“裂口划开并挤出第一滴泪”，参数名沿用以兼容已有内容。
const eyeOpen = computed(() => positiveNumber(props.options.eyeOpenDuration, 1400))
const tearFlow = computed(() => positiveNumber(props.options.tearDuration, 1800))
const waveRise = computed(() => positiveNumber(props.options.waveDuration, 2200))
const holdAfter = computed(() => Math.max(0, Number(props.options.holdAfter) || 0))
const fade = computed(() => positiveNumber(props.options.fade, 700))

// 泪丝流到 62% 时液面从底部起步。
const waveDelay = computed(() => eyeOpen.value + tearFlow.value * 0.62)

const crestWidth = computed(() => Math.max(viewport.value.width, MIN_CREST_WIDTH))
// 基线在视口上方的余量：至少 160px，并随视口高度留足最高尖爪（22vh 再被后层拉伸）的空间。
const crestPad = computed(() => Math.max(160, Math.round(viewport.value.height * 0.28)))
const crestHeight = computed(() => viewport.value.height + crestPad.value)
const stageStyle = computed(() => ({
  left: `${(viewport.value.width - crestWidth.value) / 2}px`,
  width: `${crestWidth.value}px`,
  height: `${crestHeight.value}px`
}))
const viewBox = computed(() => `0 0 ${crestWidth.value} ${crestHeight.value}`)
const buildCrest = (profile) =>
  buildCrestPaths(
    crestWidth.value,
    viewport.value.height,
    crestPad.value,
    crestHeight.value,
    CREST_SEED,
    profile
  )
const front = computed(() => buildCrest(CREST_PROFILES.front))
const back = computed(() => buildCrest(CREST_PROFILES.back))

// CSS 变量驱动各阶段时序，保证 JS 的结束时机与画面进度一致。
const cssVars = computed(() => {
  const ventMs = Math.max(140, Math.round(eyeOpen.value * 0.13))
  const box = ventBox.value
  return {
    // 裂口位置优先对齐封面狼眼，拿不到封面时退回视口中央偏上
    '--vent-x': box ? `${box.x}px` : '50%',
    '--vent-y': box ? `${box.y}px` : '34%',
    '--vent-w': box ? `${box.w}px` : 'clamp(34px, 7.6vh, 84px)',
    '--vent-delay': `${Math.round(eyeOpen.value * 0.28)}ms`,
    '--vent-duration': `${ventMs}ms`,
    '--swell-delay': `${Math.round(eyeOpen.value * 0.57)}ms`,
    '--swell-duration': `${Math.round(eyeOpen.value * 0.43)}ms`,
    '--fall-delay': `${eyeOpen.value}ms`,
    '--fall-duration': `${Math.round(tearFlow.value * 0.9)}ms`,
    '--drip-duration': `${Math.round(tearFlow.value * 0.55)}ms`,
    '--drip-2-delay': `${Math.round(eyeOpen.value + tearFlow.value * 0.16)}ms`,
    '--drip-3-delay': `${Math.round(eyeOpen.value + tearFlow.value * 0.38)}ms`,
    // 泪丝与泪滴同一个时长同步拉长；液面开始淡入时，眼睛和泪丝一起直接淡出，不做反向收回。
    '--thread-duration': `${Math.round(tearFlow.value * 0.9)}ms`,
    '--fade-out-delay': `${Math.round(waveDelay.value)}ms`,
    '--fade-out-duration': `${Math.round(Math.max(280, waveRise.value * 0.2))}ms`,
    '--wave-delay': `${Math.round(waveDelay.value)}ms`,
    '--wave-duration': `${waveRise.value}ms`,
    '--wave-lead': `${BACK_LEAD}ms`,
    '--crest-pad': `${crestPad.value}px`,
    '--flood-height': `${crestHeight.value}px`,
    '--fade-duration': `${fade.value}ms`
  }
})

function log(...args) {
  if (props.options.debug) console.log('[TearwaveEntry]', ...args)
}

/**
 * 把皱纹贴图铺满整个液面。用 createPattern 放大填充：连续采样没有 CSS 背景平铺的接缝；
 * 两遍缩放与偏移都不同，周期互相错开，大屏上也看不出重复。
 */
function paintGrain() {
  const canvas = grain.value
  if (!canvas || !inkTile) return
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height) return

  // 纹理本来就柔和，最多按 1.5 倍像素比绘制，省一半位图内存。
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const context = canvas.getContext('2d')
  if (!context) return
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.clearRect(0, 0, width, height)

  const pattern = context.createPattern(inkTile, 'repeat')
  if (!pattern) return
  const unit = Math.max(40, viewport.value.height * 0.085)
  const base = unit / (INK_TILE.size / INK_TILE.period)
  // 两遍势均力敌且其中一遍旋转，图案互相干扰，看不出任何一遍的周期
  const passes = [
    { scale: base, rotate: 0, offsetX: 0, offsetY: 0, alpha: 0.72 },
    { scale: base * 1.73, rotate: 0.4, offsetX: unit * 2.3, offsetY: unit * 1.4, alpha: 0.6 }
  ]
  // 以画布中心为基准铺满：旋转后也用一个内接圆直径的正方形覆盖整块画布
  const centerX = width / 2
  const centerY = height / 2
  const radius = Math.hypot(width, height) / 2
  for (const pass of passes) {
    context.save()
    context.globalAlpha = pass.alpha
    context.translate(centerX + pass.offsetX, centerY + pass.offsetY)
    context.rotate(pass.rotate)
    context.scale(pass.scale, pass.scale)
    context.fillStyle = pattern
    context.fillRect(-radius / pass.scale, -radius / pass.scale, (radius * 2) / pass.scale, (radius * 2) / pass.scale)
    context.restore()
  }
}

/**
 * 按 object-fit: cover 把封面原图上的狼眼比例坐标换算成视口像素坐标，
 * 让裂口正好压在背景封面的眼睛上。封面尚未解码时等加载完成再定位一次。
 */
function locateVent() {
  const cover = document.querySelector('.game-article-hero__cover')
  if (!cover) {
    ventBox.value = null
    return
  }
  if (!cover.naturalWidth || !cover.naturalHeight) {
    cover.addEventListener('load', locateVent, { once: true })
    return
  }

  const rect = cover.getBoundingClientRect()
  // 封面不在视口内时退回默认位置，避免裂口和眼泪掉到看不见的地方。
  if (rect.bottom <= 0 || rect.top >= viewport.value.height) {
    ventBox.value = null
    return
  }

  const scale = Math.max(rect.width / cover.naturalWidth, rect.height / cover.naturalHeight)
  const drawnW = cover.naturalWidth * scale
  const drawnH = cover.naturalHeight * scale
  const cropX = (drawnW - rect.width) / 2
  const cropY = (drawnH - rect.height) / 2

  ventBox.value = {
    x: rect.left + EYE_SOURCE.x * drawnW - cropX,
    y: rect.top + EYE_SOURCE.y * drawnH - cropY,
    w: Math.max(34, Math.min(96, drawnW * 0.075))
  }
}

function measure() {
  viewport.value = { width: root.value.clientWidth, height: root.value.clientHeight }
  locateVent()
}

function scheduleMeasure() {
  if (resizeFrame) return
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0
    measure()
  })
}

function finish() {
  fading.value = true
  doneTimer = setTimeout(() => {
    emit('done')
    log('done 已派发，浮层卸载')
  }, fade.value)
}

// 视口变了贴图要重铺；等 DOM 按新尺寸排好再画。
watch([crestWidth, crestHeight], () => {
  if (inkTile) nextTick(paintGrain)
})

onMounted(() => {
  measure()
  // 只观察自身尺寸：旋转屏幕或调整窗口时轮廓按新视口重建，不占用全局 resize 监听。
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(scheduleMeasure)
    observer.observe(root.value)
  }

  // 皱纹贴图在首帧之后同步生成；液面要到泪丝流到 62% 才出现，这段时间足够。
  // 失败则退化为纯色液面。
  textureTimer = setTimeout(() => {
    try {
      inkTile = createInkTile()
    } catch (error) {
      log('皱纹贴图生成失败，退化为纯色液面', error)
    }
    nextTick(paintGrain)
  }, 0)

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    // 减少动态效果直接呈现终态，不播放过程。
    finishTimer = setTimeout(finish, 60)
    return
  }
  // 液面在泪丝流到 62% 时起步，覆盖满屏用时即 waveRise。
  const total = waveDelay.value + waveRise.value + 300 + holdAfter.value
  log('总时长', total)
  finishTimer = setTimeout(finish, total)
})

onBeforeUnmount(() => {
  if (finishTimer) clearTimeout(finishTimer)
  if (doneTimer) clearTimeout(doneTimer)
  if (textureTimer) clearTimeout(textureTimer)
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
  observer?.disconnect()
})
</script>

<style src="./tearwave.css"></style>
