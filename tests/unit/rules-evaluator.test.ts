import { describe, expect, it } from 'vitest'
import raw2026 from '../../server/config/tax-rules/2026.json'
import { TaxRulesetSchema } from '../../server/config/tax-rules/schema'
import { evaluateOptimizationRules } from '../../server/domain/optimizer/rules-evaluator'
import type { TaxRuleset } from '../../shared/types/rules'

const ruleset = TaxRulesetSchema.parse(raw2026) as TaxRuleset

describe('Optimization rules evaluator', () => {
  it('triggers PER recommendation when marginal rate >= 0.30', () => {
    const suggestions = evaluateOptimizationRules(
      {
        'ir.marginalRate': 0.3,
        'context.regime': 'sasu_is',
        'input.revenue': 90000,
        'input.expenses': 10000,
        'input.taxShares': 1,
      },
      ruleset,
    )
    expect(suggestions.some((s) => s.id === 'PER_DEDUCTION')).toBe(true)
    expect(suggestions.some((s) => s.id === 'MICRO_THRESHOLD_WARNING')).toBe(false)
  })

  it('triggers Micro threshold warning at >= 85% of revenue limit', () => {
    const suggestions = evaluateOptimizationRules(
      {
        'ir.marginalRate': 0.11,
        'context.regime': 'micro_bnc',
        'input.revenue': 70000,
        'input.expenses': 2000,
        'input.taxShares': 1,
      },
      ruleset,
    )
    expect(suggestions.some((s) => s.id === 'MICRO_THRESHOLD_WARNING')).toBe(true)
  })
})
