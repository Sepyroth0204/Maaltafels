<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { TABBLADEN } from './router'

const route = useRoute()

const KOPPEN: Record<string, { titel: string; onder: string }> = {
  '/maaltafels': { titel: 'Maaltafels oefenen', onder: 'Wie is de snelste van de klas?' },
  '/frans': { titel: 'Franse woordjes', onder: 'Oefenen voor het 5e en 6e leerjaar' },
  '/dashboard': { titel: 'Dashboard', onder: 'Alle scores op één plek' },
}

const kop = computed(() => KOPPEN[route.path] ?? KOPPEN['/maaltafels']!)
const accent = computed(() => TABBLADEN.find((tab) => tab.pad === route.path)?.accent ?? 'neutraal')
</script>

<template>
  <div class="omhulsel" :class="`omhulsel--${accent}`">
    <nav class="tabs" aria-label="Oefeningen">
      <RouterLink
        v-for="tab in TABBLADEN"
        :key="tab.pad"
        class="tab"
        :class="`tab--${tab.accent}`"
        :to="tab.pad"
      >
        {{ tab.naam }}
      </RouterLink>
    </nav>

    <header>
      <h1>{{ kop.titel }}</h1>
      <p>{{ kop.onder }}</p>
    </header>

    <RouterView />
  </div>
</template>

<style scoped>
.omhulsel {
  --accent: var(--maal-primair);
}

.omhulsel--frans {
  --accent: var(--frans-primair);
}

.omhulsel--neutraal {
  --accent: var(--color-heading);
}

.tabs {
  display: flex;
  gap: 0.35rem;
  padding: 0.35rem;
  margin-bottom: 1.5rem;
  border-radius: 999px;
  background: var(--color-background-soft);
}

.tab {
  flex: 1;
  padding: 0.55rem 0.5rem;
  border-radius: 999px;
  font-size: 0.95rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
  color: var(--color-text);
  transition:
    background-color 0.2s,
    color 0.2s;
}

.tab:hover {
  color: var(--color-heading);
  background: var(--color-background-mute);
}

/* router-link-active zou ook op / matchen; exact houdt precies één tab aan. */
.tab.router-link-exact-active {
  color: #fff;
  background: var(--maal-primair);
}

.tab--frans.router-link-exact-active {
  background: var(--frans-primair);
}

.tab--neutraal.router-link-exact-active {
  background: var(--color-heading);
  color: var(--color-background);
}

header {
  text-align: center;
  margin-bottom: 1.5rem;
}

h1 {
  font-size: clamp(1.75rem, 7vw, 2.5rem);
  font-weight: 800;
  color: var(--accent);
  line-height: 1.2;
}

header p {
  font-size: 1.05rem;
  opacity: 0.8;
}

@media (max-width: 30rem) {
  .tab {
    font-size: 0.85rem;
    padding: 0.5rem 0.25rem;
  }
}
</style>
