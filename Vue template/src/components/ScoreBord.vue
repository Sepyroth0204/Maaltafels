<script setup lang="ts">
import { computed } from 'vue'
import { tijdTekst } from '@/composables/useQuiz'
import type { Scorepost } from '@/composables/useScorebord'

const props = withDefaults(
  defineProps<{
    posten: Scorepost[]
    aantal: number
    markeerId?: string
    maximum?: number
  }>(),
  { markeerId: undefined, maximum: 10 },
)

defineEmits<{
  wissen: []
}>()

const MEDAILLES = ['🥇', '🥈', '🥉']

const top = computed(() => props.posten.slice(0, props.maximum))

/** Staat de nieuwe uitslag buiten de top? Dan tonen we die er los onder. */
const eigenPlaats = computed(() =>
  props.markeerId ? props.posten.findIndex((post) => post.id === props.markeerId) : -1,
)
const buitenTop = computed(() =>
  eigenPlaats.value >= props.maximum ? props.posten[eigenPlaats.value] : undefined,
)
</script>

<template>
  <section class="bord">
    <header>
      <h3>Scorebord · {{ aantal }} sommen</h3>
      <button v-if="posten.length > 0" type="button" class="wis" @click="$emit('wissen')">
        Wissen
      </button>
    </header>

    <p v-if="posten.length === 0" class="leeg">
      Nog geen uitslagen voor {{ aantal }} sommen. Wie zet de eerste tijd neer?
    </p>

    <ol v-else class="lijst">
      <li
        v-for="(post, i) in top"
        :key="post.id"
        class="post"
        :class="{ eigen: post.id === markeerId }"
      >
        <span class="plaats">{{ MEDAILLES[i] ?? `${i + 1}.` }}</span>
        <span class="naam">{{ post.naam }}</span>
        <span class="detail">{{ post.goed }}/{{ post.totaal }} · {{ tijdTekst(post.tijdMs) }}</span>
        <span class="punten">{{ post.punten }}</span>
      </li>
    </ol>

    <ol v-if="buitenTop" class="lijst lijst--los" :start="eigenPlaats + 1">
      <li class="post eigen">
        <span class="plaats">{{ eigenPlaats + 1 }}.</span>
        <span class="naam">{{ buitenTop.naam }}</span>
        <span class="detail">
          {{ buitenTop.goed }}/{{ buitenTop.totaal }} · {{ tijdTekst(buitenTop.tijdMs) }}
        </span>
        <span class="punten">{{ buitenTop.punten }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.bord {
  width: 100%;
  max-width: 26rem;
  margin-top: 1.5rem;
  padding: 1rem 1.25rem 1.25rem;
  border-radius: 1rem;
  background: var(--color-background-soft);
  text-align: left;
}

header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.6rem;
}

h3 {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-heading);
}

.wis {
  font-family: inherit;
  font-size: 0.8rem;
  color: var(--color-text);
  opacity: 0.6;
  background: none;
  border: 0;
  padding: 0.15rem;
  text-decoration: underline;
  cursor: pointer;
}

.leeg {
  font-size: 0.95rem;
  opacity: 0.75;
}

.lijst {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.lijst--los {
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 2px dashed var(--color-border);
}

.post {
  display: grid;
  grid-template-columns: 2rem 1fr auto;
  align-items: baseline;
  gap: 0.1rem 0.6rem;
  padding: 0.35rem 0.5rem;
  border-radius: 0.6rem;
}

.post.eigen {
  background: var(--maal-primair);
  color: #fff;
}

.plaats {
  font-size: 1.1rem;
  grid-row: span 2;
  align-self: center;
}

.naam {
  font-weight: 700;
  color: var(--color-heading);
  overflow-wrap: anywhere;
}

.post.eigen .naam {
  color: #fff;
}

.punten {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--maal-primair);
  grid-row: span 2;
  align-self: center;
  font-variant-numeric: tabular-nums;
}

.post.eigen .punten {
  color: #fff;
}

.detail {
  grid-column: 2;
  font-size: 0.85rem;
  opacity: 0.75;
}
</style>
