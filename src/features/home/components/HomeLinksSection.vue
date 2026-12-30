<script setup>
import HomeSection from './HomeSection.vue'
import { useUiMessages } from '../../../i18n/useUiMessages.js'

defineProps({
  content: { type: Object, default: null }
})
const ui = useUiMessages()
</script>

<template>
  <HomeSection id="links" :title="content?.meta?.title || ui.linksFallback">
    <div
      v-if="content?.html"
      class="home-section__markdown"
      v-html="content.html"
    />
    <p v-else class="home-section__empty">{{ ui.contentEmpty }}</p>
  </HomeSection>
</template>
