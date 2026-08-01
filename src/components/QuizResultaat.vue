<script setup lang="ts">
import { computed } from 'vue'
import { antwoordVan, tijdTekst, vraagTekst, type Beurt, type Som } from '@/composables/useQuiz'
import ScoreBord from './ScoreBord.vue'
import { useScorebord, type Scorepost } from '@/composables/useScorebord'

const props = defineProps<{
  naam: string
  aantalGoed: number
  totaal: number
  punten: number
  tijdMs: number
  sterren: number
  besteReeks: number
  beurten: Beurt[]
  fouteSommen: Som[]
  wedstrijd: boolean
  postId?: string
}>()

defineEmits<{
  opnieuw: []
  oefenFouten: []
  andereTafels: []
}>()

const { ranglijst, wijzig, verwijder, wis } = useScorebord()

const alleGoed = computed(() => props.aantalGoed === props.totaal && props.totaal > 0)

const titel = computed(() => {
  if (alleGoed.value) return `Alles juist, ${props.naam}! 🏆`
  if (props.sterren === 3) return 'Wauw, bijna perfect! 🎉'
  if (props.sterren === 2) return 'Goed bezig! 👏'
  if (props.sterren === 1) return 'Je bent op weg! 💪'
  return 'Oefening baart kunst! 🌱'
})

/** De fout gemaakte beurten, met het antwoord dat toen gegeven werd. */
const missers = computed(() => props.beurten.filter((beurt) => !beurt.goed))

const gemiddeldeTijd = computed(() =>
  props.beurten.length === 0 ? 0 : props.tijdMs / props.beurten.length,
)

const posten = computed<Scorepost[]>(() =>
  props.wedstrijd ? ranglijst('maaltafels', props.totaal) : [],
)
const plaats = computed(() =>
  props.postId ? posten.value.findIndex((post) => post.id === props.postId) + 1 : 0,
)
</script>

<template>
  <section class="resultaat">
    <h2>{{ titel }}</h2>

    <p class="sterren" :aria-label="`${sterren} van de 3 sterren`">
      <span v-for="ster in 3" :key="ster" :class="{ leeg: ster > sterren }">★</span>
    </p>

    <p class="punten">{{ punten }} <span>punten</span></p>

    <dl class="cijfers">
      <div>
        <dt>Juist</dt>
        <dd>{{ aantalGoed }}/{{ totaal }}</dd>
      </div>
      <div>
        <dt>Totale tijd</dt>
        <dd>{{ tijdTekst(tijdMs) }}</dd>
      </div>
      <div>
        <dt>Per som</dt>
        <dd>{{ tijdTekst(gemiddeldeTijd) }}</dd>
      </div>
      <div>
        <dt>Beste reeks</dt>
        <dd>{{ besteReeks }}</dd>
      </div>
    </dl>

    <p v-if="wedstrijd && plaats === 1" class="plaats plaats--top">
      Eerste plaats op het scorebord! 🥇
    </p>
    <p v-else-if="wedstrijd && plaats > 0" class="plaats">
      Je staat {{ plaats }}e van de {{ posten.length }}.
    </p>
    <p v-else-if="!wedstrijd" class="plaats">Extra ronde — telt niet mee voor het scorebord.</p>

    <div v-if="missers.length > 0" class="missers">
      <h3>Deze mag je nog eens oefenen</h3>
      <ul>
        <li v-for="(beurt, i) in missers" :key="i">
          <span class="misser__som">{{ vraagTekst(beurt.som) }}</span>
          <span class="misser__fout">{{
            beurt.gegeven === null ? 'tijd op' : `jij: ${beurt.gegeven}`
          }}</span>
          <span class="misser__goed">= {{ antwoordVan(beurt.som) }}</span>
        </li>
      </ul>
    </div>

    <ScoreBord
      v-if="wedstrijd"
      :posten="posten"
      :aantal="totaal"
      :markeer-id="postId"
      @wissen="wis('maaltafels')"
      @wijzigen="wijzig"
      @verwijderen="verwijder"
    />

    <div class="knoppen">
      <button type="button" class="knop" @click="$emit('opnieuw')">Nog een keer</button>
      <button
        v-if="fouteSommen.length > 0"
        type="button"
        class="knop knop--fouten"
        @click="$emit('oefenFouten')"
      >
        Oefen de {{ fouteSommen.length }} fouten
      </button>
      <button type="button" class="knop knop--stil" @click="$emit('andereTafels')">
        Andere speler of tafels
      </button>
    </div>
  </section>
</template>

<style scoped>
.resultaat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  text-align: center;
}

h2 {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--color-heading);
  overflow-wrap: anywhere;
}

.sterren {
  font-size: 2.75rem;
  line-height: 1.2;
  color: var(--maal-ster);
  letter-spacing: 0.15em;
}

.sterren .leeg {
  color: var(--color-border-hover);
}

.punten {
  font-size: 3rem;
  font-weight: 800;
  line-height: 1;
  color: var(--maal-primair);
}

.punten span {
  font-size: 1.1rem;
  font-weight: 700;
  opacity: 0.8;
}

.cijfers {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
  width: 100%;
  max-width: 26rem;
  margin-top: 1rem;
}

.cijfers div {
  padding: 0.5rem 0.25rem;
  border-radius: 0.75rem;
  background: var(--color-background-soft);
}

.cijfers dt {
  font-size: 0.75rem;
  opacity: 0.7;
}

.cijfers dd {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-heading);
  font-variant-numeric: tabular-nums;
}

.plaats {
  margin-top: 0.75rem;
  font-weight: 700;
  color: var(--maal-primair);
}

.plaats--top {
  font-size: 1.2rem;
}

.missers {
  width: 100%;
  max-width: 26rem;
  margin-top: 1.5rem;
  padding: 1rem 1.25rem;
  border-radius: 1rem;
  background: var(--color-background-soft);
  text-align: left;
}

.missers h3 {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-heading);
  margin-bottom: 0.5rem;
}

.missers ul {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.missers li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 1.05rem;
}

.misser__som {
  font-weight: 700;
  color: var(--color-heading);
  min-width: 5.5em;
}

.misser__fout {
  font-size: 0.85rem;
  color: var(--maal-fout);
}

.misser__goed {
  font-weight: 700;
  color: var(--maal-goed);
  margin-left: auto;
}

.knoppen {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 1.75rem;
}

.knop {
  font-family: inherit;
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
  background: var(--maal-primair);
  border: 0;
  border-radius: 999px;
  padding: 0.65rem 1.75rem;
  cursor: pointer;
  box-shadow: 0 5px 0 var(--maal-primair-diep);
  transition: transform 0.12s ease;
}

.knop:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 var(--maal-primair-diep);
}

.knop--fouten {
  background: var(--maal-fout);
  box-shadow: 0 5px 0 var(--maal-fout-diep);
}

.knop--stil {
  background: transparent;
  color: var(--maal-primair);
  box-shadow: none;
  text-decoration: underline;
}

.knop--stil:active {
  transform: none;
  box-shadow: none;
}

@media (max-width: 30rem) {
  .cijfers {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
