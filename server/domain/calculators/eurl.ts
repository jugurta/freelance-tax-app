import Decimal from 'decimal.js'
import type { SimulationInput } from '../../../shared/schemas/simulation.schema'
import type { TaxRuleset } from '../../../shared/types/rules'
import type { CalculationStep } from '../../../shared/types/tax'
import type { RegimeCalculationOutput } from './micro'
import { calculateCorporateTax, calculateIncomeTax } from './ir'

function roundCents(value: Decimal): number {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
}

export function calculateEurlIs(
  input: SimulationInput,
  ruleset: TaxRuleset,
): RegimeCalculationOutput {
  const revenue = new Decimal(input.revenue)
  const expenses = new Decimal(input.expenses)
  const shareCapital = new Decimal(input.shareCapital)
  const otherIncome = new Decimal(input.otherHouseholdIncome)
  const spouseSalary = input.taxShares >= 2 ? new Decimal(input.spouseSalary) : new Decimal(0)
  const householdOtherIncome = otherIncome.plus(spouseSalary)
  const rules = ruleset.regimes.eurl_is
  const flatTaxRate = new Decimal(ruleset.regimes.sasu_is.dividendFlatTaxRate)
  const warnings: string[] = []
  const breakdown: CalculationStep[] = []

  if (revenue.lte(0)) {
    return {
      socialContributions: new Decimal(0),
      corporateTax: new Decimal(0),
      incomeTax: new Decimal(0),
      dividendTaxes: new Decimal(0),
      netDisposable: new Decimal(0),
      effectiveTaxRate: new Decimal(0),
      marginalRate: new Decimal(0),
      warnings,
      breakdown: [
        {
          code: 'EURL_ZERO',
          label: 'Chiffre d’affaires nul',
          amount: 0,
          formula: 'CA HT = 0 €',
        },
      ],
    }
  }

  const tnsRate = new Decimal(rules.tnsSocialRate)
  const availableProfit = Decimal.max(new Decimal(0), revenue.minus(expenses))
  const remuneration = input.fullSalary
    ? availableProfit.div(new Decimal(1).plus(tnsRate))
    : new Decimal(input.directorRemuneration)
  const tnsSocialOnRem = remuneration.times(tnsRate)
  let socialContributions = tnsSocialOnRem

  breakdown.push({
    code: 'EURL_REVENUE',
    label: 'Chiffre d’affaires HT',
    amount: roundCents(revenue),
    formula: 'Base de calcul EURL à l’IS',
  })

  if (remuneration.gt(0)) {
    breakdown.push({
      code: 'EURL_TNS_SOCIAL',
      label: 'Cotisations TNS sur rémunération',
      amount: roundCents(tnsSocialOnRem),
      formula: `${roundCents(remuneration)} € × ${tnsRate.times(100).toDecimalPlaces(1).toNumber()} %`,
      rateApplied: tnsRate.toNumber(),
    })
  }

  const profitBeforeIs = input.fullSalary
    ? new Decimal(0)
    : revenue.minus(expenses).minus(remuneration).minus(tnsSocialOnRem)
  let corporateTax = new Decimal(0)
  let dividendTaxes = new Decimal(0)
  let netDividends = new Decimal(0)

  if (profitBeforeIs.lt(0)) {
    warnings.push(
      `Déficit d'exploitation détecté (${roundCents(profitBeforeIs)} €) : IS = 0 €, dividendes = 0 €. Ajustez les charges ou la rémunération.`,
    )
    breakdown.push({
      code: 'EURL_DEFICIT',
      label: 'Résultat avant IS (déficit)',
      amount: roundCents(profitBeforeIs),
      formula: `${roundCents(revenue)} € − ${roundCents(expenses)} € − ${roundCents(remuneration)} € − ${roundCents(tnsSocialOnRem)} €`,
    })
  } else {
    breakdown.push({
      code: 'EURL_PROFIT_BEFORE_IS',
      label: 'Résultat fiscal avant IS',
      amount: roundCents(profitBeforeIs),
      formula: `${roundCents(revenue)} € − ${roundCents(expenses)} € − ${roundCents(remuneration)} € − ${roundCents(tnsSocialOnRem)} €`,
    })

    const isResult = calculateCorporateTax(profitBeforeIs, ruleset)
    corporateTax = isResult.corporateTax
    breakdown.push(...isResult.steps)

    const profitAfterIs = profitBeforeIs.minus(corporateTax)
    if (input.distributeAllProfits && profitAfterIs.gt(0)) {
      const dividendThreshold = shareCapital.times(rules.dividendSocialThresholdShareCapitalRate)
      const belowThreshold = Decimal.min(profitAfterIs, dividendThreshold)
      const aboveThreshold = Decimal.max(new Decimal(0), profitAfterIs.minus(dividendThreshold))

      const taxBelow = belowThreshold.times(flatTaxRate)
      const tnsOnDividends = aboveThreshold.times(tnsRate)
      const irFlatOnAbove = aboveThreshold.times(new Decimal(0.128))
      const taxAbove = tnsOnDividends.plus(irFlatOnAbove)

      socialContributions = socialContributions.plus(tnsOnDividends)
      dividendTaxes = taxBelow.plus(irFlatOnAbove)
      netDividends = profitAfterIs.minus(taxBelow).minus(taxAbove)

      breakdown.push({
        code: 'EURL_DIVIDENDS_BELOW',
        label: 'Dividendes ≤ 10 % du capital social (PFU)',
        amount: roundCents(taxBelow),
        formula: `${roundCents(belowThreshold)} € × ${flatTaxRate.times(100).toDecimalPlaces(1).toNumber()} % (seuil ${roundCents(dividendThreshold)} €)`,
        rateApplied: flatTaxRate.toNumber(),
      })

      if (aboveThreshold.gt(0)) {
        breakdown.push({
          code: 'EURL_DIVIDENDS_ABOVE_TNS',
          label: 'Cotisations TNS sur dividendes > 10 % capital',
          amount: roundCents(tnsOnDividends),
          formula: `${roundCents(aboveThreshold)} € × ${tnsRate.times(100).toDecimalPlaces(1).toNumber()} %`,
          rateApplied: tnsRate.toNumber(),
        })
        breakdown.push({
          code: 'EURL_DIVIDENDS_ABOVE_IR',
          label: 'Prélèvement IR forfaitaire sur dividendes > 10 %',
          amount: roundCents(irFlatOnAbove),
          formula: `${roundCents(aboveThreshold)} € × 12.8 %`,
          rateApplied: 0.128,
        })
      }
    } else if (!input.distributeAllProfits && profitAfterIs.gt(0)) {
      breakdown.push({
        code: 'EURL_RETAINED',
        label: 'Résultat net conservé en société (réserves)',
        amount: roundCents(profitAfterIs),
        formula: `Résultat net après IS non distribué (${roundCents(profitAfterIs)} €)`,
      })
    }
  }

  if (spouseSalary.gt(0)) {
    breakdown.push({
      code: 'EURL_SPOUSE_SALARY',
      label: 'Salaire net imposable du conjoint',
      amount: roundCents(spouseSalary),
      formula: 'Inclus dans le revenu imposable du foyer (≥ 2 parts)',
    })
  }

  const irResult = calculateIncomeTax(
    remuneration.plus(householdOtherIncome),
    input.taxShares,
    ruleset,
    'EURL_IR',
  )
  const incomeTax = irResult.incomeTax
  breakdown.push(...irResult.steps)

  const totalTaxes = socialContributions.plus(corporateTax).plus(incomeTax).plus(dividendTaxes)
  const netDisposable = remuneration.minus(incomeTax).plus(netDividends)
  const effectiveTaxRate = totalTaxes.div(revenue)

  breakdown.push({
    code: 'EURL_NET',
    label: 'Reste à vivre net personnel',
    amount: roundCents(netDisposable),
    formula: `${roundCents(remuneration)} € (rémunération) − ${roundCents(incomeTax)} € (IR) + ${roundCents(netDividends)} € (dividendes nets)`,
  })

  return {
    socialContributions,
    corporateTax,
    incomeTax,
    dividendTaxes,
    netDisposable,
    effectiveTaxRate,
    marginalRate: irResult.marginalRate,
    warnings,
    breakdown,
  }
}
