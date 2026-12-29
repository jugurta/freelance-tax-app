import Decimal from 'decimal.js'
import type { SimulationInput } from '../../../shared/schemas/simulation.schema'
import type { TaxRuleset } from '../../../shared/types/rules'
import type { CalculationStep } from '../../../shared/types/tax'
import type { RegimeCalculationOutput } from './micro'
import { calculateCorporateTax, calculateIncomeTax } from './ir'

function roundCents(value: Decimal): number {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
}

export function calculateSasuIs(
  input: SimulationInput,
  ruleset: TaxRuleset,
): RegimeCalculationOutput {
  const revenue = new Decimal(input.revenue)
  const expenses = new Decimal(input.expenses)
  const otherIncome = new Decimal(input.otherHouseholdIncome)
  const spouseSalary = input.taxShares >= 2 ? new Decimal(input.spouseSalary) : new Decimal(0)
  const householdOtherIncome = otherIncome.plus(spouseSalary)
  const rules = ruleset.regimes.sasu_is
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
          code: 'SASU_ZERO',
          label: 'Chiffre d’affaires nul',
          amount: 0,
          formula: 'CA HT = 0 €',
        },
      ],
    }
  }

  const employerRate = new Decimal(rules.employerSocialRate)
  const employeeRate = new Decimal(rules.employeeSocialRate)
  const flatTaxRate = new Decimal(rules.dividendFlatTaxRate)

  const availableProfit = Decimal.max(new Decimal(0), revenue.minus(expenses))
  const remuneration = input.fullSalary
    ? availableProfit.div(new Decimal(1).plus(employerRate))
    : new Decimal(input.directorRemuneration)
  const employerSocial = remuneration.times(employerRate)
  const employeeSocial = remuneration.times(employeeRate)
  const socialContributions = employerSocial.plus(employeeSocial)
  const netSalaryBeforeIr = Decimal.max(new Decimal(0), remuneration.minus(employeeSocial))

  breakdown.push({
    code: 'SASU_REVENUE',
    label: 'Chiffre d’affaires HT',
    amount: roundCents(revenue),
    formula: 'Base de calcul SASU à l’IS',
  })

  if (remuneration.gt(0)) {
    breakdown.push({
      code: 'SASU_EMPLOYER_SOCIAL',
      label: 'Cotisations patronales (assimilé salarié)',
      amount: roundCents(employerSocial),
      formula: `${roundCents(remuneration)} € × ${employerRate.times(100).toDecimalPlaces(1).toNumber()} %`,
      rateApplied: employerRate.toNumber(),
    })
    breakdown.push({
      code: 'SASU_EMPLOYEE_SOCIAL',
      label: 'Cotisations salariales (assimilé salarié)',
      amount: roundCents(employeeSocial),
      formula: `${roundCents(remuneration)} € × ${employeeRate.times(100).toDecimalPlaces(1).toNumber()} %`,
      rateApplied: employeeRate.toNumber(),
    })
  }

  const profitBeforeIs = input.fullSalary
    ? new Decimal(0)
    : revenue.minus(expenses).minus(remuneration).minus(employerSocial)
  let corporateTax = new Decimal(0)
  let dividendTaxes = new Decimal(0)
  let netDividends = new Decimal(0)

  if (profitBeforeIs.lt(0)) {
    warnings.push(
      `Déficit d'exploitation détecté (${roundCents(profitBeforeIs)} €) : IS = 0 €, dividendes = 0 €. Ajustez les charges ou la rémunération.`,
    )
    breakdown.push({
      code: 'SASU_DEFICIT',
      label: 'Résultat avant IS (déficit)',
      amount: roundCents(profitBeforeIs),
      formula: `${roundCents(revenue)} € − ${roundCents(expenses)} € − ${roundCents(remuneration)} € − ${roundCents(employerSocial)} €`,
    })
  } else {
    breakdown.push({
      code: 'SASU_PROFIT_BEFORE_IS',
      label: 'Résultat fiscal avant IS',
      amount: roundCents(profitBeforeIs),
      formula: `${roundCents(revenue)} € − ${roundCents(expenses)} € − ${roundCents(remuneration)} € − ${roundCents(employerSocial)} €`,
    })

    const isResult = calculateCorporateTax(profitBeforeIs, ruleset)
    corporateTax = isResult.corporateTax
    breakdown.push(...isResult.steps)

    const profitAfterIs = profitBeforeIs.minus(corporateTax)
    if (input.distributeAllProfits && profitAfterIs.gt(0)) {
      const grossDividends = profitAfterIs
      dividendTaxes = grossDividends.times(flatTaxRate)
      netDividends = grossDividends.minus(dividendTaxes)

      breakdown.push({
        code: 'SASU_DIVIDENDS_GROSS',
        label: 'Dividendes bruts distribués',
        amount: roundCents(grossDividends),
        formula: `Résultat net après IS (${roundCents(profitAfterIs)} €)`,
      })
      breakdown.push({
        code: 'SASU_DIVIDENDS_PFU',
        label: 'Flat tax / PFU sur dividendes',
        amount: roundCents(dividendTaxes),
        formula: `${roundCents(grossDividends)} € × ${flatTaxRate.times(100).toDecimalPlaces(1).toNumber()} %`,
        rateApplied: flatTaxRate.toNumber(),
      })
    } else if (!input.distributeAllProfits && profitAfterIs.gt(0)) {
      breakdown.push({
        code: 'SASU_RETAINED',
        label: 'Résultat net conservé en société (réserves)',
        amount: roundCents(profitAfterIs),
        formula: `Résultat net après IS non distribué (${roundCents(profitAfterIs)} €)`,
      })
    }
  }

  if (spouseSalary.gt(0)) {
    breakdown.push({
      code: 'SASU_SPOUSE_SALARY',
      label: 'Salaire net imposable du conjoint',
      amount: roundCents(spouseSalary),
      formula: 'Inclus dans le revenu imposable du foyer (≥ 2 parts)',
    })
  }

  const irResult = calculateIncomeTax(
    netSalaryBeforeIr.plus(householdOtherIncome),
    input.taxShares,
    ruleset,
    'SASU_IR',
  )
  const incomeTax = irResult.incomeTax
  breakdown.push(...irResult.steps)

  const totalTaxes = socialContributions.plus(corporateTax).plus(incomeTax).plus(dividendTaxes)
  const netDisposable = netSalaryBeforeIr.minus(incomeTax).plus(netDividends)
  const effectiveTaxRate = totalTaxes.div(revenue)

  breakdown.push({
    code: 'SASU_NET',
    label: 'Reste à vivre net personnel',
    amount: roundCents(netDisposable),
    formula: `${roundCents(netSalaryBeforeIr)} € (salaire net) − ${roundCents(incomeTax)} € (IR) + ${roundCents(netDividends)} € (dividendes nets)`,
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
