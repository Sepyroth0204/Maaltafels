<script setup lang="ts">
import { ref, watch } from 'vue'
import WoordKiezer from '@/components/WoordKiezer.vue'
import WoordVraag from '@/components/WoordVraag.vue'
import WoordResultaat from '@/components/WoordResultaat.vue'
import { oefeningTekst, useWoorden } from '@/composables/useWoorden'
import { bewaarNaam, useScorebord } from '@/composables/useScorebord'

const {
  fase,
  index,
  huidigeVraag,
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
  fouteVragen,
  instellingen,
  wedstrijd,
  start,
  beantwoord,
  volgende,
  opnieuw,
  oefenFouten,
  terugNaarKiezen,
} = useWoorden()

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
    spel: 'frans',
    naam: instellingen.value.naam,
    punten: punten.value,
    goed: aantalGoed.value,
    totaal: totaal.value,
    tijdMs: tijdMs.value,
    oefening: oefeningTekst(instellingen.value.themaIds, instellingen.value.richting),
    limietSeconden: instellingen.value.limietSeconden,
  })
})
</script>

<template>
  <main class="kaart">
    <WoordKiezer v-if="fase === 'kiezen'" :vorige="instellingen" @start="start" />

    <WoordVraag
      v-else-if="fase === 'bezig' && huidigeVraag"
      :key="index"
      :vraag="huidigeVraag"
      :nummer="nummer"
      :totaal="totaal"
      :reeks="reeks"
      :voortgang="voortgang"
      :limiet-seconden="instellingen.limietSeconden"
      @antwoord="beantwoord"
      @volgende="volgende"
    />

    <WoordResultaat
      v-else-if="fase === 'klaar'"
      :naam="instellingen.naam"
      :aantal-goed="aantalGoed"
      :totaal="totaal"
      :punten="punten"
      :tijd-ms="tijdMs"
      :sterren="sterren"
      :beste-reeks="besteReeks"
      :beurten="beurten"
      :foute-vragen="fouteVragen"
      :wedstrijd="wedstrijd"
      :post-id="laatstePostId"
      @opnieuw="opnieuw"
      @oefen-fouten="oefenFouten"
      @andere-themas="terugNaarKiezen"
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
