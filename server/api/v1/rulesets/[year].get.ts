import type { RulesetMetadataResponse } from '~~/shared/types/tax'
import { getRuleset } from '../../../repositories/ruleset.repository'

export default defineEventHandler((event): RulesetMetadataResponse => {
  const yearParam = getRouterParam(event, 'year')
  const year = Number(yearParam)

  if (!Number.isInteger(year)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Année fiscale invalide',
    })
  }

  const ruleset = getRuleset(year)
  if (!ruleset) {
    throw createError({
      statusCode: 404,
      statusMessage: `Barème fiscal introuvable pour l’année ${year}`,
    })
  }

  return {
    ...ruleset.metadata,
    disclaimer:
      'Les taux, tranches et seuils fiscaux sont indicatifs et doivent être vérifiés selon la loi de finances et le PLFSS en vigueur.',
  }
})
