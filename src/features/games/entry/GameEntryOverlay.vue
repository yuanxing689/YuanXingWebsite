<template>
  <component
    :is="resolved.component"
    v-if="visible"
    :key="pageKey"
    :options="resolved.options"
    @done="handleDone"
  />
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import {
  getEntryAnimationId,
  getEntryAnimationOptions
} from './entryConfig.js'
import { resolveEntryAnimation } from './registry.js'
import {
  getEntrySessionStorage,
  consumeEntrySkip,
  hasPlayedEntry,
  markEntryPlayed
} from './entrySession.js'

/**
 * 入场动画的唯一挂载点。
 *
 * Layout 不再知道有哪些动画：这里按 frontmatter 解析 id、合并默认参数、
 * 处理会话去重，并把组件生命周期收在一处。新增动画只需要注册表加一项。
 */
const props = defineProps({
  frontmatter: { type: Object, default: () => ({}) },
  routePath: { type: String, default: '' }
})

const dismissedRoute = ref(null)
const sessionBlocked = ref(false)

const resolved = computed(() => {
  if (props.frontmatter?.type !== 'game') return null

  const id = getEntryAnimationId(props.frontmatter)
  const definition = resolveEntryAnimation(id)
  if (!definition) return null

  return {
    id,
    component: definition.component,
    sessionKey: definition.sessionKey,
    options: {
      ...definition.defaults,
      ...getEntryAnimationOptions(props.frontmatter, id)
    }
  }
})

// 路由或动画变化都算一次新的入场，key 变化会强制重新挂载组件。
const pageKey = computed(
  () => `${props.routePath}::${resolved.value?.id ?? ''}`
)

const visible = computed(
  () => Boolean(resolved.value) &&
    !sessionBlocked.value &&
    dismissedRoute.value !== props.routePath
)

watch(
  () => pageKey.value,
  () => {
    dismissedRoute.value = null
    const entry = resolved.value
    const storage = getEntrySessionStorage()
    const skipEntry = consumeEntrySkip(storage)
    sessionBlocked.value = Boolean(
      skipEntry ||
      entry?.options.oncePerSession &&
      hasPlayedEntry(storage, entry.sessionKey)
    )
  },
  { immediate: true }
)

function handleDone() {
  const entry = resolved.value
  if (entry?.options.oncePerSession) {
    markEntryPlayed(getEntrySessionStorage(), entry.sessionKey)
  }
  dismissedRoute.value = props.routePath
}
</script>
