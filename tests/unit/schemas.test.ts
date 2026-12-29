import { describe, expect, it } from 'vitest'
import raw2026 from '../../server/config/tax-rules/2026.json'
import { TaxRulesetSchema } from '../../server/config/tax-rules/schema'
import { SimulationInputSchema } from '../../shared/schemas/simulation.schema'

describe('Zod schemas validation', () => {
  it('validates 2026.json ruleset successfully', () => {
    const parsed = TaxRulesetSchema.safeParse(raw2026)
    expect(parsed.success).toBe(true)
  })

  it('rejects taxShares < 1 in SimulationInputSchema', () => {
    const parsed = SimulationInputSchema.safeParse({
      fiscalYear: 2026,
      regime: 'micro_bnc',
      revenue: 50000,
      taxShares: 0.5,
    })
    expect(parsed.success).toBe(false)
  })

  it('accepts valid SimulationInput with defaults', () => {
    const parsed = SimulationInputSchema.safeParse({
      fiscalYear: 2026,
      regime: 'sasu_is',
      revenue: 100000,
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.expenses).toBe(0)
      expect(parsed.data.taxShares).toBe(1)
      expect(parsed.data.spouseSalary).toBe(0)
      expect(parsed.data.distributeAllProfits).toBe(true)
    }
  })

  it('rejects negative spouseSalary in SimulationInputSchema', () => {
    const parsed = SimulationInputSchema.safeParse({
      fiscalYear: 2026,
      regime: 'micro_bnc',
      revenue: 50000,
      taxShares: 2,
      spouseSalary: -1000,
    })
    expect(parsed.success).toBe(false)
  })
})
