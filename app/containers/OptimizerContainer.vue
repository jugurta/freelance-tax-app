<script setup lang="ts">
import type { SimulationResponse } from '~~/shared/types/tax'
import { useSimulationStore } from '~/stores/simulation.store'

const store = useSimulationStore()
const { runSimulation } = useTaxSimulation()

const result = ref<SimulationResponse | null>(null)
const pending = ref(false)
const errorMessage = ref<string | null>(null)

async function loadRecommendations() {
  pending.value = true
  errorMessage.value = null
  try {
    result.value = await runSimulation(store.input)
  } catch (err: unknown) {
    const message =
      err && typeof err === 'object' && 'statusMessage' in err
        ? String((err as { statusMessage?: string }).statusMessage)
        : 'Impossible de charger les recommandations.'
    errorMessage.value = message
  } finally {
    pending.value = false
  }
}

onMounted(() => {
  void loadRecommendations()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Optimisation & défiscalisation
        </h1>
        <p class="text-sm text-muted mt-1">
          Leviers détectés automatiquement à partir des règles métier JSON pour votre simulation en
          cours.
        </p>
      </div>
      <UButton
        to="/"
        variant="soft"
        color="primary"
        icon="i-lucide-calculator"
        label="Modifier ma simulation"
        size="sm"
      />
    </div>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Erreur"
      :description="errorMessage"
    />

    <OptimizerRecommendationsList
      :recommendations="result?.recommendations ?? []"
      :pending="pending"
    />

    <UCard v-if="result">
      <p class="text-xs text-muted">
        Simulation analysée : régime <strong>{{ result.regime }}</strong> · CA HT
        <strong class="tabular-nums">{{ result.summary.revenue }} €</strong> · Barème
        <strong class="tabular-nums">v{{ result.rulesetVersion }}</strong
        >.
      </p>
    </UCard>
  </div>
</template>
