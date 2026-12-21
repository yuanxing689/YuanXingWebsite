<script setup>
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import {
  useNavigationCoordinator
} from '../../../app/navigation/navigationCoordinator.js'
import {
  createGameEntryIntent
} from '../../../app/navigation/navigationIntent.js'
import { toSiteHref } from '../../../app/navigation/sitePaths.js'
import { getGameStatusLabel } from '../gameStatus.js'
import {
  captureGameReturn,
  getGameCardKey
} from '../gameCarouselState.js'
import { TRANSITION_STRATEGIES } from '../../../app/navigation/contracts.js'
import { useUiMessages } from '../../../i18n/useUiMessages.js'

const props = defineProps({
  game: { type: Object, required: true },
  active: { type: Boolean, default: false },
  transitionKey: { type: String, default: '' }
})
const { localeIndex } = useData()
const ui = useUiMessages()

const statusLabel = computed(
  () => getGameStatusLabel(props.game.status, localeIndex.value)
)
const transitionId = computed(() => {
  const source = String(props.game.id || props.game.url || props.game.title)
  return source.replace(/[^a-zA-Z0-9_-]/g, '-')
})
const coverTransitionName = computed(
  () => `game-cover-${transitionId.value}`
)
const titleTransitionName = computed(
  () => `game-title-${transitionId.value}`
)
const statusTransitionName = computed(
  () => `game-status-${transitionId.value}`
)
const isReturnTarget = computed(
  () => props.transitionKey === getGameCardKey(props.game)
)
const { navigate } = useNavigationCoordinator()
const coverElementRef = ref(null)
const titleElementRef = ref(null)
const statusElementRef = ref(null)

/**
 * 目标页自带入场浮层时不做共享元素过渡：View Transition 快照绘制在顶层，
 * 会整段盖住浮层，而且浮层的动画时间轴会被浪费掉。这类页面改用淡出淡入，
 * 由入场动画接管路由提交后的画面。
 */
const usesSharedElements = computed(() => props.game.hasEntryAnimation !== true)

function getReturnStyle(transitionName) {
  return isReturnTarget.value
    ? { viewTransitionName: transitionName }
    : undefined
}

function handleNavigate(event) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }

  const transitionElements = [
    [coverElementRef.value, coverTransitionName.value],
    [titleElementRef.value, titleTransitionName.value],
    [statusElementRef.value, statusTransitionName.value]
  ]
  if (usesSharedElements.value) {
    transitionElements.forEach(([element, transitionName]) => {
      element?.style.setProperty('view-transition-name', transitionName)
    })
  }

  const cardKey = getGameCardKey(props.game)
  const target = toSiteHref(props.game.url)
  captureGameReturn(cardKey)
  event.preventDefault()
  navigate(target, {
    intent: createGameEntryIntent({
      targetUrl: new URL(target, window.location.origin).href,
      cardKey,
      transition: usesSharedElements.value
        ? TRANSITION_STRATEGIES.SHARED_ELEMENTS
        : TRANSITION_STRATEGIES.FADE
    })
  }).finally(() => {
    transitionElements.forEach(([element]) => {
      element?.style.removeProperty('view-transition-name')
    })
  })
}
</script>

<template>
  <a
    class="game-card__link"
    :href="toSiteHref(game.url)"
    target="_self"
    :aria-current="active ? 'true' : undefined"
    @click="handleNavigate"
  >
    <span class="game-card__cover-frame">
      <span
        ref="coverElementRef"
        class="game-card__cover-media"
        :style="getReturnStyle(coverTransitionName)"
      >
        <img
          v-if="game.cover"
          class="game-card__cover"
          :src="toSiteHref(game.cover)"
          :alt="ui.gameCoverAlt(game.title)"
          loading="lazy"
          decoding="async"
        />
        <span v-else class="game-card__placeholder" aria-hidden="true">
          ✦
        </span>
      </span>

      <span class="game-card__meta">
        <span class="game-card__header">
          <span
            ref="titleElementRef"
            class="game-card__name"
            :style="getReturnStyle(titleTransitionName)"
          >
            {{ game.title }}
          </span>
          <span
            ref="statusElementRef"
            class="game-card__status"
            :style="getReturnStyle(statusTransitionName)"
          >
            {{ statusLabel }}
          </span>
        </span>
      </span>
    </span>
  </a>
</template>

<style scoped>
/* 卡片只留封面与字：外框、渐变壳和文字投影撤掉；选中态用导航星同款星芒边缘光和标题下短线。 */
.game-card__link {
  position: relative;
  display: block;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: var(--game-cover-radius);
  color: var(--ink);
  text-decoration: none;
}

.game-card__link:focus-visible {
  outline: 2px solid rgba(184, 216, 255, 0.9);
  outline-offset: 4px;
}

/* 光色取自 navigationStars.js 的 createStarGlowTexture：暖白芯、冷白中层、蓝色外晕。 */
.game-card__link[aria-current='true'] {
  border-color: rgba(255, 250, 235, 0.95);
  box-shadow:
    0 0 4px rgba(255, 250, 235, 0.8),
    0 0 12px rgba(210, 230, 255, 0.65),
    0 0 28px rgba(120, 170, 255, 0.55),
    0 0 56px rgba(120, 170, 255, 0.25),
    inset 0 0 18px rgba(210, 230, 255, 0.18);
}

.game-card__cover-frame {
  position: relative;
  display: grid;
  overflow: hidden;
  width: 100%;
  aspect-ratio: 1920 / 1080;
  place-items: center;
  border-radius: var(--game-cover-radius);
  background: none;
}

.game-card__cover-media {
  position: absolute;
  display: grid;
  overflow: hidden;
  inset: 0;
  place-items: center;
  border-radius: inherit;
}

.game-card__cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1);
}

.game-card__link[aria-current='true']:hover .game-card__cover,
.game-card__link[aria-current='true']:focus-visible .game-card__cover {
  transform: scale(1.025);
}

.game-card__placeholder {
  position: absolute;
  color: var(--star-warm);
  font-size: 3.4rem;
}

.game-card__meta {
  /* 文字底带压到卡片下部 40%，渐变减淡，只负责白字可读性。 */
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  inset: auto 0 0;
  min-height: 40%;
  padding: 54px 22px 18px;
}

.game-card__meta::before {
  position: absolute;
  z-index: 0;
  inset: 0;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(3, 7, 19, 0.55) 40%,
    rgba(3, 7, 19, 0.82) 100%
  );
  content: '';
  opacity: 1;
  pointer-events: none;
  transition: opacity 220ms ease;
}

html.game-route-transitioning .game-card__meta::before {
  opacity: 0;
  transition: none;
}

.game-card__header {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px 18px;
  min-width: 0;
}

.game-card__name {
  position: relative;
  z-index: 1;
  overflow: hidden;
  min-width: 0;
  color: #eef5ff;
  font-size: clamp(1.35rem, 2.2vw, 1.7rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.01em;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  display: -webkit-box;
}

.game-card__link[aria-current='true'] .game-card__name::after {
  display: block;
  width: 30px;
  height: 2px;
  margin-top: 9px;
  background: var(--star-warm);
  content: '';
}

.game-card__status {
  position: relative;
  z-index: 1;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  color: rgba(232, 238, 252, 0.7);
  font-size: 0.75rem;
  line-height: 1.2;
  letter-spacing: 0.14em;
}

.game-card__status::before {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--star-warm);
  content: '';
}

@media (max-width: 680px) {
  .game-card__meta {
    min-height: 50%;
    padding: 48px 18px 15px;
  }

  .game-card__header {
    gap: 7px 14px;
  }

  .game-card__name {
    font-size: 1.08rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .game-card__link,
  .game-card__cover {
    transition: none;
  }
}
</style>
