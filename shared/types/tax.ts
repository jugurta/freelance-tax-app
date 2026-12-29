import type { Regime } from '../schemas/simulation.schema'

export interface CalculationStep {
  code: string
  label: string
  amount: number
  formula: string
  rateApplied?: number
}

export interface OptimizationSuggestion {
  id: string
  label: string
  priority: 'high' | 'medium' | 'low'
  complexity: 'low' | 'medium' | 'high'
  estimatedSavings?: number
  message: string
}

export interface SimulationSummary {
  revenue: number
  expenses: number
  socialContributions: number
  corporateTax: number // IS
  incomeTax: number // IR
  dividendTaxes: number // Prélèvements sociaux / flat tax sur dividendes
  netDisposable: number // Reste à vivre net
  effectiveTaxRate: number // (Total prélèvements) / revenue
}

export interface SimulationResponse {
  rulesetVersion: string
  regime: Regime
  summary: SimulationSummary
  warnings: string[]
  breakdown: CalculationStep[]
  recommendations: OptimizationSuggestion[]
}

export interface CompareResponse {
  rulesetVersion: string
  results: Record<Regime, SimulationResponse>
}

export interface RulesetMetadataResponse {
  country: string
  fiscalYear: number
  version: string
  currency: string
  status: string
  disclaimer: string
}
