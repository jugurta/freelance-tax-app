import { defineStore } from 'pinia'
import type { Regime, SimulationInput } from '~~/shared/schemas/simulation.schema'

export type PresetKey = 'micro_starter' | 'eurl_consultant' | 'sasu_tech' | 'sasu_ir_freelance'

export const SIMULATION_PRESETS: Record<
  PresetKey,
  { label: string; description: string; input: Partial<SimulationInput> }
> = {
  micro_starter: {
    label: 'Micro-BNC',
    description: '60 000 € CA, démarrage léger',
    input: {
      regime: 'micro_bnc',
      revenue: 60000,
      expenses: 3000,
      directorRemuneration: 0,
      shareCapital: 1000,
      distributeAllProfits: true,
      fullSalary: false,
      liberatoryTaxOption: false,
      taxShares: 1,
      spouseSalary: 0,
      otherHouseholdIncome: 0,
    },
  },
  eurl_consultant: {
    label: 'EURL IS',
    description: '100 000 € CA, TNS équilibré',
    input: {
      regime: 'eurl_is',
      revenue: 100000,
      expenses: 12000,
      directorRemuneration: 45000,
      shareCapital: 5000,
      distributeAllProfits: true,
      fullSalary: false,
      liberatoryTaxOption: false,
      taxShares: 1,
      spouseSalary: 0,
      otherHouseholdIncome: 0,
    },
  },
  sasu_tech: {
    label: 'SASU IS',
    description: '120 000 € CA, mix salaire / dividendes',
    input: {
      regime: 'sasu_is',
      revenue: 120000,
      expenses: 15000,
      directorRemuneration: 36000,
      shareCapital: 1000,
      distributeAllProfits: true,
      fullSalary: false,
      liberatoryTaxOption: false,
      taxShares: 1,
      spouseSalary: 0,
      otherHouseholdIncome: 0,
    },
  },
  sasu_ir_freelance: {
    label: 'SASU IR',
    description: '100 000 € CA, BNC intégral + 18,2 % PS',
    input: {
      regime: 'sasu_ir',
      revenue: 100000,
      expenses: 10000,
      directorRemuneration: 0,
      shareCapital: 1000,
      distributeAllProfits: true,
      fullSalary: false,
      liberatoryTaxOption: false,
      taxShares: 1,
      spouseSalary: 0,
      otherHouseholdIncome: 0,
    },
  },
}

export const useSimulationStore = defineStore('simulation', () => {
  const input = ref<SimulationInput>({
    fiscalYear: 2026,
    regime: 'micro_bnc',
    revenue: 60000,
    expenses: 3000,
    directorRemuneration: 36000,
    shareCapital: 1000,
    distributeAllProfits: true,
    fullSalary: false,
    liberatoryTaxOption: false,
    taxShares: 1,
    spouseSalary: 0,
    otherHouseholdIncome: 0,
  })

  const tjm = ref<number | null>(null)
  const workedDays = ref<number | null>(null)
  const hasInitialized = ref(false)

  function setTjm(value: number | null) {
    tjm.value = value
  }

  function setWorkedDays(value: number | null) {
    workedDays.value = value
  }

  function clearTjmDays() {
    tjm.value = null
    workedDays.value = null
  }

  function updateInput(patch: Partial<SimulationInput>) {
    input.value = { ...input.value, ...patch }
    hasInitialized.value = true
  }

  function setRegime(regime: Regime) {
    input.value = { ...input.value, regime }
    hasInitialized.value = true
  }

  function applyPreset(presetKey: PresetKey) {
    const preset = SIMULATION_PRESETS[presetKey]
    if (preset.input.regime) {
      input.value = { ...input.value, regime: preset.input.regime }
    }
    hasInitialized.value = true
  }

  function reset() {
    input.value = { ...input.value, ...SIMULATION_PRESETS.micro_starter.input }
    tjm.value = null
    workedDays.value = null
    hasInitialized.value = true
  }

  return {
    input,
    tjm,
    workedDays,
    hasInitialized,
    updateInput,
    setRegime,
    setTjm,
    setWorkedDays,
    clearTjmDays,
    applyPreset,
    reset,
  }
})
