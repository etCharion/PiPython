import { describe, expect, it } from 'vitest'
import { physical, example, analyze } from './model'
import { componentPinLabel, ledIntensity, pinTooltip, wireEndpoint } from './wiring'

describe('pinout zapojení', () => {
  it('popisuje všech 40 vývodů a funkce analogového GPIO podle RP2040', () => {
    for (const [i, name] of physical.entries()) {
      expect(pinTooltip('P' + (i + 1))).toContain(`P${i + 1} · ${name} · `)
    }
    expect(pinTooltip('P31')).toMatch(/GP26.+ADC0.+PWM5 A.+I²C1 SDA.+SPI1 SCK.+UART1 CTS/)
    expect(pinTooltip('P34')).toMatch(/GP28.+ADC2.+PWM6 A.+I²C0 SDA.+SPI1 RX.+UART0 TX/)
    expect(pinTooltip('P40')).toContain('5 V')
    expect(pinTooltip('P35')).toContain('referenční napětí')
    expect(wireEndpoint('P31')).toBe('GP26 (P31)')
    expect(wireEndpoint('A1')).toBe('A1')
  })

  it('označuje polaritu, analogový vstup i vodiče sběrnice', () => {
    expect([0, 1].map(i => componentPinLabel('led', i))).toEqual(['+', '−'])
    expect([0, 1, 2].map(i => componentPinLabel('pot', i))).toEqual(['+', 'ADC', '−'])
    expect(componentPinLabel('ldr', 1, 'GP27')).toBe('ADC')
    expect([0, 1, 2, 3].map(i => componentPinLabel('sht31', i))).toEqual(['VCC', 'GND', 'SDA', 'SCL'])
  })
})

describe('jas LED', () => {
  it('rozlišuje vypnuté, mezilehlé a plně rozsvícené PWM v obou polaritách', () => {
    for (const activeLow of [false, true]) {
      expect(ledIntensity({ duty: 0 }, activeLow)).toBe(activeLow ? 1 : 0)
      expect(ledIntensity({ duty: 16384 }, activeLow)).toBeCloseTo(activeLow ? 0.75 : 0.25, 4)
      expect(ledIntensity({ duty: 65535 }, activeLow)).toBe(activeLow ? 0 : 1)
    }
  })

  it('zachovává digitální řízení v obou polaritách', () => {
    expect(ledIntensity({ led: 0 }, false)).toBe(0)
    expect(ledIntensity({ led: 1 }, false)).toBe(1)
    expect(ledIntensity({ led: 0 }, true)).toBe(1)
    expect(ledIntensity({ led: 1 }, true)).toBe(0)
    expect(ledIntensity(undefined, true)).toBe(0)
  })
})

it('RGB LED potřebuje rezistor u každé barvy', () => {
  const {circuit,code} = example(16)
  expect(analyze(circuit,code).errors).toEqual([])
  circuit.parts.pop()
  expect(analyze(circuit,code).errors.join()).toContain('B potřebuje')
})
