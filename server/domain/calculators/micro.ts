import Decimal from 'decimal.js'
import type { SimulationInput } from '../../../shared/schemas/simulation.schema'
import type { TaxRuleset } from '../../../shared/types/rules'
import type { CalculationStep } from '../../../shared/types/tax'
import { calculateIncomeTax } from './ir'

export interface RegimeCalculationOutput {
  socialContributions: Decimal
  corporateTax: Decimal
  incomeTax: Decimal
  dividendTaxes: Decimal
  netDisposable: Decimal
  effectiveTaxRate: Decimal
  marginalRate: Decimal
  warnings: string[]
  breakdown: CalculationStep[]
}

function roundCents(value: Decimal): number {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
}

export function calculateMicroBnc(
  input: SimulationInput,
  ruleset: TaxRuleset,
): RegimeCalculationOutput {
  const revenue = new Decimal(input.revenue)
  const expenses = new Decimal(input.expenses)
  const otherIncome = new Decimal(input.otherHouseholdIncome)
  const spouseSalary = input.taxShares >= 2 ? new Decimal(input.spouseSalary) : new Decimal(0)
  const householdOtherIncome = otherIncome.plus(spouseSalary)
  const rules = ruleset.regimes.micro_bnc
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
          code: 'MICRO_ZERO',
          label: 'Chiffre d’affaires nul',
          amount: 0,
          formula: 'CA HT = 0 €',
        },
      ],
    }
  }

  if (revenue.gt(rules.revenueLimit)) {
    warnings.push(
      `Le CA HT (${roundCents(revenue)} €) dépasse le plafond Micro-BNC (${rules.revenueLimit} €). Envisagez une EURL ou une SASU.`,
    )
  }

  const socialRate = new Decimal(rules.socialContributionRate)
  const socialContributions = revenue.times(socialRate)

  breakdown.push({
    code: 'MICRO_REVENUE',
    label: 'Chiffre d’affaires HT encaissé',
    amount: roundCents(revenue),
    formula: 'Base de calcul Micro-BNC',
  })

  breakdown.push({
    code: 'MICRO_SOCIAL',
    label: 'Cotisations sociales URSSAF (BNC)',
    amount: roundCents(socialContributions),
    formula: `${roundCents(revenue)} € × ${socialRate.times(100).toDecimalPlaces(2).toNumber()} %`,
    rateApplied: socialRate.toNumber(),
  })

  let incomeTax: Decimal
  let marginalRate: Decimal

  if (input.liberatoryTaxOption) {
    const libRate = new Decimal(rules.liberatoryTaxRate)
    incomeTax = revenue.times(libRate)
    marginalRate = libRate

    breakdown.push({
      code: 'MICRO_LIBERATORY_IR',
      label: 'Versement libératoire de l’IR',
      amount: roundCents(incomeTax),
      formula: `${roundCents(revenue)} € × ${libRate.times(100).toDecimalPlaces(2).toNumber()} %`,
      rateApplied: libRate.toNumber(),
    })

    if (spouseSalary.gt(0)) {
      breakdown.push({
        code: 'MICRO_SPOUSE_SALARY',
        label: 'Salaire net imposable du conjoint',
        amount: roundCents(spouseSalary),
        formula: 'Inclus dans le revenu imposable du foyer (≥ 2 parts)',
      })
    }

    if (householdOtherIncome.gt(0)) {
      const otherIr = calculateIncomeTax(householdOtherIncome, input.taxShares, ruleset, 'IR_OTHER')
      incomeTax = incomeTax.plus(otherIr.incomeTax)
      marginalRate = Decimal.max(marginalRate, otherIr.marginalRate)
      breakdown.push(...otherIr.steps)
    }
  } else {
    const allowanceRate = new Decimal(rules.standardAllowanceRate)
    const allowanceAmount = revenue.times(allowanceRate)
    const microTaxable = revenue.minus(allowanceAmount)

    breakdown.push({
      code: 'MICRO_ALLOWANCE',
      label: 'Abattement forfaitaire BNC',
      amount: roundCents(allowanceAmount),
      formula: `${roundCents(revenue)} € × ${allowanceRate.times(100).toDecimalPlaces(1).toNumber()} %`,
      rateApplied: allowanceRate.toNumber(),
    })

    if (spouseSalary.gt(0)) {
      breakdown.push({
        code: 'MICRO_SPOUSE_SALARY',
        label: 'Salaire net imposable du conjoint',
        amount: roundCents(spouseSalary),
        formula: 'Inclus dans le revenu imposable du foyer (≥ 2 parts)',
      })
    }

    const irResult = calculateIncomeTax(
      microTaxable.plus(householdOtherIncome),
      input.taxShares,
      ruleset,
      'MICRO_IR',
    )
    incomeTax = irResult.incomeTax
    marginalRate = irResult.marginalRate
    breakdown.push(...irResult.steps)
  }

  const totalTaxes = socialContributions.plus(incomeTax)
  const netDisposable = revenue.minus(expenses).minus(totalTaxes)
  const effectiveTaxRate = totalTaxes.div(revenue)

  breakdown.push({
    code: 'MICRO_NET',
    label: 'Reste à vivre net estimé',
    amount: roundCents(netDisposable),
    formula: `${roundCents(revenue)} € − ${roundCents(expenses)} € (charges) − ${roundCents(socialContributions)} € (social) − ${roundCents(incomeTax)} € (IR)`,
  })

  return {
    socialContributions,
    corporateTax: new Decimal(0),
    incomeTax,
    dividendTaxes: new Decimal(0),
    netDisposable,
    effectiveTaxRate,
    marginalRate,
    warnings,
    breakdown,
  }
}
