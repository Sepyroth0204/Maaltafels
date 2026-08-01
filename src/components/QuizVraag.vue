<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { antwoordVan, puntenVoor, vraagTekst, type Som } from '@/composables/useQuiz'

const props = defineProps<{
  som: Som
  nummer: number
  totaal: number
  reeks: number
  voortgang: number
  limietSeconden: number
}>()

const emit = defineEmits<{
  antwoord: [gegeven: number | null, tijdMs: number]
  volgende: []
}>()

const LOF = ['Goed zo!', 'Knap!', 'Top!', 'Helemaal juist!', 'Super!']
const TIK_MS = 100

const invoer = ref('')
const status = ref<'wachten' | 'goed' | 'fout' | 'traag'>('wachten')
const verstreken = ref(0)
const verdiend = ref(0)
const veld = useTemplateRef<HTMLInputElement>('veld')

let startTijd = 0
let klok: ReturnType<typeof setInterval> | undefined
let doorloop: ReturnType<typeof setTimeout> | undefined

const juist = computed(() => antwoordVan(props.som))
const lof = computed(() => LOF[Math.floor(Math.random() * LOF.length)] ?? 'Goed zo!')
const magVersturen = computed(() => invoer.value.trim().length > 0)
const limietMs = computed(() => props.limietSeconden * 1000)
const metKlok = computed(() => props.limietSeconden > 0)

const resterend = computed(() => Math.max(0, limietMs.value - verstreken.value))
const resterendeSeconden = computed(() => Math.ceil(resterend.value / 1000))
const klokPercentage = computed(() =>
  limietMs.value === 0 ? 100 : (resterend.value / limietMs.value) * 100,
)
const bijnaOp = computed(() => metKlok.value && klokPercentage.value <= 33)

onMounted(() => {
  veld.value?.focus()
  startTijd = performance.now()
  klok = setInterval(tik, TIK_MS)
})

onBeforeUnmount(stopKlok)

function stopKlok() {
  clearInterval(klok)
  clearTimeout(doorloop)
}

function tik() {
  verstreken.value = performance.now() - startTijd
  if (metKlok.value && verstreken.value >= limietMs.value) {
    rond(null)
  }
}

/** Alleen cijfers toelaten, zodat een typfout geen NaN wordt. */
function schoon(waarde: string) {
  invoer.value = waarde.replace(/\D/g, '').slice(0, 4)
}

/** Sluit de som af: null betekent dat de tijd op was. */
function rond(gegeven: number | null) {
  if (status.value !== 'wachten') return

  const duurMs = gegeven === null ? limietMs.value : performance.now() - startTijd
  stopKlok()
  verstreken.value = duurMs

  const goed = gegeven !== null && gegeven === juist.value
  // props.reeks is de stand vóór dit antwoord; een juiste maakt hem een langer.
  verdiend.value = goed ? puntenVoor(props.som, duurMs, props.limietSeconden, props.reeks + 1) : 0
  status.value = gegeven === null ? 'traag' : goed ? 'goed' : 'fout'
  emit('antwoord', gegeven, duurMs)

  // Even laten staan: na een misser wat langer, zodat het juiste antwoord
  // gelezen kan worden.
  doorloop = setTimeout(() => emit('volgende'), goed ? 900 : 2400)
}

function verstuur() {
  if (status.value !== 'wachten' || !magVersturen.value) return
  rond(Number(invoer.value))
}

function nuVerder() {
  if (status.value === 'wachten') return
  stopKlok()
  emit('volgende')
}
</script>

<template>
  <section class="vraag" :class="`vraag--${status}`">
    <div class="balk">
      <div class="balk__vulling" :style="{ width: `${voortgang}%` }"></div>
    </div>

    <header class="meta">
      <span>Som {{ nummer }} van {{ totaal }}</span>
      <span v-if="reeks >= 3" class="reeks">{{ reeks }} op rij 🔥</span>
    </header>

    <div v-if="metKlok" class="klok" :class="{ 'klok--bijna': bijnaOp }">
      <div class="klok__spoor">
        <div class="klok__vulling" :style="{ width: `${klokPercentage}%` }"></div>
      </div>
      <span class="klok__cijfer" aria-hidden="true">{{ resterendeSeconden }}</span>
    </div>

    <p class="som">
      <span class="opgave">{{ vraagTekst(som) }}</span>
      <span class="teken">=</span>
      <input
        ref="veld"
        :value="invoer"
        class="antwoord"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        placeholder="?"
        aria-label="Jouw antwoord"
        :disabled="status !== 'wachten'"
        @input="schoon(($event.target as HTMLInputElement).value)"
        @keyup.enter="verstuur"
      />
    </p>

    <div class="feedback" role="status" aria-live="polite">
      <p v-if="status === 'goed'" class="feedback__goed">
        {{ lof }} 🎉 <span class="punten">+{{ verdiend }}</span>
      </p>
      <p v-else-if="status === 'fout'" class="feedback__fout">
        Bijna! {{ vraagTekst(som) }} = <strong>{{ juist }}</strong>
      </p>
      <p v-else-if="status === 'traag'" class="feedback__fout">
        Tijd op! {{ vraagTekst(som) }} = <strong>{{ juist }}</strong>
      </p>
    </div>

    <button
      v-if="status === 'wachten'"
      type="button"
      class="knop"
      :disabled="!magVersturen"
      @click="verstuur"
    >
      Controleer
    </button>
    <button v-else type="button" class="knop knop--verder" @click="nuVerder">Verder</button>
  </section>
</template>

<style scoped>
.vraag {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: 100%;
}

.balk {
  width: 100%;
  height: 0.75rem;
  border-radius: 999px;
  background: var(--color-background-mute);
  overflow: hidden;
}

.balk__vulling {
  height: 100%;
  border-radius: 999px;
  background: var(--maal-primair);
  transition: width 0.35s ease;
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  font-size: 0.95rem;
  opacity: 0.8;
}

.reeks {
  font-weight: 700;
  color: var(--maal-primair);
  opacity: 1;
}

.klok {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
}

.klok__spoor {
  flex: 1;
  height: 0.5rem;
  border-radius: 999px;
  background: var(--color-background-mute);
  overflow: hidden;
}

.klok__vulling {
  height: 100%;
  border-radius: 999px;
  background: var(--maal-goed);
  transition: width 0.1s linear;
}

.klok__cijfer {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--maal-goed);
  min-width: 1.5em;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.klok--bijna .klok__vulling,
.klok--bijna .klok__cijfer {
  background: none;
  color: var(--maal-fout);
}

.klok--bijna .klok__vulling {
  background: var(--maal-fout);
}

.som {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.75rem 0;
  font-size: clamp(2.2rem, 10vw, 3.5rem);
  font-weight: 700;
  color: var(--color-heading);
  line-height: 1.1;
}

.teken {
  opacity: 0.5;
}

.antwoord {
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  color: var(--color-heading);
  width: 3.5em;
  text-align: center;
  padding: 0.1em 0.15em;
  border: 4px solid var(--color-border-hover);
  border-radius: 1rem;
  background: var(--color-background-soft);
  outline-offset: 4px;
}

.antwoord:focus {
  border-color: var(--maal-primair);
  outline: none;
}

.antwoord:disabled {
  opacity: 1;
}

.vraag--goed .antwoord {
  border-color: var(--maal-goed);
  color: var(--maal-goed);
  animation: pop 0.35s ease;
}

.vraag--fout .antwoord,
.vraag--traag .antwoord {
  border-color: var(--maal-fout);
  color: var(--maal-fout);
  animation: schud 0.4s ease;
}

.feedback {
  min-height: 2.5rem;
  font-size: 1.3rem;
  font-weight: 700;
  text-align: center;
}

.feedback__goed {
  color: var(--maal-goed);
  animation: pop 0.35s ease;
}

.punten {
  display: inline-block;
  font-size: 1rem;
  color: #fff;
  background: var(--maal-goed);
  border-radius: 999px;
  padding: 0.1em 0.7em;
  vertical-align: middle;
}

.feedback__fout {
  color: var(--maal-fout);
}

.knop {
  font-family: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff;
  background: var(--maal-primair);
  border: 0;
  border-radius: 999px;
  padding: 0.7rem 3rem;
  cursor: pointer;
  box-shadow: 0 5px 0 var(--maal-primair-diep);
  transition: transform 0.12s ease;
}

.knop:active:not(:disabled) {
  transform: translateY(3px);
  box-shadow: 0 2px 0 var(--maal-primair-diep);
}

.knop:disabled {
  background: var(--color-border-hover);
  box-shadow: none;
  cursor: not-allowed;
}

.knop--verder {
  background: var(--maal-goed);
  box-shadow: 0 5px 0 var(--maal-goed-diep);
}

@keyframes pop {
  50% {
    transform: scale(1.15);
  }
}

@keyframes schud {
  25% {
    transform: translateX(-8px);
  }
  75% {
    transform: translateX(8px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .vraag--goed .antwoord,
  .vraag--fout .antwoord,
  .vraag--traag .antwoord,
  .feedback__goed {
    animation: none;
  }
}
</style>
