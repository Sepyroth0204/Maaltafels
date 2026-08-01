import { computed } from 'vue'
import { SPELLEN, useScorebord, type Scorepost, type Spel } from './useScorebord'

export interface SpelSamenvatting {
  spel: Spel
  naam: string
  rondes: number
  /** 0 als er nog niets gespeeld is. */
  bestePunten: number
  besteNaam: string
  totaalPunten: number
  /** Percentage juiste antwoorden over alle rondes samen. */
  percentageJuist: number
  laatsteDatum?: string
}

export interface SpelerRij {
  naam: string
  rondes: number
  punten: number
  /** Beste ronde per spel; 0 als dat spel nog niet gespeeld is. */
  beste: Record<Spel, number>
}

function leeg(spel: Spel): SpelSamenvatting {
  return {
    spel,
    naam: SPELLEN.find((s) => s.id === spel)?.naam ?? spel,
    rondes: 0,
    bestePunten: 0,
    besteNaam: '',
    totaalPunten: 0,
    percentageJuist: 0,
  }
}

/** Alles wat er over één spel te zeggen valt, in één keer uitgerekend. */
export function vatSamen(posten: Scorepost[], spel: Spel): SpelSamenvatting {
  const eigen = posten.filter((post) => post.spel === spel)
  if (eigen.length === 0) return leeg(spel)

  const beste = eigen.reduce((a, b) => (b.punten > a.punten ? b : a))
  const goed = eigen.reduce((som, post) => som + post.goed, 0)
  const gevraagd = eigen.reduce((som, post) => som + post.totaal, 0)

  return {
    ...leeg(spel),
    rondes: eigen.length,
    bestePunten: beste.punten,
    besteNaam: beste.naam,
    totaalPunten: eigen.reduce((som, post) => som + post.punten, 0),
    percentageJuist: gevraagd === 0 ? 0 : Math.round((goed / gevraagd) * 100),
    // De lijst staat nieuwste eerst, dus de eerste is de recentste.
    laatsteDatum: eigen[0]?.datum,
  }
}

/**
 * Eén rij per speler, over beide spellen heen. Namen die alleen in
 * hoofdlettergebruik verschillen tellen als dezelfde speler; we tonen de
 * schrijfwijze die het eerst voorbijkwam.
 */
export function perSpeler(posten: Scorepost[]): SpelerRij[] {
  const rijen = new Map<string, SpelerRij>()

  for (const post of posten) {
    const sleutel = post.naam.trim().toLowerCase()
    const rij = rijen.get(sleutel) ?? {
      naam: post.naam.trim(),
      rondes: 0,
      punten: 0,
      beste: { maaltafels: 0, frans: 0 },
    }

    rij.rondes += 1
    rij.punten += post.punten
    rij.beste[post.spel] = Math.max(rij.beste[post.spel], post.punten)
    rijen.set(sleutel, rij)
  }

  return [...rijen.values()].sort((a, b) => b.punten - a.punten || a.naam.localeCompare(b.naam))
}

export function datumTekst(datum?: string): string {
  if (!datum) return '—'
  const moment = new Date(datum)
  if (Number.isNaN(moment.getTime())) return '—'
  return moment.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })
}

export function useOverzicht() {
  const { posten } = useScorebord()

  const samenvattingen = computed(() => SPELLEN.map(({ id }) => vatSamen(posten.value, id)))
  const spelers = computed(() => perSpeler(posten.value))
  const recent = computed(() => posten.value.slice(0, 8))
  const totaalRondes = computed(() => posten.value.length)

  return { posten, samenvattingen, spelers, recent, totaalRondes }
}
