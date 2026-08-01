import { ref } from 'vue'
import type { BewerkingKeuze } from './useQuiz'

/**
 * v2: de puntentelling weegt sinds kort de moeilijkheid van elke som mee. Oude
 * uitslagen zijn daardoor niet meer te vergelijken, dus die laten we achter
 * onder de vorige sleutel in plaats van ze in dezelfde ranglijst te mengen.
 */
const SLEUTEL = 'maaltafels-scorebord-v2'
const NAAM_SLEUTEL = 'maaltafels-naam'
/** Zo veel uitslagen bewaren we; daarna vallen de oudste weg. */
const MAX_POSTEN = 200
/** Bovengrens bij het handmatig bijstellen, zodat een typfout het bord niet sloopt. */
export const MAX_PUNTEN = 99999
/** Even lang als het naamveld in het startscherm. */
export const MAX_NAAM = 16

export interface Scorepost {
  id: string
  naam: string
  punten: number
  goed: number
  totaal: number
  tijdMs: number
  tafels: number[]
  bewerking: BewerkingKeuze
  limietSeconden: number
  datum: string
}

function lees(): Scorepost[] {
  try {
    const ruw = localStorage.getItem(SLEUTEL)
    if (!ruw) return []
    const data: unknown = JSON.parse(ruw)
    return Array.isArray(data) ? (data as Scorepost[]) : []
  } catch {
    // Kapotte of geblokkeerde opslag mag het spel niet tegenhouden.
    return []
  }
}

function schrijf(lijst: Scorepost[]) {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(lijst))
  } catch {
    // Bijvoorbeeld in privémodus: dan blijft de score alleen deze sessie staan.
  }
}

// Eén gedeelde lijst voor de hele app, zodat elk scherm dezelfde uitslagen ziet.
const posten = ref<Scorepost[]>(lees())

export function laatsteNaam(): string {
  try {
    return localStorage.getItem(NAAM_SLEUTEL) ?? ''
  } catch {
    return ''
  }
}

export function bewaarNaam(naam: string) {
  try {
    localStorage.setItem(NAAM_SLEUTEL, naam)
  } catch {
    // Niet erg: de naam moet dan opnieuw ingetypt worden.
  }
}

export function useScorebord() {
  function bewaar(post: Omit<Scorepost, 'id' | 'datum'>): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    posten.value = [{ ...post, id, datum: new Date().toISOString() }, ...posten.value].slice(
      0,
      MAX_POSTEN,
    )
    schrijf(posten.value)
    return id
  }

  /**
   * De ranglijst voor oefeningen van dezelfde lengte, want 30 sommen leveren
   * nu eenmaal meer punten op dan 10. Meeste punten eerst, bij gelijke stand
   * wint de snelste.
   */
  function ranglijst(aantal: number): Scorepost[] {
    return posten.value
      .filter((post) => post.totaal === aantal)
      .sort((a, b) => b.punten - a.punten || a.tijdMs - b.tijdMs)
  }

  function plaatsVan(id: string, aantal: number): number {
    return ranglijst(aantal).findIndex((post) => post.id === id) + 1
  }

  /**
   * Handmatig bijstellen door een volwassene: een naam rechtzetten of punten
   * corrigeren. Ongeldige invoer laat de post ongemoeid in plaats van hem te
   * bederven.
   */
  function wijzig(id: string, aanpassing: Partial<Pick<Scorepost, 'naam' | 'punten'>>) {
    posten.value = posten.value.map((post) => {
      if (post.id !== id) return post

      const naam = aanpassing.naam?.trim().slice(0, MAX_NAAM)
      const punten = aanpassing.punten
      return {
        ...post,
        naam: naam ? naam : post.naam,
        punten:
          punten !== undefined && Number.isFinite(punten)
            ? Math.min(MAX_PUNTEN, Math.max(0, Math.round(punten)))
            : post.punten,
      }
    })
    schrijf(posten.value)
  }

  function verwijder(id: string) {
    posten.value = posten.value.filter((post) => post.id !== id)
    schrijf(posten.value)
  }

  function wis() {
    posten.value = []
    schrijf(posten.value)
  }

  return { posten, bewaar, ranglijst, plaatsVan, wijzig, verwijder, wis }
}
