import Decimal from 'decimal.js'
import type { SimulationInput } from '../../../shared/schemas/simulation.schema'
import type { OptimizationRule, RuleOperator, TaxRuleset } from '../../../shared/types/rules'
import type { OptimizationSuggestion } from '../../../shared/types/tax'

export interface RuleEvaluationContext {
  'ir.marginalRate': number
  'context.regime': SimulationInput['regime']
  'input.revenue': number
  'input.expenses': number
  'input.taxShares': number
  [key: string]: number | string | boolean
}

function getRulesetPathValue(ruleset: TaxRuleset, path: string): number | null {
  const parts = path.split('.')
  let current: unknown = ruleset
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part]
    } else {
      return null
    }
  }
  return typeof current === 'number' ? current : null
}

function evaluateCondition(
  actual: number | string | boolean | undefined,
  operator: RuleOperator,
  expected: number | string | boolean,
): boolean {
  if (actual === undefined) {
    return false
  }
  switch (operator) {
    case '==':
      return actual === expected
    case '!=':
      return actual !== expected
    case '>=':
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected
    case '<=':
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected
    case '>':
      return typeof actual === 'number' && typeof expected === 'number' && actual > expected
    case '<':
      return typeof actual === 'number' && typeof expected === 'number' && actual < expected
    default:
      return false
  }
}

function matchesThresholdRatio(
  rule: OptimizationRule,
  context: RuleEvaluationContext,
  ruleset: TaxRuleset,
): boolean {
  if (!rule.thresholdRatio) {
    return true
  }
  const actual = context[rule.thresholdRatio.field]
  const limit = getRulesetPathValue(ruleset, rule.thresholdRatio.limitRef)
  if (typeof actual !== 'number' || limit === null) {
    return false
  }
  return new Decimal(actual).gte(new Decimal(limit).times(rule.thresholdRatio.ratio))
}

export function evaluateOptimizationRules(
  context: RuleEvaluationContext,
  ruleset: TaxRuleset,
): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = []

  for (const rule of ruleset.optimizationRules) {
    const conditionMet = evaluateCondition(
      context[rule.condition.field],
      rule.condition.operator,
      rule.condition.value,
    )
    if (conditionMet && matchesThresholdRatio(rule, context, ruleset)) {
      suggestions.push({
        id: rule.id,
        label: rule.label,
        priority: rule.priority,
        complexity: rule.complexity,
        message: rule.recommendation,
      })
    }
  }

  return suggestions
}
