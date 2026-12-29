import Decimal from 'decimal.js'
import type { CompareInput, Regime, SimulationInput } from '../../shared/schemas/simulation.schema'
import type { TaxRuleset } from '../../shared/types/rules'
import type { CompareResponse, SimulationResponse } from '../../shared/types/tax'
import { calculateEurlIs } from './calculators/eurl'
import { calculateMicroBnc, type RegimeCalculationOutput } from './calculators/micro'
import { calculateSasuIr } from './calculators/sasu-ir'
import { calculateSasuIs } from './calculators/sasu'
import { evaluateOptimizationRules } from './optimizer/rules-evaluator'

function roundDisplay(value: Decimal): number {
  return value.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber()
}

function roundRate(value: Decimal): number {
  return value.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toNumber()
}

function runCalculator(input: SimulationInput, ruleset: TaxRuleset): RegimeCalculationOutput {
  switch (input.regime) {
    case 'micro_bnc':
      return calculateMicroBnc(input, ruleset)
    case 'sasu_is':
      return calculateSasuIs(input, ruleset)
    case 'sasu_ir':
      return calculateSasuIr(input, ruleset)
    case 'eurl_is':
      return calculateEurlIs(input, ruleset)
  }
}

export function simulateTax(input: SimulationInput, ruleset: TaxRuleset): SimulationResponse {
  const calc = runCalculator(input, ruleset)
  const recommendations = evaluateOptimizationRules(
    {
      'ir.marginalRate': calc.marginalRate.toNumber(),
      'context.regime': input.regime,
      'input.revenue': input.revenue,
      'input.expenses': input.expenses,
      'input.taxShares': input.taxShares,
    },
    ruleset,
  )

  return {
    rulesetVersion: ruleset.metadata.version,
    regime: input.regime,
    summary: {
      revenue: roundDisplay(new Decimal(input.revenue)),
      expenses: roundDisplay(new Decimal(input.expenses)),
      socialContributions: roundDisplay(calc.socialContributions),
      corporateTax: roundDisplay(calc.corporateTax),
      incomeTax: roundDisplay(calc.incomeTax),
      dividendTaxes: roundDisplay(calc.dividendTaxes),
      netDisposable: roundDisplay(calc.netDisposable),
      effectiveTaxRate: roundRate(calc.effectiveTaxRate),
    },
    warnings: calc.warnings,
    breakdown: calc.breakdown,
    recommendations,
  }
}

export function compareRegimes(input: CompareInput, ruleset: TaxRuleset): CompareResponse {
  const regimes: Regime[] = ['micro_bnc', 'eurl_is', 'sasu_is', 'sasu_ir']
  const results = {} as Record<Regime, SimulationResponse>

  for (const regime of regimes) {
    results[regime] = simulateTax({ ...input, regime }, ruleset)
  }

  return {
    rulesetVersion: ruleset.metadata.version,
    results,
  }
}
