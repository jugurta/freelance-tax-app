import Decimal from 'decimal.js'
import type { CalculationStep } from '../../../shared/types/tax'
import type { TaxBracket, TaxRuleset } from '../../../shared/types/rules'

export interface IrResult {
  incomeTax: Decimal
  marginalRate: Decimal
  taxableIncome: Decimal
  steps: CalculationStep[]
}

function roundCents(value: Decimal): number {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
}

function computeBareScaleTax(
  quotientIncome: Decimal,
  brackets: TaxBracket[],
): { taxPerPart: Decimal; marginalRate: Decimal } {
  let taxPerPart = new Decimal(0)
  let marginalRate = new Decimal(0)

  if (quotientIncome.lte(0)) {
    return { taxPerPart, marginalRate }
  }

  for (const bracket of brackets) {
    const min = new Decimal(bracket.min)
    const max = bracket.max === null ? null : new Decimal(bracket.max)
    const rate = new Decimal(bracket.rate)

    if (quotientIncome.lte(min)) {
      break
    }

    const upper = max === null ? quotientIncome : Decimal.min(quotientIncome, max)
    const taxableInBracket = upper.minus(min)

    if (taxableInBracket.gt(0)) {
      taxPerPart = taxPerPart.plus(taxableInBracket.times(rate))
      marginalRate = rate
    }
  }

  return { taxPerPart, marginalRate }
}

export function calculateIncomeTax(
  taxableIncomeRaw: Decimal.Value,
  taxSharesRaw: number,
  ruleset: TaxRuleset,
  codePrefix = 'IR',
): IrResult {
  const taxableIncome = Decimal.max(new Decimal(0), new Decimal(taxableIncomeRaw))
  const taxShares = Decimal.max(new Decimal(1), new Decimal(taxSharesRaw))
  const { brackets, quotientFamilialCapPerHalfShare } = ruleset.ir

  if (taxableIncome.lte(0)) {
    return {
      incomeTax: new Decimal(0),
      marginalRate: new Decimal(0),
      taxableIncome,
      steps: [
        {
          code: `${codePrefix}_TOTAL`,
          label: 'Impôt sur le revenu (IR)',
          amount: 0,
          formula: 'Revenu imposable nul',
          rateApplied: 0,
        },
      ],
    }
  }

  const quotientIncome = taxableIncome.div(taxShares)
  const { taxPerPart, marginalRate } = computeBareScaleTax(quotientIncome, brackets)
  let incomeTax = taxPerPart.times(taxShares)

  const steps: CalculationStep[] = [
    {
      code: `${codePrefix}_BASE`,
      label: 'Revenu net imposable à l’IR',
      amount: roundCents(taxableIncome),
      formula: `${roundCents(taxableIncome)} € / ${taxShares.toNumber()} part(s) = ${roundCents(quotientIncome)} € par part`,
    },
  ]

  // Plafonnement du quotient familial au-delà de 1 part
  if (taxShares.gt(1)) {
    const baseReference = computeBareScaleTax(taxableIncome, brackets).taxPerPart
    const extraHalfShares = taxShares.minus(1).times(2)
    const maxAdvantage = extraHalfShares.times(quotientFamilialCapPerHalfShare)
    const actualAdvantage = baseReference.minus(incomeTax)

    if (actualAdvantage.gt(maxAdvantage)) {
      incomeTax = Decimal.max(new Decimal(0), baseReference.minus(maxAdvantage))
      steps.push({
        code: `${codePrefix}_QF_CAP`,
        label: 'Plafonnement du quotient familial',
        amount: roundCents(actualAdvantage.minus(maxAdvantage)),
        formula: `Avantage plafonné à ${roundCents(maxAdvantage)} € (${extraHalfShares.toNumber()} demi-part(s) × ${quotientFamilialCapPerHalfShare} €)`,
      })
    }
  }

  steps.push({
    code: `${codePrefix}_TOTAL`,
    label: 'Impôt sur le revenu (barème progressif)',
    amount: roundCents(incomeTax),
    formula: `TMI ${marginalRate.times(100).toDecimalPlaces(1).toNumber()} % sur ${roundCents(quotientIncome)} € / part`,
    rateApplied: marginalRate.toNumber(),
  })

  return {
    incomeTax,
    marginalRate,
    taxableIncome,
    steps,
  }
}

export function calculateCorporateTax(
  profitBeforeIsRaw: Decimal.Value,
  ruleset: TaxRuleset,
): { corporateTax: Decimal; steps: CalculationStep[] } {
  const profitBeforeIs = Decimal.max(new Decimal(0), new Decimal(profitBeforeIsRaw))
  const reducedRate = new Decimal(ruleset.is.reducedRate)
  const reducedThreshold = new Decimal(ruleset.is.reducedThreshold)
  const standardRate = new Decimal(ruleset.is.standardRate)

  if (profitBeforeIs.lte(0)) {
    return {
      corporateTax: new Decimal(0),
      steps: [
        {
          code: 'IS_TOTAL',
          label: 'Impôt sur les sociétés (IS)',
          amount: 0,
          formula: 'Résultat fiscal nul ou déficitaire',
          rateApplied: 0,
        },
      ],
    }
  }

  const reducedBase = Decimal.min(profitBeforeIs, reducedThreshold)
  const reducedTax = reducedBase.times(reducedRate)
  const standardBase = Decimal.max(new Decimal(0), profitBeforeIs.minus(reducedThreshold))
  const standardTax = standardBase.times(standardRate)
  const corporateTax = reducedTax.plus(standardTax)

  const steps: CalculationStep[] = [
    {
      code: 'IS_REDUCED',
      label: 'IS tranche réduite',
      amount: roundCents(reducedTax),
      formula: `${roundCents(reducedBase)} € × ${reducedRate.times(100).toNumber()} %`,
      rateApplied: reducedRate.toNumber(),
    },
  ]

  if (standardBase.gt(0)) {
    steps.push({
      code: 'IS_STANDARD',
      label: 'IS tranche normale',
      amount: roundCents(standardTax),
      formula: `${roundCents(standardBase)} € × ${standardRate.times(100).toNumber()} %`,
      rateApplied: standardRate.toNumber(),
    })
  }

  return { corporateTax, steps }
}
