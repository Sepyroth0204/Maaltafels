<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import { datumTekst, useOverzicht } from '@/composables/useOverzicht'
import { useBeheer } from '@/composables/useBeheer'
import { useScorebord, type Spel } from '@/composables/useScorebord'
import { tijdTekst } from '@/composables/useQuiz'
import { ALLE_WOORDEN, THEMAS } from '@/data/franseWoorden'

const PIN_LENGTE = 4

const { samenvattingen, spelers, recent, totaalRondes } = useOverzicht()
const { wis } = useScorebord()
const { ontgrendeld, ontgrendel, vergrendel } = useBeheer()

const vraagtPin = ref(false)
const pin = ref('')
const pinFout = ref(false)
const pinVeld = useTemplateRef<HTMLInputElement>('pinVeld')
const bevestig = ref<Spel | 'alles' | undefined>()

const ROUTE_VAN: Record<Spel, string> = { maaltafels: '/maaltafels', frans: '/frans' }
const ACCENT_VAN: Record<Spel, string> = { maaltafels: 'maal', frans: 'frans' }

const leeg = computed(() => totaalRondes.value === 0)

function wisselSlot() {
  bevestig.value = undefined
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

/** Wissen gaat in twee stappen: eerst vragen, dan pas doen. */
function vraagWissen(wat: Spel | 'alles') {
  bevestig.value = wat
}

function wisNu() {
  if (!bevestig.value) return
  wis(bevestig.value === 'alles' ? undefined : bevestig.value)
  bevestig.value = undefined
}
</script>

<template>
  <main class="dashboard">
    <p v-if="leeg" class="leeg">
      Nog niets gespeeld. Kies hierboven een oefening; zodra er een ronde af is, verschijnt hier het
      overzicht.
    </p>

    <section class="kaarten">
      <article
        v-for="vat in samenvattingen"
        :key="vat.spel"
        class="kaart"
        :class="`kaart--${ACCENT_VAN[vat.spel]}`"
      >
        <h2>{{ vat.naam }}</h2>

        <p class="kaart__beste">
          <span class="kaart__punten">{{ vat.bestePunten }}</span>
          <span class="kaart__label">
            {{ vat.besteNaam ? `beste ronde · ${vat.besteNaam}` : 'nog geen ronde' }}
          </span>
        </p>

        <dl class="kaart__cijfers">
          <div>
            <dt>Rondes</dt>
            <dd>{{ vat.rondes }}</dd>
          </div>
          <div>
            <dt>Juist</dt>
            <dd>{{ vat.percentageJuist }}%</dd>
          </div>
          <div>
            <dt>Punten</dt>
            <dd>{{ vat.totaalPunten }}</dd>
          </div>
          <div>
            <dt>Laatst</dt>
            <dd>{{ datumTekst(vat.laatsteDatum) }}</dd>
          </div>
        </dl>

        <RouterLink class="kaart__knop" :to="ROUTE_VAN[vat.spel]">Oefenen</RouterLink>
      </article>
    </section>

    <section v-if="spelers.length > 0" class="blok">
      <h2>Spelers</h2>
      <div class="tabel-omhulsel">
        <table class="tabel">
          <thead>
            <tr>
              <th scope="col">Speler</th>
              <th scope="col">Rondes</th>
              <th scope="col">Punten</th>
              <th scope="col">Beste ×</th>
              <th scope="col">Beste FR</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rij in spelers" :key="rij.naam">
              <th scope="row">{{ rij.naam }}</th>
              <td>{{ rij.rondes }}</td>
              <td class="nadruk">{{ rij.punten }}</td>
              <td>{{ rij.beste.maaltafels || '—' }}</td>
              <td>{{ rij.beste.frans || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="recent.length > 0" class="blok">
      <h2>Laatste uitslagen</h2>
      <ul class="recent">
        <li v-for="post in recent" :key="post.id" class="recent__rij">
          <span class="merk" :class="`merk--${ACCENT_VAN[post.spel]}`">
            {{ post.spel === 'frans' ? 'FR' : '×' }}
          </span>
          <span class="recent__naam">{{ post.naam }}</span>
          <span class="recent__detail">
            {{ post.goed }}/{{ post.totaal }} · {{ tijdTekst(post.tijdMs) }} · {{ post.oefening }}
          </span>
          <span class="recent__punten">{{ post.punten }}</span>
        </li>
      </ul>
    </section>

    <section class="blok">
      <div class="blok__kop">
        <h2>Opties</h2>
        <button type="button" class="link" @click="wisselSlot">
          {{ ontgrendeld ? 'Klaar' : 'Ontgrendelen' }}
        </button>
      </div>

      <form v-if="vraagtPin" class="pin" @submit.prevent="probeer">
        <label class="pin__label" for="dashboard-pincode">Pincode van de begeleider</label>
        <div class="pin__rij">
          <input
            id="dashboard-pincode"
            ref="pinVeld"
            :value="pin"
            class="pin__veld"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            :maxlength="PIN_LENGTE"
            @input="schoonPin(($event.target as HTMLInputElement).value)"
          />
          <button type="button" class="link" @click="stopPin">Annuleren</button>
        </div>
        <p v-if="pinFout" class="pin__fout" role="alert">Verkeerde code, probeer opnieuw.</p>
      </form>

      <dl class="feiten">
        <div>
          <dt>Franse woorden</dt>
          <dd>{{ ALLE_WOORDEN.length }} in {{ THEMAS.length }} thema's</dd>
        </div>
        <div>
          <dt>Bewaarde rondes</dt>
          <dd>{{ totaalRondes }}</dd>
        </div>
      </dl>

      <p v-if="!ontgrendeld" class="opties__uitleg">
        Scores wissen kan achter de pincode. Losse uitslagen bijstellen doe je op het scorebord
        zelf, onderaan elke oefening.
      </p>

      <div v-else class="opties">
        <button type="button" class="opties__knop" @click="vraagWissen('maaltafels')">
          Maaltafelscores wissen
        </button>
        <button type="button" class="opties__knop" @click="vraagWissen('frans')">
          Franse scores wissen
        </button>
        <button
          type="button"
          class="opties__knop opties__knop--alles"
          @click="vraagWissen('alles')"
        >
          Alles wissen
        </button>
      </div>

      <p v-if="bevestig" class="bevestig" role="alert">
        <span>
          Zeker weten? Dit verwijdert
          {{
            bevestig === 'alles'
              ? 'alle uitslagen van beide oefeningen'
              : bevestig === 'frans'
                ? 'alle Franse uitslagen'
                : 'alle maaltafeluitslagen'
          }}. Dit kan niet ongedaan gemaakt worden.
        </span>
        <span class="bevestig__knoppen">
          <button type="button" class="bevestig__ja" @click="wisNu">Ja, wissen</button>
          <button type="button" class="link" @click="bevestig = undefined">Annuleren</button>
        </span>
      </p>
    </section>
  </main>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.leeg {
  padding: 1rem 1.25rem;
  border-radius: 1rem;
  background: var(--color-background-soft);
  font-size: 0.95rem;
  opacity: 0.8;
}

.kaarten {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.kaart {
  --kaart-accent: var(--maal-primair);

  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.25rem;
  border-radius: 1.25rem;
  background: var(--color-background-soft);
  border-top: 5px solid var(--kaart-accent);
}

.kaart--frans {
  --kaart-accent: var(--frans-primair);
}

.kaart h2 {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-heading);
}

.kaart__beste {
  display: flex;
  flex-direction: column;
}

.kaart__punten {
  font-size: 2.5rem;
  font-weight: 800;
  line-height: 1;
  color: var(--kaart-accent);
  font-variant-numeric: tabular-nums;
}

.kaart__label {
  font-size: 0.8rem;
  opacity: 0.75;
  overflow-wrap: anywhere;
}

.kaart__cijfers {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
}

.kaart__cijfers dt {
  font-size: 0.7rem;
  opacity: 0.7;
}

.kaart__cijfers dd {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-heading);
  font-variant-numeric: tabular-nums;
}

.kaart__knop {
  margin-top: auto;
  align-self: flex-start;
  font-size: 0.95rem;
  font-weight: 700;
  color: #fff;
  background: var(--kaart-accent);
  border-radius: 999px;
  padding: 0.45rem 1.4rem;
  text-decoration: none;
}

.blok {
  padding: 1.25rem;
  border-radius: 1.25rem;
  background: var(--color-background-soft);
}

.blok__kop {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}

.blok h2 {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-heading);
  margin-bottom: 0.75rem;
}

.blok__kop h2 {
  margin-bottom: 0;
}

.tabel-omhulsel {
  overflow-x: auto;
}

.tabel {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.tabel th,
.tabel td {
  padding: 0.4rem 0.5rem;
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.tabel thead th {
  font-size: 0.75rem;
  font-weight: 700;
  opacity: 0.7;
  border-bottom: 2px solid var(--color-border);
}

.tabel tbody th,
.tabel thead th:first-child {
  text-align: left;
  font-weight: 700;
  color: var(--color-heading);
  white-space: normal;
  overflow-wrap: anywhere;
}

.tabel tbody tr + tr th,
.tabel tbody tr + tr td {
  border-top: 1px solid var(--color-border);
}

.nadruk {
  font-weight: 700;
  color: var(--color-heading);
}

.recent {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.recent__rij {
  display: grid;
  grid-template-columns: 1.75rem 1fr auto;
  align-items: baseline;
  gap: 0.1rem 0.6rem;
}

.merk {
  grid-row: span 2;
  align-self: center;
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 800;
  color: #fff;
  background: var(--maal-primair);
}

.merk--frans {
  background: var(--frans-primair);
}

.recent__naam {
  font-weight: 700;
  color: var(--color-heading);
  overflow-wrap: anywhere;
}

.recent__detail {
  grid-column: 2;
  font-size: 0.8rem;
  opacity: 0.75;
  overflow-wrap: anywhere;
}

.recent__punten {
  grid-row: span 2;
  align-self: center;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-heading);
  font-variant-numeric: tabular-nums;
}

.feiten {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
  margin: 0.75rem 0;
}

.feiten dt {
  font-size: 0.75rem;
  opacity: 0.7;
}

.feiten dd {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-heading);
}

.opties__uitleg {
  font-size: 0.85rem;
  opacity: 0.75;
}

.opties {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.opties__knop {
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-heading);
  background: var(--color-background);
  border: 2px solid var(--color-border-hover);
  border-radius: 999px;
  padding: 0.4rem 1rem;
  cursor: pointer;
}

.opties__knop:hover {
  border-color: var(--maal-fout);
}

.opties__knop--alles {
  color: #fff;
  background: var(--maal-fout);
  border-color: var(--maal-fout);
}

.bevestig {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  background: var(--color-background-mute);
  font-size: 0.85rem;
}

.bevestig__knoppen {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-left: auto;
}

.bevestig__ja {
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

.link {
  font-family: inherit;
  font-size: 0.85rem;
  color: var(--color-text);
  opacity: 0.7;
  background: none;
  border: 0;
  padding: 0.15rem;
  text-decoration: underline;
  cursor: pointer;
}

.pin {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0.75rem 0;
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

@media (max-width: 30rem) {
  .kaarten {
    grid-template-columns: 1fr;
  }

  .bevestig__knoppen {
    margin-left: 0;
  }
}
</style>
