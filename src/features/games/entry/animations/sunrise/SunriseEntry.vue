<template>
  <!-- 太阳升起转场层：自然天空穹顶 + 太阳，播完自身淡出并卸载 -->
  <div v-if="!risen" class="sunrise" :class="{ done: fading }">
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
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'

// 入场动画统一契约：只接收 options，只通过 done 结束。
// 会话去重、挂载时机和卸载由 GameEntryOverlay 负责，组件本身不碰存储和路由。
const props = defineProps({
  options: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['done'])

const risen = ref(false)
const fading = ref(false)

let fadeTimer = null
let doneTimer = null

function log(...args) {
  if (props.options.debug) console.log('[SunriseEntry]', ...args)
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
  log('已挂载，delayBefore=', props.options.delayBefore)
  fadeTimer = setTimeout(
    finish,
    props.options.delayBefore + props.options.duration + props.options.holdAfter
  )
})

onBeforeUnmount(() => {
  if (fadeTimer) clearTimeout(fadeTimer)
  if (doneTimer) clearTimeout(doneTimer)
})
</script>

<style src="./sunrise.css"></style>
