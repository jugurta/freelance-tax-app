import { z } from 'zod'

export const RegimeSchema = z.enum(['micro_bnc', 'eurl_is', 'sasu_is', 'sasu_ir'])
export type Regime = z.infer<typeof RegimeSchema>

export const SimulationInputSchema = z.object({
  fiscalYear: z.number().int().min(2024).max(2030),
  regime: RegimeSchema,
  revenue: z.number().min(0), // CA HT annuel (€)
  expenses: z.number().min(0).default(0), // Charges d'exploitation (€)
  directorRemuneration: z.number().min(0).default(0),
  shareCapital: z.number().min(1).default(1000), // Utile pour le seuil dividendes EURL
  distributeAllProfits: z.boolean().default(true),
  fullSalary: z.boolean().default(false), // 100 % salaire (EURL IS / SASU IS)
  liberatoryTaxOption: z.boolean().default(false), // Micro uniquement
  taxShares: z.number().min(1).default(1), // Parts fiscales IR
  spouseSalary: z.number().min(0).default(0), // Salaire net imposable du conjoint (€ / an, si >= 2 parts)
  otherHouseholdIncome: z.number().min(0).default(0),
})

export type SimulationInput = z.infer<typeof SimulationInputSchema>

export const CompareInputSchema = SimulationInputSchema.omit({ regime: true }).extend({
  regime: RegimeSchema.optional(),
})

export type CompareInput = z.infer<typeof CompareInputSchema>
