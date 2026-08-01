<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { tijdTekst } from '@/composables/useQuiz'
import { useBeheer } from '@/composables/useBeheer'
import { MAX_NAAM, MAX_PUNTEN, type Scorepost } from '@/composables/useScorebord'

const props = withDefaults(
  defineProps<{
    posten: Scorepost[]
    aantal: number
    markeerId?: string
    maximum?: number
  }>(),
  { markeerId: undefined, maximum: 10 },
)

const emit = defineEmits<{
  wissen: []
  wijzigen: [id: string, aanpassing: { naam?: string; punten?: number }]
  verwijderen: [id: string]
}>()

const MEDAILLES = ['🥇', '🥈', '🥉']
const BEWERKING_TEKEN = { maal: '×', deel: ':', beide: '× :' } as const
const PIN_LENGTE = 4

const { ontgrendeld, ontgrendel, vergrendel } = useBeheer()

const vraagtPin = ref(false)
const pin = ref('')
const pinFout = ref(false)
const pinVeld = useTemplateRef<HTMLInputElement>('pinVeld')

/** Bij het bijstellen wil je aan élke uitslag kunnen, niet alleen aan de top. */
const zichtbaar = computed(() =>
  ontgrendeld.value ? props.posten : props.posten.slice(0, props.maximum),
)

/** "tafels 3, 7 ×" — zodat te zien is waarom de ene uitslag zwaarder telt dan de andere. */
function oefeningTekst(post: Scorepost): string {
  const tafels =
    post.tafels.length === 10
      ? 'alle tafels'
      : `${post.tafels.length === 1 ? 'tafel' : 'tafels'} ${post.tafels.join(', ')}`
  return `${tafels} ${BEWERKING_TEKEN[post.bewerking]}`
}

/** Staat de nieuwe uitslag buiten de top? Dan tonen we die er los onder. */
const eigenPlaats = computed(() =>
  props.markeerId ? props.posten.findIndex((post) => post.id === props.markeerId) : -1,
)
const buitenTop = computed(() =>
  !ontgrendeld.value && eigenPlaats.value >= props.maximum
    ? props.posten[eigenPlaats.value]
    : undefined,
)

function wisselSlot() {
  if (ontgrendeld.value) {
    vergrendel()
    return
  }
  vraagtPin.value = true
  pin.value = ''
  pinFout.value = false
  nextTick(() => pinVeld.value?.focus())
}

function stopPin() {
  vraagtPin.value = false
  pin.value = ''
  pinFout.value = false
}

function probeer() {
  if (ontgrendel(pin.value)) {
    stopPin()
    return
  }
  pinFout.value = true
  pin.value = ''
}

/** Alleen cijfers, en zodra er vier staan proberen we het meteen. */
function schoonPin(waarde: string) {
  pin.value = waarde.replace(/\D/g, '').slice(0, PIN_LENGTE)
  pinFout.value = false
  if (pin.value.length === PIN_LENGTE) probeer()
}

function pasNaamAan(post: Scorepost, gebeurtenis: Event) {
  const veld = gebeurtenis.target as HTMLInputElement
  const naam = veld.value.trim().slice(0, MAX_NAAM)
  // Een leeg naamveld negeren we; dan zet het veld zichzelf weer terug.
  if (naam.length === 0) {
    veld.value = post.naam
    return
  }
  veld.value = naam
  emit('wijzigen', post.id, { naam })
}

function pasPuntenAan(post: Scorepost, gebeurtenis: Event) {
  const veld = gebeurtenis.target as HTMLInputElement
  const ingevoerd = Number(veld.value)
  if (veld.value.trim() === '' || !Number.isFinite(ingevoerd)) {
    veld.value = String(post.punten)
    return
  }
  const punten = Math.min(MAX_PUNTEN, Math.max(0, Math.round(ingevoerd)))
  veld.value = String(punten)
  emit('wijzigen', post.id, { punten })
}
</script>

<template>
  <section class="bord">
    <header>
      <h3>Scorebord · {{ aantal }} sommen</h3>
      <button v-if="posten.length > 0" type="button" class="wis" @click="wisselSlot">
        {{ ontgrendeld ? 'Klaar' : 'Bijstellen' }}
      </button>
    </header>

    <form v-if="vraagtPin" class="pin" @submit.prevent="probeer">
      <label class="pin__label" for="pincode">Pincode van de begeleider</label>
      <div class="pin__rij">
        <input
          id="pincode"
          ref="pinVeld"
          :value="pin"
          class="pin__veld"
          type="password"
          inputmode="numeric"
          autocomplete="off"
          :maxlength="PIN_LENGTE"
          @input="schoonPin(($event.target as HTMLInputElement).value)"
        />
        <button type="button" class="wis" @click="stopPin">Annuleren</button>
      </div>
      <p v-if="pinFout" class="pin__fout" role="alert">Verkeerde code, probeer opnieuw.</p>
    </form>

    <p v-if="posten.length === 0" class="leeg">
      Nog geen uitslagen voor {{ aantal }} sommen. Wie zet de eerste tijd neer?
    </p>

    <ol v-else class="lijst">
      <li
        v-for="(post, i) in zichtbaar"
        :key="post.id"
        class="post"
        :class="{ eigen: post.id === markeerId, 'post--bewerken': ontgrendeld }"
      >
        <span class="plaats">{{ ontgrendeld ? `${i + 1}.` : (MEDAILLES[i] ?? `${i + 1}.`) }}</span>

        <template v-if="ontgrendeld">
          <input
            class="veld veld--naam"
            type="text"
            :value="post.naam"
            :maxlength="MAX_NAAM"
            autocomplete="off"
            :aria-label="`Naam op plaats ${i + 1}`"
            @change="pasNaamAan(post, $event)"
          />
          <input
            class="veld veld--punten"
            type="number"
            :value="post.punten"
            min="0"
            :max="MAX_PUNTEN"
            step="1"
            :aria-label="`Punten van ${post.naam}`"
            @change="pasPuntenAan(post, $event)"
          />
          <button
            type="button"
            class="weg"
            :aria-label="`Uitslag van ${post.naam} verwijderen`"
            @click="emit('verwijderen', post.id)"
          >
            ✕
          </button>
        </template>

        <template v-else>
          <span class="naam">{{ post.naam }}</span>
          <span class="punten">{{ post.punten }}</span>
        </template>

        <span class="detail">
          {{ post.goed }}/{{ post.totaal }} · {{ tijdTekst(post.tijdMs) }} ·
          {{ oefeningTekst(post) }}
        </span>
      </li>
    </ol>

    <div v-if="ontgrendeld && posten.length > 0" class="beheer">
      <p class="beheer__uitleg">
        Pas een naam of puntenaantal aan en klik ernaast; de ranglijst sorteert zich meteen opnieuw.
      </p>
      <button type="button" class="beheer__wis" @click="emit('wissen')">
        Alle uitslagen wissen
      </button>
    </div>

    <ol v-if="buitenTop" class="lijst lijst--los" :start="eigenPlaats + 1">
      <li class="post eigen">
        <span class="plaats">{{ eigenPlaats + 1 }}.</span>
        <span class="naam">{{ buitenTop.naam }}</span>
        <span class="detail">
          {{ buitenTop.goed }}/{{ buitenTop.totaal }} · {{ tijdTekst(buitenTop.tijdMs) }} ·
          {{ oefeningTekst(buitenTop) }}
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
  grid-column: 1;
  grid-row: 1 / span 2;
  align-self: center;
}

.naam {
  font-weight: 700;
  color: var(--color-heading);
  overflow-wrap: anywhere;
  grid-column: 2;
  grid-row: 1;
}

.post.eigen .naam {
  color: #fff;
}

.punten {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--maal-primair);
  grid-column: 3;
  grid-row: 1 / span 2;
  align-self: center;
  font-variant-numeric: tabular-nums;
}

.post.eigen .punten {
  color: #fff;
}

.detail {
  grid-column: 2;
  grid-row: 2;
  font-size: 0.85rem;
  opacity: 0.75;
}

/* --- Bijstellen achter de pincode --- */

.pin {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 0.75rem;
  padding: 0.75rem;
  border-radius: 0.75rem;
  background: var(--color-background-mute);
}

.pin__label {
  font-size: 0.85rem;
  opacity: 0.8;
}

.pin__rij {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.pin__veld {
  font-family: inherit;
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: 0.5em;
  text-align: center;
  color: var(--color-heading);
  width: 6rem;
  padding: 0.35rem 0.5rem;
  border: 3px solid var(--color-border-hover);
  border-radius: 0.6rem;
  background: var(--color-background);
}

.pin__veld:focus {
  border-color: var(--maal-primair);
  outline: none;
}

.pin__fout {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--maal-fout);
}

.post--bewerken {
  grid-template-columns: 2rem 1fr 4.5rem 1.75rem;
  align-items: center;
}

.veld {
  font-family: inherit;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-heading);
  min-width: 0;
  padding: 0.25rem 0.4rem;
  border: 2px solid var(--color-border-hover);
  border-radius: 0.5rem;
  background: var(--color-background);
  grid-row: 1;
}

.veld:focus {
  border-color: var(--maal-primair);
  outline: none;
}

.veld--naam {
  grid-column: 2;
}

.veld--punten {
  grid-column: 3;
  text-align: right;
  color: var(--maal-primair);
  font-variant-numeric: tabular-nums;
}

.weg {
  font-family: inherit;
  font-size: 1rem;
  line-height: 1;
  color: var(--maal-fout);
  background: none;
  border: 0;
  border-radius: 0.4rem;
  padding: 0.35rem;
  cursor: pointer;
  grid-column: 4;
  grid-row: 1 / span 2;
  align-self: center;
}

.weg:hover {
  background: var(--color-background-mute);
}

.post--bewerken .detail {
  grid-column: 2 / 4;
  grid-row: 2;
}

.beheer {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 2px dashed var(--color-border);
}

.beheer__uitleg {
  font-size: 0.8rem;
  opacity: 0.75;
}

.beheer__wis {
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  color: #fff;
  background: var(--maal-fout);
  border: 0;
  border-radius: 999px;
  padding: 0.4rem 1rem;
  cursor: pointer;
}
</style>
