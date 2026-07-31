<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <header>
    <h1>Maaltafels oefenen</h1>
    <p>Wie is de snelste van de klas?</p>
  </header>

  <RouterView />
</template>

<style scoped>
header {
  text-align: center;
  margin-bottom: 1.5rem;
}

h1 {
  font-size: clamp(1.75rem, 7vw, 2.5rem);
  font-weight: 800;
  color: var(--maal-primair);
  line-height: 1.2;
}

header p {
  font-size: 1.05rem;
  opacity: 0.8;
}
</style>
