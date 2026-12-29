import Decimal from 'decimal.js'
import type { SimulationInput } from '../../../shared/schemas/simulation.schema'
import type { TaxRuleset } from '../../../shared/types/rules'
import type { CalculationStep } from '../../../shared/types/tax'
import type { RegimeCalculationOutput } from './micro'
import { calculateIncomeTax } from './ir'

function roundCents(value: Decimal): number {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
}

export function calculateSasuIr(
  input: SimulationInput,
  ruleset: TaxRuleset,
): RegimeCalculationOutput {
  const revenue = new Decimal(input.revenue)
  const expenses = new Decimal(input.expenses)
  const otherIncome = new Decimal(input.otherHouseholdIncome)
  const spouseSalary = input.taxShares >= 2 ? new Decimal(input.spouseSalary) : new Decimal(0)
  const householdOtherIncome = otherIncome.plus(spouseSalary)
  const rules = ruleset.regimes.sasu_ir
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
          code: 'SASU_IR_ZERO',
          label: 'Chiffre d’affaires nul',
          amount: 0,
          formula: 'CA HT = 0 €',
        },
      ],
    }
  }

  const bncProfit = revenue.minus(expenses)
  let taxableBnc: Decimal

  if (bncProfit.lt(0)) {
    warnings.push(
      `Déficit d'exploitation détecté (${roundCents(bncProfit)} €) : bénéfice BNC imposable = 0 €, prélèvements sociaux = 0 €. Ajustez les charges.`,
    )
    taxableBnc = new Decimal(0)
    breakdown.push({
      code: 'SASU_IR_DEFICIT',
      label: 'Résultat BNC (déficit)',
      amount: roundCents(bncProfit),
      formula: `${roundCents(revenue)} € − ${roundCents(expenses)} €`,
    })
  } else {
    taxableBnc = bncProfit
    breakdown.push({
      code: 'SASU_IR_BNC',
      label: 'Bénéfice BNC intégral',
      amount: roundCents(taxableBnc),
      formula: `${roundCents(revenue)} € − ${roundCents(expenses)} €`,
    })
  }

  const socialLeviesRate = new Decimal(rules.socialLeviesRate)
  const socialContributions = taxableBnc.times(socialLeviesRate)

  breakdown.push({
    code: 'SASU_IR_SOCIAL',
    label: 'Prélèvements sociaux (18,2 %)',
    amount: roundCents(socialContributions),
    formula: `${roundCents(taxableBnc)} € × ${socialLeviesRate.times(100).toDecimalPlaces(1).toNumber()} %`,
    rateApplied: socialLeviesRate.toNumber(),
  })

  if (spouseSalary.gt(0)) {
    breakdown.push({
      code: 'SASU_IR_SPOUSE_SALARY',
      label: 'Salaire net imposable du conjoint',
      amount: roundCents(spouseSalary),
      formula: 'Inclus dans le revenu imposable du foyer (≥ 2 parts)',
    })
  }

  const irResult = calculateIncomeTax(
    taxableBnc.plus(householdOtherIncome),
    input.taxShares,
    ruleset,
    'SASU_IR_TAX',
  )
  const incomeTax = irResult.incomeTax
  breakdown.push(...irResult.steps)

  const totalTaxes = socialContributions.plus(incomeTax)
  const netDisposable = bncProfit.minus(totalTaxes)
  const effectiveTaxRate = totalTaxes.div(revenue)

  breakdown.push({
    code: 'SASU_IR_NET',
    label: 'Reste à vivre net personnel',
    amount: roundCents(netDisposable),
    formula: `${roundCents(bncProfit)} € (BNC) − ${roundCents(socialContributions)} € (PS) − ${roundCents(incomeTax)} € (IR)`,
  })

  return {
    socialContributions,
    corporateTax: new Decimal(0),
    incomeTax,
    dividendTaxes: new Decimal(0),
    netDisposable,
    effectiveTaxRate,
    marginalRate: irResult.marginalRate,
    warnings,
    breakdown,
  }
}
