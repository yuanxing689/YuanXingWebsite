<script setup>
import GameCarousel from '../../games/components/GameCarousel.vue'
import HomeSection from './HomeSection.vue'
import { useUiMessages } from '../../../i18n/useUiMessages.js'

defineProps({
  content: { type: Object, default: null },
  games: { type: Array, default: () => [] }
})
const ui = useUiMessages()
</script>

<template>
  <HomeSection
    id="games"
    variant="games"
    :title="content?.meta?.title || ui.gamesFallback"
  >
    <div
      v-if="content?.html"
      class="home-section__markdown"
      v-html="content.html"
    />

    <GameCarousel v-if="games.length" :games="games" />
    <p v-else class="home-section__empty">{{ ui.gamesEmpty }}</p>
  </HomeSection>
</template>
