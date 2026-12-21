import { computed } from 'vue'
import { getMessages } from './messages.js'
import { useSiteLocale } from './useSiteLocale.js'

/**
 * 返回当前语言对应的 UI 文案字典。
 * 只在组件 setup 中调用，避免把 VitePress 的响应式上下文带进纯逻辑模块。
 */
export function useUiMessages() {
  const locale = useSiteLocale()
  return computed(() => getMessages(locale.value))
}
