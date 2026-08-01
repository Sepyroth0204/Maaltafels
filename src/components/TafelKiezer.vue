<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BewerkingKeuze, Instellingen } from '@/composables/useQuiz'
import { gemiddeldePunten, STANDAARD_INSTELLINGEN } from '@/composables/useQuiz'
import { laatsteNaam, useScorebord } from '@/composables/useScorebord'
import ScoreBord from './ScoreBord.vue'

const props = defineProps<{
  vorige?: Instellingen
}>()

const emit = defineEmits<{
  start: [instellingen: Instellingen]
}>()

const ALLE_TAFELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const AANTAL_KEUZES = [10, 20, 30]

const BEWERKINGEN: { waarde: BewerkingKeuze; label: string }[] = [
  { waarde: 'maal', label: '7 × 8' },
  { waarde: 'deel', label: '56 : 7' },
  { waarde: 'beide', label: 'Door elkaar' },
]

const LIMIETEN: { waarde: number; label: string }[] = [
  { waarde: 15, label: 'Rustig\n15 sec' },
  { waarde: 10, label: 'Normaal\n10 sec' },
  { waarde: 5, label: 'Snel\n5 sec' },
  { waarde: 0, label: 'Geen klok' },
]

const vertrek = props.vorige ?? STANDAARD_INSTELLINGEN

const naam = ref(vertrek.naam || laatsteNaam())
const gekozen = ref<number[]>([...vertrek.tafels])
const aantal = ref(vertrek.aantal)
const bewerking = ref<BewerkingKeuze>(vertrek.bewerking)
const limiet = ref(vertrek.limietSeconden)

const heeftNaam = computed(() => naam.value.trim().length > 0)
const magStarten = computed(() => heeftNaam.value && gekozen.value.length > 0)

/** Vooraf laten zien wat deze keuze oplevert: makkelijke tafels tellen lichter. */
const puntenPerSom = computed(() => gemiddeldePunten(gekozen.value, bewerking.value, limiet.value))
const rondeWaarde = computed(() => puntenPerSom.value * aantal.value)

const { ranglijst, wijzig, verwijder, wis } = useScorebord()

// Het bord staat dichtgeklapt zodat het startscherm overzichtelijk blijft. Het
// volgt het gekozen aantal sommen, want daar gaat de ranglijst per stuk over.
const toonBord = ref(false)
const bordPosten = computed(() => ranglijst('maaltafels', aantal.value))

function wissel(tafel: number) {
  gekozen.value = gekozen.value.includes(tafel)
    ? gekozen.value.filter((t) => t !== tafel)
    : [...gekozen.value, tafel].sort((a, b) => a - b)
}

function kiesAlles() {
  gekozen.value = [...ALLE_TAFELS]
}

function kiesNiets() {
  gekozen.value = []
}

function starten() {
  if (!magStarten.value) return
  emit('start', {
    naam: naam.value.trim(),
    tafels: gekozen.value,
    aantal: aantal.value,
    bewerking: bewerking.value,
    limietSeconden: limiet.value,
  })
}
</script>

<template>
  <section class="kiezer">
    <label class="naam">
      <span>Wie speelt er?</span>
      <input
        v-model="naam"
        type="text"
        maxlength="16"
        autocomplete="off"
        placeholder="Jouw naam"
        @keyup.enter="starten"
      />
    </label>

    <h2>Welke tafels?</h2>
    <div class="tegels">
      <button
        v-for="tafel in ALLE_TAFELS"
        :key="tafel"
        type="button"
        class="tegel"
        :class="{ actief: gekozen.includes(tafel) }"
        :aria-pressed="gekozen.includes(tafel)"
        @click="wissel(tafel)"
      >
        {{ tafel }}
      </button>
    </div>

    <div class="snelkeuze">
      <button type="button" class="link" @click="kiesAlles">Alles aan</button>
      <button type="button" class="link" @click="kiesNiets">Alles uit</button>
    </div>

    <h2>Maal of delen?</h2>
    <div class="rij rij--drie">
      <button
        v-for="keuze in BEWERKINGEN"
        :key="keuze.waarde"
        type="button"
        class="tegel tegel--plat"
        :class="{ actief: bewerking === keuze.waarde }"
        :aria-pressed="bewerking === keuze.waarde"
        @click="bewerking = keuze.waarde"
      >
        {{ keuze.label }}
      </button>
    </div>

    <h2>Hoeveel sommen?</h2>
    <div class="rij rij--drie">
      <button
        v-for="keuze in AANTAL_KEUZES"
        :key="keuze"
        type="button"
        class="tegel tegel--plat"
        :class="{ actief: aantal === keuze }"
        :aria-pressed="aantal === keuze"
        @click="aantal = keuze"
      >
        {{ keuze }}
      </button>
    </div>

    <h2>Hoeveel tijd per som?</h2>
    <div class="rij rij--vier">
      <button
        v-for="keuze in LIMIETEN"
        :key="keuze.waarde"
        type="button"
        class="tegel tegel--plat tegel--klok"
        :class="{ actief: limiet === keuze.waarde }"
        :aria-pressed="limiet === keuze.waarde"
        @click="limiet = keuze.waarde"
      >
        {{ keuze.label }}
      </button>
    </div>

    <p v-if="gekozen.length > 0" class="waarde">
      <span class="waarde__cijfer">± {{ puntenPerSom }}</span>
      <span class="waarde__uitleg">
        punten per juiste som — samen zo'n {{ rondeWaarde }} voor deze ronde
      </span>
    </p>

    <button type="button" class="start" :disabled="!magStarten" @click="starten">Starten</button>
    <p v-if="!heeftNaam" class="hint">Vul eerst je naam in.</p>
    <p v-else-if="gekozen.length === 0" class="hint">Kies minstens één tafel.</p>
    <p v-else class="hint">
      Moeilijke tafels, delen en een strakke klok leveren meer punten op. Drie juiste antwoorden op
      rij geven bonus.
    </p>

    <button
      type="button"
      class="link bord-schakelaar"
      :aria-expanded="toonBord"
      @click="toonBord = !toonBord"
    >
      {{ toonBord ? 'Scorebord verbergen' : 'Scorebord bekijken' }}
    </button>

    <ScoreBord
      v-if="toonBord"
      :posten="bordPosten"
      :aantal="aantal"
      @wissen="wis('maaltafels')"
      @wijzigen="wijzig"
      @verwijderen="verwijder"
    />
  </section>
</template>

<style scoped>
.kiezer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

h2 {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--color-heading);
  margin-top: 0.75rem;
}

.naam {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  width: 100%;
  max-width: 18rem;
}

.naam span {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--color-heading);
}

.naam input {
  font-family: inherit;
  font-size: 1.3rem;
  font-weight: 700;
  text-align: center;
  color: var(--color-heading);
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 3px solid var(--color-border-hover);
  border-radius: 1rem;
  background: var(--color-background-soft);
}

.naam input:focus {
  border-color: var(--maal-primair);
  outline: none;
}

.tegels {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.75rem;
  width: 100%;
  max-width: 26rem;
}

.rij {
  display: grid;
  gap: 0.6rem;
  width: 100%;
  max-width: 24rem;
}

.rij--drie {
  grid-template-columns: repeat(3, 1fr);
}

.rij--vier {
  grid-template-columns: repeat(4, 1fr);
}

.tegel {
  font-family: inherit;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-heading);
  aspect-ratio: 1;
  border: 3px solid var(--color-border-hover);
  border-radius: 1rem;
  background: var(--color-background-soft);
  cursor: pointer;
  transition:
    transform 0.12s ease,
    background-color 0.2s,
    border-color 0.2s;
}

.tegel--plat {
  aspect-ratio: auto;
  font-size: 1.1rem;
  padding: 0.65rem 0.25rem;
}

.tegel--klok {
  font-size: 0.85rem;
  line-height: 1.35;
  white-space: pre-line;
}

.tegel:hover {
  border-color: var(--maal-primair);
}

.tegel:active {
  transform: scale(0.94);
}

.tegel.actief {
  background: var(--maal-primair);
  border-color: var(--maal-primair);
  color: #fff;
}

.snelkeuze {
  display: flex;
  gap: 1.5rem;
}

.link {
  font-family: inherit;
  font-size: 0.95rem;
  color: var(--maal-primair);
  background: none;
  border: 0;
  padding: 0.25rem;
  text-decoration: underline;
  cursor: pointer;
}

.waarde {
  display: flex;
  align-items: baseline;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  width: 100%;
  max-width: 24rem;
  margin-top: 1.5rem;
  padding: 0.6rem 1rem;
  border-radius: 1rem;
  background: var(--color-background-soft);
  text-align: center;
}

.waarde__cijfer {
  font-size: 1.4rem;
  font-weight: 800;
  color: var(--maal-primair);
  font-variant-numeric: tabular-nums;
}

.waarde__uitleg {
  font-size: 0.85rem;
  opacity: 0.75;
}

.start {
  font-family: inherit;
  font-size: 1.4rem;
  font-weight: 700;
  color: #fff;
  background: var(--maal-goed);
  border: 0;
  border-radius: 999px;
  padding: 0.85rem 3.5rem;
  margin-top: 1.5rem;
  cursor: pointer;
  box-shadow: 0 6px 0 var(--maal-goed-diep);
  transition: transform 0.12s ease;
}

/* De waardekaart geeft al lucht; dan hoeft de knop er niet nog eens bij. */
.waarde + .start {
  margin-top: 0.5rem;
}

.start:active:not(:disabled) {
  transform: translateY(4px);
  box-shadow: 0 2px 0 var(--maal-goed-diep);
}

.start:disabled {
  background: var(--color-border-hover);
  box-shadow: none;
  cursor: not-allowed;
}

.hint {
  font-size: 0.9rem;
  opacity: 0.75;
  text-align: center;
}

.bord-schakelaar {
  margin-top: 0.5rem;
  font-weight: 700;
}

@media (max-width: 30rem) {
  .tegels {
    gap: 0.5rem;
  }

  .tegel {
    font-size: 1.2rem;
    border-radius: 0.75rem;
  }
}
</style>
