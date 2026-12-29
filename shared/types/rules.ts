export interface TaxBracket {
  min: number
  max: number | null
  rate: number
}

export type RuleOperator = '>=' | '<=' | '>' | '<' | '==' | '!='

export interface OptimizationCondition {
  field: string
  operator: RuleOperator
  value: number | string | boolean
}

export interface ThresholdRatioConfig {
  field: string
  limitRef: string
  ratio: number
}

export interface OptimizationRule {
  id: string
  label: string
  priority: 'high' | 'medium' | 'low'
  condition: OptimizationCondition
  thresholdRatio?: ThresholdRatioConfig
  recommendation: string
  complexity: 'low' | 'medium' | 'high'
}

export interface TaxRuleset {
  metadata: {
    country: string
    fiscalYear: number
    version: string
    currency: string
    status: string
  }
  ir: {
    brackets: TaxBracket[]
    quotientFamilialCapPerHalfShare: number
  }
  is: {
    reducedRate: number
    reducedThreshold: number
    standardRate: number
  }
  regimes: {
    micro_bnc: {
      revenueLimit: number
      standardAllowanceRate: number
      socialContributionRate: number
      liberatoryTaxRate: number
    }
    sasu_is: {
      employeeSocialRate: number
      employerSocialRate: number
      dividendFlatTaxRate: number
    }
    eurl_is: {
      tnsSocialRate: number
      dividendSocialThresholdShareCapitalRate: number
    }
    sasu_ir: {
      socialLeviesRate: number
    }
  }
  optimizationRules: OptimizationRule[]
}
