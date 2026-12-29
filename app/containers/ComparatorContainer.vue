<script setup lang="ts">
import type { SimulationInput } from '~~/shared/schemas/simulation.schema'
import type { CompareResponse } from '~~/shared/types/tax'
import { SIMULATION_PRESETS, useSimulationStore, type PresetKey } from '~/stores/simulation.store'

const store = useSimulationStore()
const { runComparison } = useTaxSimulation()

const comparison = ref<CompareResponse | null>(null)
const pending = ref(false)
const errorMessage = ref<string | null>(null)

const presets = Object.entries(SIMULATION_PRESETS).map(([key, value]) => ({
  key,
  label: value.label,
  description: value.description,
}))

async function executeComparison() {
  pending.value = true
  errorMessage.value = null
  try {
    comparison.value = await runComparison(store.input)
  } catch (err: unknown) {
    const message =
      err && typeof err === 'object' && 'statusMessage' in err
        ? String((err as { statusMessage?: string }).statusMessage)
        : 'Impossible de lancer la comparaison.'
    errorMessage.value = message
  } finally {
    pending.value = false
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null
function scheduleComparison() {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    void executeComparison()
  }, 150)
}

function onInputUpdate(next: SimulationInput) {
  store.updateInput(next)
  scheduleComparison()
}

function onApplyPreset(key: string) {
  if (key in SIMULATION_PRESETS) {
    store.applyPreset(key as PresetKey)
    void executeComparison()
  }
}

onMounted(() => {
  void executeComparison()
})

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="font-display text-2xl sm:text-3xl font-bold tracking-tight">
        Comparateur multi-régimes
      </h1>
      <p class="text-sm text-muted mt-1">
        Comparez côte à côte Micro-BNC, EURL à l’IS, SASU à l’IS et SASU à l’IR à chiffre d’affaires
        et charges identiques.
      </p>
    </div>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Erreur de comparaison"
      :description="errorMessage"
    />

    <SimulatorInputsForm
      :model-value="store.input"
      :presets="presets"
      :show-regime-selector="false"
      :tjm="store.tjm"
      :worked-days="store.workedDays"
      @update:model-value="onInputUpdate"
      @update:tjm="store.setTjm"
      @update:worked-days="store.setWorkedDays"
      @apply-preset="onApplyPreset"
    />

    <SimulatorComparisonTable :results="comparison?.results ?? null" :pending="pending" />
  </div>
</template>
