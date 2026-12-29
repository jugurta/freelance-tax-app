import type { CompareInput, SimulationInput } from '~~/shared/schemas/simulation.schema'
import type {
  CompareResponse,
  RulesetMetadataResponse,
  SimulationResponse,
} from '~~/shared/types/tax'

export function useTaxSimulation() {
  async function runSimulation(payload: SimulationInput): Promise<SimulationResponse> {
    return await $fetch<SimulationResponse>('/api/v1/simulations', {
      method: 'POST',
      body: payload,
    })
  }

  async function runComparison(payload: CompareInput): Promise<CompareResponse> {
    return await $fetch<CompareResponse>('/api/v1/compare', {
      method: 'POST',
      body: payload,
    })
  }

  async function fetchRulesetMetadata(year: number): Promise<RulesetMetadataResponse> {
    return await $fetch<RulesetMetadataResponse>(`/api/v1/rulesets/${year}`)
  }

  return {
    runSimulation,
    runComparison,
    fetchRulesetMetadata,
  }
}
