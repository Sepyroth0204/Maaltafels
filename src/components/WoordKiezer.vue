<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AANTAL_KEUZES,
  alleVragen,
  gemiddeldePunten,
  STANDAARD_INSTELLINGEN,
  type RichtingKeuze,
  type WoordInstellingen,
} from '@/composables/useWoorden'
import { THEMAS } from '@/data/franseWoorden'
import { laatsteNaam, useScorebord } from '@/composables/useScorebord'
import ScoreBord from './ScoreBord.vue'

const props = defineProps<{
  vorige?: WoordInstellingen
}>()

const emit = defineEmits<{
  start: [instellingen: WoordInstellingen]
}>()

const RICHTINGEN: { waarde: RichtingKeuze; label: string }[] = [
  { waarde: 'frnl', label: 'FR → NL\nvertalen' },
  { waarde: 'nlfr', label: 'NL → FR\nzelf schrijven' },
  { waarde: 'beide', label: 'Door elkaar' },
]

const LIMIETEN: { waarde: number; label: string }[] = [
  { waarde: 0, label: 'Geen klok' },
  { waarde: 30, label: 'Rustig\n30 sec' },
  { waarde: 20, label: 'Normaal\n20 sec' },
  { waarde: 10, label: 'Snel\n10 sec' },
]

const vertrek = props.vorige ?? STANDAARD_INSTELLINGEN

const naam = ref(vertrek.naam || laatsteNaam())
const gekozen = ref<string[]>([...vertrek.themaIds])
const aantal = ref(vertrek.aantal)
const richting = ref<RichtingKeuze>(vertrek.richting)
const limiet = ref(vertrek.limietSeconden)

const heeftNaam = computed(() => naam.value.trim().length > 0)
const beschikbaar = computed(() => alleVragen(gekozen.value, richting.value).length)
const magStarten = computed(() => heeftNaam.value && gekozen.value.length > 0)

/** Vooraf laten zien wat deze keuze oplevert: korte woordjes tellen lichter. */
const puntenPerWoord = computed(() => gemiddeldePunten(gekozen.value, richting.value, limiet.value))
const rondeWaarde = computed(() => puntenPerWoord.value * aantal.value)

const { ranglijst, wijzig, verwijder, wis } = useScorebord()
const toonBord = ref(false)
const bordPosten = computed(() => ranglijst('frans', aantal.value))

/** Aan- of uitzetten; de volgorde blijft altijd die van de themalijst. */
function wissel(id: string) {
  const nieuw = gekozen.value.includes(id)
    ? gekozen.value.filter((gekozenId) => gekozenId !== id)
    : [...gekozen.value, id]
  gekozen.value = THEMAS.filter((thema) => nieuw.includes(thema.id)).map((thema) => thema.id)
}

function kiesAlles() {
  gekozen.value = THEMAS.map((thema) => thema.id)
}

function kiesNiets() {
  gekozen.value = []
}

function starten() {
  if (!magStarten.value) return
  emit('start', {
    naam: naam.value.trim(),
    themaIds: gekozen.value,
    aantal: aantal.value,
    richting: richting.value,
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

    <h2>Welke thema's?</h2>
    <div class="themas">
      <button
        v-for="thema in THEMAS"
        :key="thema.id"
        type="button"
        class="thema"
        :class="{ actief: gekozen.includes(thema.id) }"
        :aria-pressed="gekozen.includes(thema.id)"
        @click="wissel(thema.id)"
      >
        <span class="thema__naam">{{ thema.naam }}</span>
        <span class="thema__aantal">{{ thema.woorden.length }}</span>
      </button>
    </div>

    <div class="snelkeuze">
      <button type="button" class="link" @click="kiesAlles">Alles aan</button>
      <button type="button" class="link" @click="kiesNiets">Alles uit</button>
    </div>

    <h2>Welke richting?</h2>
    <div class="rij rij--drie">
      <button
        v-for="keuze in RICHTINGEN"
        :key="keuze.waarde"
        type="button"
        class="tegel tegel--regels"
        :class="{ actief: richting === keuze.waarde }"
        :aria-pressed="richting === keuze.waarde"
        @click="richting = keuze.waarde"
      >
        {{ keuze.label }}
      </button>
    </div>

    <h2>Hoeveel woorden?</h2>
    <div class="rij rij--drie">
      <button
        v-for="keuze in AANTAL_KEUZES"
        :key="keuze"
        type="button"
        class="tegel"
        :class="{ actief: aantal === keuze }"
        :aria-pressed="aantal === keuze"
        @click="aantal = keuze"
      >
        {{ keuze }}
      </button>
    </div>

    <h2>Hoeveel tijd per woord?</h2>
    <div class="rij rij--vier">
      <button
        v-for="keuze in LIMIETEN"
        :key="keuze.waarde"
        type="button"
        class="tegel tegel--regels"
        :class="{ actief: limiet === keuze.waarde }"
        :aria-pressed="limiet === keuze.waarde"
        @click="limiet = keuze.waarde"
      >
        {{ keuze.label }}
      </button>
    </div>

    <p v-if="gekozen.length > 0" class="waarde">
      <span class="waarde__cijfer">± {{ puntenPerWoord }}</span>
      <span class="waarde__uitleg">
        punten per juist woord — samen zo'n {{ rondeWaarde }} voor deze ronde, uit
        {{ beschikbaar }} mogelijke vragen
      </span>
    </p>

    <button type="button" class="start" :disabled="!magStarten" @click="starten">Starten</button>
    <p v-if="!heeftNaam" class="hint">Vul eerst je naam in.</p>
    <p v-else-if="gekozen.length === 0" class="hint">Kies minstens één thema.</p>
    <p v-else class="hint">
      Lange woorden en zinnen leveren meer punten op, en naar het Frans schrijven telt zwaarder dan
      vertalen naar het Nederlands. Accenten en hoofdletters hoeven niet.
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
      accent="frans"
      eenheid="woorden"
      @wissen="wis('frans')"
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
  border-color: var(--frans-primair);
  outline: none;
}

.themas {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
  width: 100%;
  max-width: 26rem;
}

.thema {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  text-align: left;
  color: var(--color-heading);
  padding: 0.55rem 0.7rem;
  border: 3px solid var(--color-border-hover);
  border-radius: 0.75rem;
  background: var(--color-background-soft);
  cursor: pointer;
  transition:
    transform 0.12s ease,
    background-color 0.2s,
    border-color 0.2s;
}

.thema:hover {
  border-color: var(--frans-primair);
}

.thema:active {
  transform: scale(0.97);
}

.thema.actief {
  background: var(--frans-primair);
  border-color: var(--frans-primair);
  color: #fff;
}

.thema__aantal {
  font-size: 0.75rem;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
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
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-heading);
  padding: 0.65rem 0.25rem;
  border: 3px solid var(--color-border-hover);
  border-radius: 1rem;
  background: var(--color-background-soft);
  cursor: pointer;
  transition:
    transform 0.12s ease,
    background-color 0.2s,
    border-color 0.2s;
}

.tegel--regels {
  font-size: 0.85rem;
  line-height: 1.35;
  white-space: pre-line;
}

.tegel:hover {
  border-color: var(--frans-primair);
}

.tegel:active {
  transform: scale(0.94);
}

.tegel.actief {
  background: var(--frans-primair);
  border-color: var(--frans-primair);
  color: #fff;
}

.snelkeuze {
  display: flex;
  gap: 1.5rem;
}

.link {
  font-family: inherit;
  font-size: 0.95rem;
  color: var(--frans-primair);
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
  color: var(--frans-primair);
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
  max-width: 26rem;
}

.bord-schakelaar {
  margin-top: 0.5rem;
  font-weight: 700;
}

@media (max-width: 30rem) {
  .themas {
    grid-template-columns: 1fr;
  }
}
</style>
