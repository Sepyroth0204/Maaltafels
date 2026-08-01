import { beforeEach, describe, it, expect } from 'vitest'

import { PINCODE, useBeheer } from '../useBeheer'

const { ontgrendeld, ontgrendel, vergrendel } = useBeheer()

describe('useBeheer', () => {
  beforeEach(vergrendel)

  it('begint op slot', () => {
    expect(ontgrendeld.value).toBe(false)
  })

  it('opent met de juiste pincode', () => {
    expect(ontgrendel(PINCODE)).toBe(true)
    expect(ontgrendeld.value).toBe(true)
  })

  it('negeert spaties rond de code', () => {
    expect(ontgrendel(` ${PINCODE} `)).toBe(true)
    expect(ontgrendeld.value).toBe(true)
  })

  it('blijft dicht bij een verkeerde code', () => {
    for (const poging of ['', '1234', '135', '13570', 'abcd']) {
      expect(ontgrendel(poging)).toBe(false)
      expect(ontgrendeld.value).toBe(false)
    }
  })

  it('gaat weer op slot', () => {
    ontgrendel(PINCODE)
    vergrendel()

    expect(ontgrendeld.value).toBe(false)
  })

  it('deelt de stand tussen schermen', () => {
    const tweede = useBeheer()
    ontgrendel(PINCODE)

    expect(tweede.ontgrendeld.value).toBe(true)
  })
})
