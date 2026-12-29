import { describe, expect, it } from 'vitest'
import raw2026 from '../../server/config/tax-rules/2026.json'
import { TaxRulesetSchema } from '../../server/config/tax-rules/schema'
import { calculateCorporateTax, calculateIncomeTax } from '../../server/domain/calculators/ir'
import type { TaxRuleset } from '../../shared/types/rules'

const ruleset = TaxRulesetSchema.parse(raw2026) as TaxRuleset

describe('IR & IS calculators', () => {
  it('returns 0 IR when taxable income is 0', () => {
    const res = calculateIncomeTax(0, 1, ruleset)
    expect(res.incomeTax.toNumber()).toBe(0)
    expect(res.marginalRate.toNumber()).toBe(0)
  })

  it('computes progressive IR across multiple brackets for 1 share', () => {
    const res = calculateIncomeTax(40000, 1, ruleset)
    // (29315 - 11497) * 0.11 + (40000 - 29315) * 0.30
    const expected = (29315 - 11497) * 0.11 + (40000 - 29315) * 0.3
    expect(res.incomeTax.toNumber()).toBeCloseTo(expected, 2)
    expect(res.marginalRate.toNumber()).toBe(0.3)
  })

  it('applies quotient familial cap on high income with extra half-share', () => {
    const single = calculateIncomeTax(120000, 1, ruleset)
    const withHalfShare = calculateIncomeTax(120000, 1.5, ruleset)
    const advantage = single.incomeTax.minus(withHalfShare.incomeTax).toNumber()
    expect(advantage).toBeCloseTo(ruleset.ir.quotientFamilialCapPerHalfShare, 2)
  })

  it('computes IS reduced and standard brackets accurately', () => {
    const reducedOnly = calculateCorporateTax(40000, ruleset)
    expect(reducedOnly.corporateTax.toNumber()).toBeCloseTo(6000, 2)

    const mixed = calculateCorporateTax(62500, ruleset)
    // 42500 * 0.15 + 20000 * 0.25 = 6375 + 5000 = 11375
    expect(mixed.corporateTax.toNumber()).toBeCloseTo(11375, 2)
  })
})
