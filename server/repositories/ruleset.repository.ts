import type { TaxRuleset } from '~~/shared/types/rules'
import raw2026 from '../config/tax-rules/2026.json'
import { TaxRulesetSchema } from '../config/tax-rules/schema'

const rawRulesets: Record<number, unknown> = {
  2026: raw2026,
}

const cache = new Map<number, TaxRuleset>()

function loadAndValidate(year: number): TaxRuleset | null {
  const raw = rawRulesets[year]
  if (!raw) {
    return null
  }
  const parsed = TaxRulesetSchema.parse(raw) as TaxRuleset
  cache.set(year, parsed)
  return parsed
}

export function getRuleset(year: number): TaxRuleset | null {
  const cached = cache.get(year)
  if (cached) {
    return cached
  }
  return loadAndValidate(year)
}

export function getAvailableYears(): number[] {
  return Object.keys(rawRulesets)
    .map((year) => Number(year))
    .sort((a, b) => a - b)
}
