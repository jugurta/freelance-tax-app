import { SimulationInputSchema } from '~~/shared/schemas/simulation.schema'
import { simulateTax } from '../../domain/tax-engine'
import { getRuleset } from '../../repositories/ruleset.repository'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = SimulationInputSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Paramètres de simulation invalides',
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

  return simulateTax(parsed.data, ruleset)
})
