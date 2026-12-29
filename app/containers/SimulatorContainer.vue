<script setup lang="ts">
import type { SimulationInput } from '~~/shared/schemas/simulation.schema'
import type { SimulationResponse } from '~~/shared/types/tax'
import { SIMULATION_PRESETS, useSimulationStore, type PresetKey } from '~/stores/simulation.store'

const store = useSimulationStore()
const { runSimulation } = useTaxSimulation()

const result = ref<SimulationResponse | null>(null)
const pending = ref(false)
const errorMessage = ref<string | null>(null)

const presets = Object.entries(SIMULATION_PRESETS).map(([key, value]) => ({
  key,
  label: value.label,
  description: value.description,
}))

const isCompanyRegime = computed(
  () => store.input.regime === 'eurl_is' || store.input.regime === 'sasu_is',
)

const regimeLabel = computed(() =>
  store.input.regime === 'eurl_is' ? 'EURL à l’IS' : 'SASU à l’IS',
)

const maxRemuneration = computed(() => {
  const available = Math.max(0, store.input.revenue - store.input.expenses)
  if (store.input.regime === 'sasu_is') {
    return Math.floor(available / 1.42)
  }
  if (store.input.regime === 'eurl_is') {
    return Math.floor(available / 1.45)
  }
  return Math.round(available)
})

async function executeSimulation() {
  pending.value = true
  errorMessage.value = null
  try {
    result.value = await runSimulation(store.input)
  } catch (err: unknown) {
    const message =
      err && typeof err === 'object' && 'statusMessage' in err
        ? String((err as { statusMessage?: string }).statusMessage)
        : 'Impossible de calculer la simulation.'
    errorMessage.value = message
  } finally {
    pending.value = false
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null
function scheduleSimulation() {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    void executeSimulation()
  }, 150)
}

function onInputUpdate(next: SimulationInput) {
  store.updateInput(next)
  scheduleSimulation()
}

function onApplyPreset(key: string) {
  if (key in SIMULATION_PRESETS) {
    store.applyPreset(key as PresetKey)
    void executeSimulation()
  }
}

function onArbitrageUpdate(patch: {
  fullSalary: boolean
  directorRemuneration: number
  distributeAllProfits: boolean
}) {
  store.updateInput(patch)
  scheduleSimulation()
}

onMounted(() => {
  void executeSimulation()
})

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Simulateur fiscal freelance
        </h1>
        <p class="text-sm text-muted mt-1">
          Estimez votre reste à vivre net en Micro-BNC, EURL à l’IS, SASU à l’IS ou SASU à l’IR avec
          trace de calcul complète.
        </p>
      </div>
      <UButton
        to="/comparateur"
        variant="soft"
        color="primary"
        icon="i-lucide-scale"
        label="Comparer les 4 régimes"
        size="sm"
      />
    </div>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Erreur de simulation"
      :description="errorMessage"
    />

    <div v-if="result?.warnings.length" class="space-y-2" data-testid="simulation-warnings">
      <UAlert
        v-for="(warning, idx) in result.warnings"
        :key="idx"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Point de vigilance"
        :description="warning"
      />
    </div>

    <SimulatorInputsForm
      :model-value="store.input"
      :presets="presets"
      :tjm="store.tjm"
      :worked-days="store.workedDays"
      @update:model-value="onInputUpdate"
      @update:tjm="store.setTjm"
      @update:worked-days="store.setWorkedDays"
      @apply-preset="onApplyPreset"
    />

    <SimulatorWhatIfSliders
      v-if="isCompanyRegime"
      :director-remuneration="store.input.directorRemuneration"
      :distribute-all-profits="store.input.distributeAllProfits"
      :full-salary="store.input.fullSalary"
      :max-remuneration="maxRemuneration"
      :regime-label="regimeLabel"
      @update:arbitrage="onArbitrageUpdate"
    />

    <SimulatorKpiSummaryGrid
      :summary="result?.summary ?? null"
      :pending="pending"
      :ruleset-version="result?.rulesetVersion"
    />

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <SimulatorBreakdownAccordion
        :steps="result?.breakdown ?? []"
        :ruleset-version="result?.rulesetVersion"
      />
      <OptimizerRecommendationsList
        :recommendations="result?.recommendations ?? []"
        :pending="pending && !result"
      />
    </div>
  </div>
</template>
