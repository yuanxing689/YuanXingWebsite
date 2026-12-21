---
title: YuanXing Federation · YXLB
titleTemplate: false
description: YuanXing Federation — an independent Chinese localization group for furry visual novels.
---

<script setup>
import { data as homeSections } from '../.vitepress/data/home.en.data.js'
import { data as games } from '../.vitepress/data/games.en.data.js'
import HomeAboutSection from '../../src/features/home/components/HomeAboutSection.vue'
import HomeGamesSection from '../../src/features/home/components/HomeGamesSection.vue'
import HomeLinksSection from '../../src/features/home/components/HomeLinksSection.vue'

const sectionComponents = {
  about: HomeAboutSection,
  games: HomeGamesSection,
  links: HomeLinksSection
}

const sections = [...(homeSections || [])]
  .filter((section) => sectionComponents[section.id])
  .sort((a, b) => (a.meta.order ?? 999) - (b.meta.order ?? 999))

function sectionProps(section) {
  return section.id === 'games'
    ? { content: section, games: games || [] }
    : { content: section }
}
</script>

<component
  v-for="section in sections"
  :is="sectionComponents[section.id]"
  :key="section.id"
  v-bind="sectionProps(section)"
/>
