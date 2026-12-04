<template>
  <!-- 太阳升起转场层：自然天空穹顶 + 太阳，播完自身淡出并卸载 -->
  <div v-if="!risen" class="sunrise" :class="{ collapsing: fading }" :style="[sunVars, timingVars]">
    <!-- 模拟天空的穹顶 -->
    <div class="dome">
      <!-- 基础天光渐变 -->
      <div class="dome__base"></div>
      <!-- 云隙光 / 丁达尔效应 (柔和放射) -->
      <div class="dome__rays"></div>
      <!-- 大气环流 / 高空云层 -->
      <div class="dome__clouds"></div>

      <!-- 中心环境大光晕 (太阳升起时被点亮) -->
      <div class="dome__glow"></div>

      <!-- 底部上升的光雾 (营造空间层次) -->
      <div class="dome__fog"></div>
    </div>

    <!-- 太阳专属光效层 -->
    <div class="sun-container" :style="{ animationDelay: options.delayBefore + 'ms' }">
      <!-- 影视级横向镜头光晕 (Lens Flare) -->
      <div class="lens-flare"></div>

      <!-- 太阳本体及日冕 -->
      <div class="sun-body">
        <div class="sun-corona"></div>
      </div>
    </div>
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

// 封面里黄色圆点（太阳落点）的默认位置与直径比例，取自 UNDERHEAVEN 封面（960×400）的像素分析：
// 中心 (485.6, 167.5)、直径 28px。别的封面可在 frontmatter 用 sunTarget* 覆盖。
const SUN_TARGET = { x: 0.5058, y: 0.4188, size: 0.0292 }
// 太阳直径相对圆点直径的倍数：太小盖不住圆点，太大又不像同一个太阳。
const SUN_DIAMETER_RATIO = 5.5
// 布局未稳定时最多重试的帧数，避免 cover 还没排版就算错落点。
const MAX_LOCATE_RETRIES = 30

const risen = ref(false)
const fading = ref(false)
// 太阳落点与尺寸，换算成视口像素后由 CSS 变量驱动关键帧终点。
const sunVars = ref({})

// 结束时往太阳中心收缩的时长，与卸载时机对齐，保证缩到圆点时正好切到封面。
const timingVars = computed(() => ({
  '--collapse-duration': `${positiveNumber(props.options.fade, 700)}ms`
}))

let fadeTimer = null
let doneTimer = null
let resizeFrame = 0
let locateRetries = 0

function positiveNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function log(...args) {
  if (props.options.debug) console.log('[SunriseEntry]', ...args)
}

/**
 * 按 object-fit: cover 把封面上的黄色圆点换算成视口像素，作为太阳的最终落点。
 * 太阳直径跟着圆点走，桌面和手机的视觉比例才一致；拿不到封面时退回 CSS 里的默认位置。
 */
function locateSun() {
  const cover = document.querySelector('.game-article-hero__cover')
  if (!cover) return
  // 封面尚未解码时拿不到原始尺寸，等加载完成再定位一次。
  if (!cover.naturalWidth || !cover.naturalHeight) {
    cover.addEventListener('load', locateSun, { once: true })
    return
  }

  const rect = cover.getBoundingClientRect()
  // 首帧挂载时 hero 可能还没排版完，下几帧再算。
  if ((rect.width < 40 || rect.height < 40) && locateRetries < MAX_LOCATE_RETRIES) {
    locateRetries++
    requestAnimationFrame(locateSun)
    return
  }

  const scale = Math.max(rect.width / cover.naturalWidth, rect.height / cover.naturalHeight)
  const drawnW = cover.naturalWidth * scale
  const drawnH = cover.naturalHeight * scale
  const cropX = (drawnW - rect.width) / 2
  const cropY = (drawnH - rect.height) / 2

  const targetX = positiveNumber(props.options.sunTargetX, SUN_TARGET.x)
  const targetY = positiveNumber(props.options.sunTargetY, SUN_TARGET.y)
  const dot = positiveNumber(props.options.sunTargetSize, SUN_TARGET.size) * drawnW
  const sunSize = Math.min(340, Math.max(150, dot * SUN_DIAMETER_RATIO))

  sunVars.value = {
    '--sun-x': `${Math.round(rect.left + targetX * drawnW - cropX)}px`,
    '--sun-y': `${Math.round(rect.top + targetY * drawnH - cropY)}px`,
    '--sun-size': `${Math.round(sunSize)}px`,
    // 收缩终点圆的半径＝封面黄点半径，卸载后正好被封面上的黄点接住
    '--sun-dot-r': `${Math.round((dot / 2) * 10) / 10}px`,
    // 太阳本体同步缩到圆的大小，最后圆内是一个完整的小太阳，不会只是一块死白
    '--sun-shrink': `${Math.round((dot / sunSize) * 1000) / 1000}`
  }
  log('太阳落点', sunVars.value)
}

// 视口变化时封面裁剪跟着变，落点要重算；等下一帧再量，避免拿到旧布局。
function scheduleLocate() {
  if (resizeFrame) return
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0
    locateRetries = 0
    locateSun()
  })
}

function finish() {
  log('finish 触发，开始淡出')
  fading.value = true
  doneTimer = setTimeout(() => {
    risen.value = true
    emit('done')
    log('done 已派发，浮层卸载')
  }, props.options.fade)
}

onMounted(async () => {
  await nextTick()
  locateSun()
  window.addEventListener('resize', scheduleLocate)
  log('已挂载，delayBefore=', props.options.delayBefore)
  fadeTimer = setTimeout(
    finish,
    props.options.delayBefore + props.options.duration + props.options.holdAfter
  )
})

onBeforeUnmount(() => {
  if (fadeTimer) clearTimeout(fadeTimer)
  if (doneTimer) clearTimeout(doneTimer)
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
  window.removeEventListener('resize', scheduleLocate)
})
</script>

<style src="./sunrise.css"></style>
