<template>
  <!-- 机械闸门入场层：电路充能 → 齿轮白光 → 上/左/右三向滑门 -->
  <div
    ref="root"
    class="blastdoor"
    :class="{ done: fading }"
    :style="cssVars"
    aria-hidden="true"
  >
    <!-- 门后冷光：门一开就露出真实页面，只叠加光束与暗角，不伪造大厅内容 -->
    <div class="blastdoor__hall"></div>

    <!-- 三扇门叶：上方向上开，左右分别向两侧开；接缝呈 Y 形 -->
    <div class="blastdoor__leaf blastdoor__leaf--top">
      <div class="blastdoor__panel blastdoor__panel--top">
        <span class="blastdoor__stencil">SIHAI</span>
        <span class="blastdoor__tech-label blastdoor__tech-label--top">SYS // LOCK</span>
        <span class="blastdoor__rivets"></span>
      </div>
    </div>

    <div class="blastdoor__leaf blastdoor__leaf--left">
      <div class="blastdoor__panel blastdoor__panel--main">
        <span class="blastdoor__tech-label">L-02 // COOLANT</span>
        <span class="blastdoor__vent"></span>
        <span class="blastdoor__rivets"></span>
      </div>
      <div class="blastdoor__panel blastdoor__panel--lower">
        <span class="blastdoor__hazard"></span>
      </div>
    </div>

    <div class="blastdoor__leaf blastdoor__leaf--right">
      <div class="blastdoor__panel blastdoor__panel--main">
        <span class="blastdoor__tech-label blastdoor__tech-label--right">R-03 // COOLANT</span>
        <span class="blastdoor__vent"></span>
        <span class="blastdoor__rivets"></span>
      </div>
      <div class="blastdoor__panel blastdoor__panel--lower">
        <span class="blastdoor__hazard"></span>
      </div>
    </div>

    <!-- Y 形密封条：盖住三扇门的 V 形接缝与中缝，解锁白光时淡出 -->
    <svg
      class="blastdoor__gasket"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        class="blastdoor__gasket-line"
        d="M0 24 L50 50 L100 24 M50 50 V100"
        vector-effect="non-scaling-stroke"
      />
      <path
        class="blastdoor__gasket-core"
        d="M0 24 L50 50 L100 24 M50 50 V100"
        vector-effect="non-scaling-stroke"
      />
    </svg>

    <!-- 四向电路按门叶分层：每层裁剪成对应门板形状，开门时跟着门板一起移动 -->
    <div
      v-for="layer in circuitLayers"
      :key="layer.id"
      class="blastdoor__circuit-layer"
      :class="`blastdoor__circuit-layer--${layer.id}`"
      aria-hidden="true"
    >
      <svg
        class="blastdoor__circuits"
        :viewBox="`0 0 ${viewport.width} ${viewport.height}`"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <!-- 先铺刻在钢板上的暗槽，再让彩色能量在槽内流过 -->
        <g class="blastdoor__circuit-grooves" aria-hidden="true">
          <template v-for="group in layer.groups" :key="`groove-${group.id}`">
            <path
              v-for="(path, index) in group.paths"
              :key="`groove-path-${index}`"
              class="blastdoor__circuit-groove"
              :d="path.d"
              vector-effect="non-scaling-stroke"
            />
          </template>
        </g>

        <g
          v-for="group in layer.groups"
          :key="group.id"
          class="blastdoor__circuit-group"
          :style="{ '--circuit-color': group.color }"
        >
          <path
            v-for="(path, index) in group.paths"
            :key="index"
            class="blastdoor__circuit-path"
            :d="path.d"
            vector-effect="non-scaling-stroke"
            :style="{
              '--circuit-delay': `${path.delay}ms`,
              '--circuit-duration': `${Math.max(180, charge - path.delay)}ms`
            }"
          />
        </g>
      </svg>
    </div>

    <!-- 齿轮汇聚后的白色爆闪 -->
    <div class="blastdoor__burst"></div>

    <!-- 中央齿轮锁：固定外壳 + 可旋转的十六齿钢齿轮，解锁后整体淡出 -->
    <div class="blastdoor__lock">
      <svg class="blastdoor__gear blastdoor__gear--housing" viewBox="-50 -50 100 100" aria-hidden="true">
        <defs>
          <linearGradient :id="`${uid}-housing-steel`" x1="0" y1="0" x2=".72" y2="1">
            <stop offset="0" stop-color="#ffffff" />
            <stop offset=".24" stop-color="#f1f4f8" />
            <stop offset=".52" stop-color="#c6cfda" />
            <stop offset=".78" stop-color="#8a97a5" />
            <stop offset="1" stop-color="#e8edf2" />
          </linearGradient>
          <linearGradient :id="`${uid}-housing-recess`" x1="0" y1="0" x2=".7" y2="1">
            <stop offset="0" stop-color="#46505c" />
            <stop offset=".55" stop-color="#1c232b" />
            <stop offset="1" stop-color="#0b1016" />
          </linearGradient>
        </defs>
        <circle class="blastdoor__housing-plate" r="44" :fill="`url(#${uid}-housing-steel)`" />
        <circle class="blastdoor__housing-recess" r="37" :fill="`url(#${uid}-housing-recess)`" />
        <circle class="blastdoor__housing-ring" r="40.5" />
        <circle
          v-for="bolt in 8"
          :key="bolt"
          class="blastdoor__housing-bolt"
          cx="0"
          cy="-40.5"
          r="1.6"
          :transform="`rotate(${bolt * 45})`"
        />
        <g class="blastdoor__gear-holo">
          <circle class="blastdoor__gear-holo-ring" r="47" />
          <circle class="blastdoor__gear-holo-ring blastdoor__gear-holo-ring--inner" r="35.5" />
        </g>
      </svg>

      <div class="blastdoor__gear-rotor">
        <svg class="blastdoor__gear" viewBox="-50 -50 100 100" aria-hidden="true">
          <defs>
            <linearGradient :id="`${uid}-steel`" x1="0" y1="0" x2=".72" y2="1">
              <stop offset="0" stop-color="#ffffff" />
              <stop offset=".24" stop-color="#f1f4f8" />
              <stop offset=".52" stop-color="#c6cfda" />
              <stop offset=".78" stop-color="#8a97a5" />
              <stop offset="1" stop-color="#e8edf2" />
            </linearGradient>
            <radialGradient :id="`${uid}-hub`" cx=".34" cy=".28" r=".8">
              <stop offset="0" stop-color="#ffffff" />
              <stop offset=".4" stop-color="#dbe3eb" />
              <stop offset=".76" stop-color="#98a5b3" />
              <stop offset="1" stop-color="#697583" />
            </radialGradient>
            <radialGradient :id="`${uid}-purple`" cx=".4" cy=".35" r=".8">
              <stop offset="0" stop-color="#7608a4" />
              <stop offset=".45" stop-color="#4F0075" />
              <stop offset="1" stop-color="#190224" />
            </radialGradient>
          </defs>
          <path class="blastdoor__gear-body" :d="GEAR_PATH" :fill="`url(#${uid}-steel)`" />
          <path class="blastdoor__gear-bevel" :d="GEAR_PATH" />
          <circle class="blastdoor__gear-purple-ring" r="23.2" />
          <circle class="blastdoor__gear-rim" r="21.5" :fill="`url(#${uid}-hub)`" />
          <circle class="blastdoor__gear-recess" r="17.5" :fill="`url(#${uid}-purple)`" />
          <circle
            v-for="hole in 6"
            :key="hole"
            class="blastdoor__gear-hole"
            cx="0"
            cy="-11.5"
            r="2.6"
            :transform="`rotate(${hole * 60})`"
          />
          <path class="blastdoor__gear-hub" :d="HUB_HEX" :fill="`url(#${uid}-hub)`" />
          <circle class="blastdoor__gear-hub-core" r="3.4" />
          <circle class="blastdoor__gear-led" cx="-19" cy="0" r="1.6" />
          <circle class="blastdoor__gear-led" cx="19" cy="0" r="1.6" />
        </svg>
      </div>
    </div>

    <div class="blastdoor__gear-flash"></div>

    <div class="blastdoor__steam blastdoor__steam--left"></div>
    <div class="blastdoor__steam blastdoor__steam--right"></div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { createBlastdoorSound } from './blastdoorSound'

// 入场动画统一契约：只接收 options，只通过 done 结束。
// 会话去重、挂载时机和卸载由 GameEntryOverlay 负责，组件本身不碰存储和路由。
const props = defineProps({
  options: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['done'])

const uid = (useId() || 'bd').replace(/[^a-zA-Z0-9-]/g, '')
const root = ref(null)
const fading = ref(false)

// 十六齿渐开线风格齿轮：根圆与齿顶圆之间用短斜边连接，齿形比矩形更接近真实钢齿轮。
function polar(radius, angle) {
  return `${(Math.cos(angle) * radius).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`
}

function createGearPath(teeth, root, tip) {
  const pitch = (Math.PI * 2) / teeth
  const rootHalf = pitch * 0.34
  const tipHalf = pitch * 0.22
  const points = []
  for (let i = 0; i < teeth; i++) {
    const angle = i * pitch - Math.PI / 2
    points.push(polar(root, angle - rootHalf))
    points.push(polar(tip, angle - tipHalf))
    points.push(polar(tip, angle + tipHalf))
    points.push(polar(root, angle + rootHalf))
  }
  return `M${points.join(' L')} Z`
}

const GEAR_PATH = createGearPath(20, 26, 31.5)
const HUB_HEX = 'M0 -8.6 L7.45 -4.3 L7.45 4.3 L0 8.6 L-7.45 4.3 L-7.45 -4.3 Z'

// 四向电路：上红、右琥珀、下青、左绿，全部在充能结束时抵达齿轮。
// 控制点先按视口百分比保存，挂载后换算成像素坐标，虚线长度才和实际路径一致。
const CIRCUITS = [
  {
    id: 'north',
    color: '#C01E10',
    paths: [
      { points: [[27, 0], [27, 13], [38, 13], [38, 25], [45.5, 25], [45.5, 37]], delay: 0 },
      { points: [[73, 0], [73, 17], [62, 17], [62, 27], [54.5, 27], [54.5, 37]], delay: 90 },
      { points: [[39, 0], [39, 9], [44, 9], [44, 18], [50, 18], [50, 24], [47, 24], [47, 34]], delay: 200 }
    ]
  },
  {
    id: 'east',
    color: '#A8640E',
    paths: [
      { points: [[100, 28], [94, 28], [94, 38], [76, 40], [76, 46], [55, 48]], delay: 40 },
      { points: [[100, 68], [94, 68], [94, 58], [80, 58], [80, 52], [55, 52]], delay: 130 },
      { points: [[100, 36], [84, 36], [84, 44], [68, 44], [68, 56], [55, 56]], delay: 190 }
    ]
  },
  {
    id: 'south',
    color: '#0FACD3',
    paths: [
      { points: [[30, 100], [30, 84], [42, 84], [42, 62], [45.5, 62], [45.5, 49]], delay: 0 },
      { points: [[70, 100], [70, 84], [58, 84], [58, 62], [54.5, 62], [54.5, 49]], delay: 110 },
      { points: [[44, 100], [44, 88], [48, 88], [48, 76], [52, 76], [52, 58], [54.5, 58], [54.5, 49]], delay: 160 }
    ]
  },
  {
    id: 'west',
    color: '#00B02B',
    paths: [
      { points: [[0, 30], [6, 30], [6, 42], [24, 42], [24, 50], [44.5, 50]], delay: 30 },
      { points: [[0, 72], [6, 72], [6, 58], [20, 58], [20, 52], [44.5, 52]], delay: 120 },
      { points: [[0, 36], [16, 36], [16, 44], [32, 44], [32, 56], [44.5, 56]], delay: 190 }
    ]
  }
]

const viewport = ref({ width: 0, height: 0 })

function buildCircuitGroups(size) {
  const toX = (value) => (value / 100) * size.width
  const toY = (value) => (value / 100) * size.height
  const toPath = (points) =>
    points
      .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`)
      .join(' ')

  return CIRCUITS.map((group) => ({
    ...group,
    paths: group.paths.map((path) => ({ ...path, d: toPath(path.points) }))
  }))
}

const circuitGroups = computed(() => buildCircuitGroups(viewport.value))

// 电路按门叶分组：上方红线上门，左右绿/琥珀各自贴边，底部蓝线在左右门叶上各裁一半。
const circuitLayers = computed(() => [
  { id: 'top', groups: circuitGroups.value.filter((group) => group.id === 'north') },
  { id: 'left', groups: circuitGroups.value.filter((group) => group.id === 'west' || group.id === 'south') },
  { id: 'right', groups: circuitGroups.value.filter((group) => group.id === 'east' || group.id === 'south') }
])

let finishTimer = null
let doneTimer = null
let sound = null

function positiveNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function log(...args) {
  if (props.options.debug) console.log('[BlastdoorEntry]', ...args)
}

/**
 * 按每条电路的真实长度设置 dasharray/dashoffset。
 * pathLength 归一化在部分浏览器里对 CSS 虚线不生效，直接用 getTotalLength 更稳。
 */
function prepareCircuits() {
  if (!root.value) return
  root.value.querySelectorAll('.blastdoor__circuit-path').forEach((path) => {
    const length = path.getTotalLength()
    path.style.strokeDasharray = `${length}`
    path.style.strokeDashoffset = `${length}`
    path.style.animation = 'none'
    // 强制一次样式刷新，再交还给 CSS 动画，保证从完整隐藏开始画
    void path.getBoundingClientRect()
    path.style.animation = ''
  })
}

const charge = computed(() => positiveNumber(props.options.chargeDuration, 900))
const unlock = computed(() => positiveNumber(props.options.unlockDuration, 500))
const open = computed(() => positiveNumber(props.options.openDuration, 1600))
const holdAfter = computed(() => Math.max(0, Number(props.options.holdAfter) || 0))
const fade = computed(() => positiveNumber(props.options.fade, 700))

// CSS 变量驱动各阶段时序，保证 JS 的结束时机与画面进度一致。
const cssVars = computed(() => ({
  '--charge-duration': `${charge.value}ms`,
  '--unlock-duration': `${unlock.value}ms`,
  '--open-duration': `${open.value}ms`,
  '--unlock-delay': `${charge.value}ms`,
  '--open-delay': `${charge.value + unlock.value}ms`,
  '--fade-duration': `${fade.value}ms`
}))

function finish() {
  fading.value = true
  doneTimer = setTimeout(() => {
    emit('done')
    log('done 已派发，浮层卸载')
  }, fade.value)
}

onMounted(async () => {
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
  await nextTick()
  if (!root.value) return
  prepareCircuits()
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    // 减少动态效果直接呈现终态（门已完全打开），不播放充能与滑门过程。
    finishTimer = setTimeout(finish, 60)
    return
  }
  // 开门音效比门叶位移提前 0.4s，让机械声先进入
  const doorSoundLead = 400
  sound = createBlastdoorSound({
    doorDelay: Math.max(0, charge.value + unlock.value - doorSoundLead),
    circuitDuration: charge.value,
    gearDuration: charge.value + unlock.value,
    clangDelay: Math.max(0, charge.value + unlock.value - 600)
  })
  const scheduled = sound.start()
  log('音效', scheduled ? '已安排' : '未启动（可能被自动播放策略拦截）')
  const total = charge.value + unlock.value + open.value + holdAfter.value
  log('总时长', total)
  finishTimer = setTimeout(finish, total)
})

onBeforeUnmount(() => {
  if (finishTimer) clearTimeout(finishTimer)
  if (doneTimer) clearTimeout(doneTimer)
  if (sound) {
    sound.stop()
    sound = null
  }
})
</script>

<style src="./blastdoor.css"></style>
