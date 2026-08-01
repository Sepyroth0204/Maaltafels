<script setup lang="ts">
import { ref, watch } from 'vue'
import QuizResultaat from '@/components/QuizResultaat.vue'
import QuizVraag from '@/components/QuizVraag.vue'
import TafelKiezer from '@/components/TafelKiezer.vue'
import { oefeningTekst, useQuiz } from '@/composables/useQuiz'
import { bewaarNaam, useScorebord } from '@/composables/useScorebord'

const {
  fase,
  index,
  huidigeSom,
  nummer,
  totaal,
  reeks,
  besteReeks,
  voortgang,
  aantalGoed,
  punten,
  tijdMs,
  sterren,
  beurten,
  fouteSommen,
  instellingen,
  wedstrijd,
  start,
  beantwoord,
  volgende,
  opnieuw,
  oefenFouten,
  terugNaarKiezen,
} = useQuiz()

const { bewaar } = useScorebord()
const laatstePostId = ref<string>()

// Zodra een volle ronde af is, gaat de uitslag naar het scorebord. Extra
// rondes met alleen de fouten tellen bewust niet mee.
watch(fase, (nieuweFase) => {
  if (nieuweFase !== 'klaar') return
  if (!wedstrijd.value) {
    laatstePostId.value = undefined
    return
  }

  bewaarNaam(instellingen.value.naam)
  laatstePostId.value = bewaar({
    spel: 'maaltafels',
    naam: instellingen.value.naam,
    punten: punten.value,
    goed: aantalGoed.value,
    totaal: totaal.value,
    tijdMs: tijdMs.value,
    oefening: oefeningTekst(instellingen.value.tafels, instellingen.value.bewerking),
    limietSeconden: instellingen.value.limietSeconden,
  })
})
</script>

<template>
  <main class="kaart">
    <TafelKiezer v-if="fase === 'kiezen'" :vorige="instellingen" @start="start" />

    <QuizVraag
      v-else-if="fase === 'bezig' && huidigeSom"
      :key="index"
      :som="huidigeSom"
      :nummer="nummer"
      :totaal="totaal"
      :reeks="reeks"
      :voortgang="voortgang"
      :limiet-seconden="instellingen.limietSeconden"
      @antwoord="beantwoord"
      @volgende="volgende"
    />

    <QuizResultaat
      v-else-if="fase === 'klaar'"
      :naam="instellingen.naam"
      :aantal-goed="aantalGoed"
      :totaal="totaal"
      :punten="punten"
      :tijd-ms="tijdMs"
      :sterren="sterren"
      :beste-reeks="besteReeks"
      :beurten="beurten"
      :foute-sommen="fouteSommen"
      :wedstrijd="wedstrijd"
      :post-id="laatstePostId"
      @opnieuw="opnieuw"
      @oefen-fouten="oefenFouten"
      @andere-tafels="terugNaarKiezen"
    />
  </main>
</template>

<style scoped>
.kaart {
  width: 100%;
  max-width: 34rem;
  margin: 0 auto;
  padding: 2rem 1.5rem 2.5rem;
  border-radius: 1.5rem;
  background: var(--color-background);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.12);
}

@media (max-width: 30rem) {
  .kaart {
    padding: 1.25rem 1rem 2rem;
    box-shadow: none;
  }
}
</style>
