import { describe, expect, it } from 'vitest'
import raw2026 from '../../server/config/tax-rules/2026.json'
import { TaxRulesetSchema } from '../../server/config/tax-rules/schema'
import { compareRegimes, simulateTax } from '../../server/domain/tax-engine'
import type { SimulationInput } from '../../shared/schemas/simulation.schema'
import type { TaxRuleset } from '../../shared/types/rules'

const ruleset = TaxRulesetSchema.parse(raw2026) as TaxRuleset

const baseInput: SimulationInput = {
  fiscalYear: 2026,
  regime: 'micro_bnc',
  revenue: 60000,
  expenses: 3000,
  directorRemuneration: 36000,
  shareCapital: 1000,
  distributeAllProfits: true,
  fullSalary: false,
  liberatoryTaxOption: false,
  taxShares: 1,
  spouseSalary: 0,
  otherHouseholdIncome: 0,
}

describe('Tax engine calculators', () => {
  it('handles revenue = 0 cleanly without division by zero', () => {
    const result = simulateTax({ ...baseInput, revenue: 0 }, ruleset)
    expect(result.summary.netDisposable).toBe(0)
    expect(result.summary.socialContributions).toBe(0)
    expect(result.summary.incomeTax).toBe(0)
    expect(result.summary.effectiveTaxRate).toBe(0)
  })

  it('calculates Micro-BNC social contributions and liberatory tax option', () => {
    const result = simulateTax(
      { ...baseInput, regime: 'micro_bnc', revenue: 50000, liberatoryTaxOption: true },
      ruleset,
    )
    expect(result.summary.socialContributions).toBe(Math.round(50000 * 0.246))
    expect(result.summary.incomeTax).toBe(Math.round(50000 * 0.022))
    expect(result.summary.corporateTax).toBe(0)
  })

  it('emits a warning when Micro-BNC exceeds revenue limit', () => {
    const result = simulateTax({ ...baseInput, regime: 'micro_bnc', revenue: 85000 }, ruleset)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.warnings[0]).toContain('plafond Micro-BNC')
  })

  it('detects operating deficit in SASU and sets IS and dividends to 0', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'sasu_is',
        revenue: 40000,
        expenses: 20000,
        directorRemuneration: 30000,
      },
      ruleset,
    )
    expect(result.summary.corporateTax).toBe(0)
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.warnings.some((w) => w.includes('Déficit'))).toBe(true)
  })

  it('applies EURL 10% share capital threshold on dividends', () => {
    const lowCapital = simulateTax(
      {
        ...baseInput,
        regime: 'eurl_is',
        revenue: 100000,
        expenses: 10000,
        directorRemuneration: 30000,
        shareCapital: 1000,
      },
      ruleset,
    )
    const highCapital = simulateTax(
      {
        ...baseInput,
        regime: 'eurl_is',
        revenue: 100000,
        expenses: 10000,
        directorRemuneration: 30000,
        shareCapital: 500000,
      },
      ruleset,
    )
    // Higher capital lowers TNS social contributions on dividends
    expect(highCapital.summary.socialContributions).toBeLessThan(
      lowCapital.summary.socialContributions,
    )
  })

  it('excludes retained profits from netDisposable in SASU when distributeAllProfits is false', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'sasu_is',
        revenue: 100000,
        expenses: 10000,
        directorRemuneration: 30000,
        distributeAllProfits: false,
      },
      ruleset,
    )
    const netSalaryBeforeIr = 30000 * (1 - 0.22)
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.summary.netDisposable).toBe(
      Math.round(netSalaryBeforeIr - result.summary.incomeTax),
    )
    expect(result.breakdown.some((step) => step.code === 'SASU_RETAINED')).toBe(true)
  })

  it('excludes retained profits from netDisposable in EURL when distributeAllProfits is false', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'eurl_is',
        revenue: 100000,
        expenses: 10000,
        directorRemuneration: 30000,
        distributeAllProfits: false,
      },
      ruleset,
    )
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.summary.netDisposable).toBe(Math.round(30000 - result.summary.incomeTax))
    expect(result.breakdown.some((step) => step.code === 'EURL_RETAINED')).toBe(true)
  })

  it('compares all four regimes side by side', () => {
    const comparison = compareRegimes(baseInput, ruleset)
    expect(comparison.rulesetVersion).toBe('2026.1.0')
    expect(comparison.results.micro_bnc.regime).toBe('micro_bnc')
    expect(comparison.results.eurl_is.regime).toBe('eurl_is')
    expect(comparison.results.sasu_is.regime).toBe('sasu_is')
    expect(comparison.results.sasu_ir.regime).toBe('sasu_ir')
  })

  it('calculates SASU IR with full BNC profit and 18.2% social levies', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'sasu_ir',
        revenue: 100000,
        expenses: 10000,
        taxShares: 1,
        spouseSalary: 0,
      },
      ruleset,
    )
    const bncProfit = 90000
    expect(result.summary.corporateTax).toBe(0)
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.summary.socialContributions).toBe(Math.round(bncProfit * 0.182))
    expect(result.summary.netDisposable).toBe(
      Math.round(bncProfit - result.summary.socialContributions - result.summary.incomeTax),
    )
    expect(result.breakdown.some((step) => step.code === 'SASU_IR_BNC')).toBe(true)
    expect(result.breakdown.some((step) => step.code === 'SASU_IR_SOCIAL')).toBe(true)
  })

  it('detects operating deficit in SASU IR and sets social levies to 0', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'sasu_ir',
        revenue: 30000,
        expenses: 45000,
      },
      ruleset,
    )
    expect(result.summary.socialContributions).toBe(0)
    expect(result.summary.corporateTax).toBe(0)
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.warnings.some((w) => w.includes('Déficit'))).toBe(true)
  })

  it('includes spouseSalary in IR and breakdown when taxShares >= 2', () => {
    const cases: Array<{ regime: SimulationInput['regime']; stepCode: string }> = [
      { regime: 'micro_bnc', stepCode: 'MICRO_SPOUSE_SALARY' },
      { regime: 'eurl_is', stepCode: 'EURL_SPOUSE_SALARY' },
      { regime: 'sasu_is', stepCode: 'SASU_SPOUSE_SALARY' },
      { regime: 'sasu_ir', stepCode: 'SASU_IR_SPOUSE_SALARY' },
    ]

    for (const { regime, stepCode } of cases) {
      const withoutSpouse = simulateTax(
        { ...baseInput, regime, taxShares: 2, spouseSalary: 0 },
        ruleset,
      )
      const withSpouse = simulateTax(
        { ...baseInput, regime, taxShares: 2, spouseSalary: 35000 },
        ruleset,
      )
      expect(withSpouse.summary.incomeTax).toBeGreaterThan(withoutSpouse.summary.incomeTax)
      expect(withSpouse.breakdown.some((step) => step.code === stepCode)).toBe(true)
    }
  })

  it('ignores spouseSalary when taxShares < 2', () => {
    const withoutSpouse = simulateTax(
      { ...baseInput, regime: 'micro_bnc', taxShares: 1.5, spouseSalary: 0 },
      ruleset,
    )
    const withSpouse = simulateTax(
      { ...baseInput, regime: 'micro_bnc', taxShares: 1.5, spouseSalary: 35000 },
      ruleset,
    )
    expect(withSpouse.summary.incomeTax).toBe(withoutSpouse.summary.incomeTax)
    expect(withSpouse.breakdown.some((step) => step.code === 'MICRO_SPOUSE_SALARY')).toBe(false)
  })

  it('allocates 100% of available profit to salary in EURL IS when fullSalary is true', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'eurl_is',
        revenue: 100000,
        expenses: 10000,
        directorRemuneration: 0,
        fullSalary: true,
      },
      ruleset,
    )
    expect(result.summary.corporateTax).toBe(0)
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.summary.socialContributions).toBe(Math.round((90000 / 1.45) * 0.45))
  })

  it('allocates 100% of available profit to salary in SASU IS when fullSalary is true', () => {
    const result = simulateTax(
      {
        ...baseInput,
        regime: 'sasu_is',
        revenue: 100000,
        expenses: 10000,
        directorRemuneration: 0,
        fullSalary: true,
      },
      ruleset,
    )
    expect(result.summary.corporateTax).toBe(0)
    expect(result.summary.dividendTaxes).toBe(0)
    expect(result.summary.socialContributions).toBe(Math.round((90000 / 1.42) * (0.42 + 0.22)))
  })
})
