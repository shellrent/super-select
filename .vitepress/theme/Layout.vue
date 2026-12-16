<script setup>
// The default layout with the cover on the home page, and the theme of Super Select in
// step with the light and dark mode of the site (data-super-select-theme on <html>).
import DefaultTheme from 'vitepress/theme'
import { useData } from 'vitepress'
import { onMounted, watch } from 'vue'

const { isDark, page } = useData()
onMounted(() => {
  watch(isDark, dark => {
    document.documentElement.dataset.superSelectTheme = dark ? 'dark' : 'light'
  }, { immediate: true })
})
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before>
      <template v-if="page.filePath === 'README.md'">
        <!-- The README has no title of its own: the logo is its heading on GitHub. -->
        <h1 class="visually-hidden">Super Select</h1>
        <img class="site-cover" src="/super-select-cover.svg"
          alt="Super Select, a JavaScript select plugin: npm i @shellrent/super-select" width="1520" height="540">
      </template>
    </template>
  </DefaultTheme.Layout>
</template>
