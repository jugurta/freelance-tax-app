import { CompareInputSchema } from '~~/shared/schemas/simulation.schema'
import { compareRegimes } from '../../domain/tax-engine'
import { getRuleset } from '../../repositories/ruleset.repository'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = CompareInputSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Paramètres de comparaison invalides',
      data: parsed.error.flatten(),
    })
  }

  const ruleset = getRuleset(parsed.data.fiscalYear)
  if (!ruleset) {
    throw createError({
      statusCode: 404,
      statusMessage: `Barème fiscal introuvable pour l’année ${parsed.data.fiscalYear}`,
    })
  }

  return compareRegimes(parsed.data, ruleset)
})
