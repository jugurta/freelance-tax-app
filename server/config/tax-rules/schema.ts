import { z } from 'zod'

export const TaxBracketSchema = z.object({
  min: z.number().min(0),
  max: z.number().nullable(),
  rate: z.number().min(0).max(1),
})

export const OptimizationConditionSchema = z.object({
  field: z.string().min(1),
  operator: z.enum(['>=', '<=', '>', '<', '==', '!=']),
  value: z.union([z.number(), z.string(), z.boolean()]),
})

export const ThresholdRatioSchema = z.object({
  field: z.string().min(1),
  limitRef: z.string().min(1),
  ratio: z.number().positive(),
})

export const OptimizationRuleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  priority: z.enum(['high', 'medium', 'low']),
  condition: OptimizationConditionSchema,
  thresholdRatio: ThresholdRatioSchema.optional(),
  recommendation: z.string().min(1),
  complexity: z.enum(['low', 'medium', 'high']),
})

export const TaxRulesetSchema = z.object({
  metadata: z.object({
    country: z.string().length(2),
    fiscalYear: z.number().int().min(2024).max(2030),
    version: z.string().min(1),
    currency: z.string().length(3),
    status: z.string().min(1),
  }),
  ir: z.object({
    brackets: z.array(TaxBracketSchema).min(1),
    quotientFamilialCapPerHalfShare: z.number().min(0),
  }),
  is: z.object({
    reducedRate: z.number().min(0).max(1),
    reducedThreshold: z.number().min(0),
    standardRate: z.number().min(0).max(1),
  }),
  regimes: z.object({
    micro_bnc: z.object({
      revenueLimit: z.number().positive(),
      standardAllowanceRate: z.number().min(0).max(1),
      socialContributionRate: z.number().min(0).max(1),
      liberatoryTaxRate: z.number().min(0).max(1),
    }),
    sasu_is: z.object({
      employeeSocialRate: z.number().min(0).max(1),
      employerSocialRate: z.number().min(0).max(1),
      dividendFlatTaxRate: z.number().min(0).max(1),
    }),
    eurl_is: z.object({
      tnsSocialRate: z.number().min(0).max(1),
      dividendSocialThresholdShareCapitalRate: z.number().min(0).max(1),
    }),
    sasu_ir: z.object({
      socialLeviesRate: z.number().min(0).max(1),
    }),
  }),
  optimizationRules: z.array(OptimizationRuleSchema),
})
