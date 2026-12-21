import BurnEntry from './animations/burn/BurnEntry.vue'
import SunriseEntry from './animations/sunrise/SunriseEntry.vue'
import TearwaveEntry from './animations/tearwave/TearwaveEntry.vue'
import BlastdoorEntry from './animations/blastdoor/BlastdoorEntry.vue'
import { ENTRY_ANIMATIONS } from './entryConfig.js'

/**
 * 入场动画注册表：frontmatter 的 `entryAnimation` 取值 → 组件与默认参数。
 *
 * 新增动画只需要：建 `animations/<id>/` 目录、实现组件、在这里加一项，
 * 不需要改 Layout、数据加载器或卡片逻辑。
 *
 * 组件保持静态导入：路由提交后第一帧就要挂载浮层，异步加载会先露出
 * 详情页。若以后改成动态 import，必须先完成预加载再开放注册。
 *
 * @type {Record<string, import('./contracts.js').EntryAnimationDefinition>}
 */
export const ENTRY_ANIMATION_REGISTRY = Object.freeze({
  [ENTRY_ANIMATIONS.BURN]: {
    component: BurnEntry,
    defaults: {
      lines: ['我们的生命太过短暂', '没有那么多时间可供憎恨'],
      hint: '点 击 点 燃',
      autoScroll: false,
      debug: false,
      oncePerSession: false
    },
    sessionKey: 'yuanxing-entry-burn'
  },
  [ENTRY_ANIMATIONS.SUNRISE]: {
    component: SunriseEntry,
    defaults: {
      delayBefore: 1000,
      duration: 1800,
      holdAfter: 0,
      fade: 700,
      oncePerSession: false
    },
    sessionKey: 'yuanxing-entry-sunrise'
  },
  [ENTRY_ANIMATIONS.TEARWAVE]: {
    component: TearwaveEntry,
    defaults: {
      eyeOpenDuration: 1400,
      tearDuration: 1800,
      waveDuration: 2200,
      holdAfter: 0,
      fade: 700,
      oncePerSession: false
    },
    sessionKey: 'yuanxing-entry-tearwave'
  },
  [ENTRY_ANIMATIONS.BLASTDOOR]: {
    component: BlastdoorEntry,
    defaults: {
      chargeDuration: 900,
      unlockDuration: 500,
      openDuration: 1600,
      holdAfter: 450,
      fade: 700,
      oncePerSession: false
    },
    sessionKey: 'yuanxing-entry-blastdoor'
  }
})

/**
 * @param {string | null} id
 * @returns {(import('./contracts.js').EntryAnimationDefinition & { id: string }) | null}
 */
export function resolveEntryAnimation(id) {
  if (!id) return null
  const definition = ENTRY_ANIMATION_REGISTRY[id]
  return definition ? { id, ...definition } : null
}
