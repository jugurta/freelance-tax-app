<script setup lang="ts">
import type { SimulationSummary } from '~~/shared/types/tax'

const props = defineProps<{
  summary: SimulationSummary | null
  pending: boolean
  rulesetVersion?: string
}>()

function formatEur(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatPercent(rate: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rate)
}

const totalTaxes = computed(() => {
  if (!props.summary) return 0
  return (
    props.summary.socialContributions +
    props.summary.corporateTax +
    props.summary.incomeTax +
    props.summary.dividendTaxes
  )
})
</script>

<template>
  <div class="space-y-4">
    <div v-if="pending && !summary" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <UCard v-for="idx in 4" :key="idx">
        <USkeleton class="h-4 w-24 mb-3" />
        <USkeleton class="h-8 w-32" />
      </UCard>
    </div>

    <div v-else-if="summary" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <UCard class="bg-primary/5 ring-1 ring-primary/30" data-testid="kpi-net-disposable">
          <p class="text-xs font-medium text-muted uppercase tracking-wide">Reste à vivre net</p>
          <p class="font-display text-3xl font-bold text-primary mt-1 tabular-nums">
            {{ formatEur(summary.netDisposable) }}
          </p>
          <p class="text-xs text-muted mt-1 tabular-nums">
            Soit {{ formatEur(summary.netDisposable / 12) }} / mois
          </p>
        </UCard>

        <UCard data-testid="kpi-social">
          <p class="text-xs font-medium text-muted uppercase tracking-wide">Cotisations sociales</p>
          <p class="font-display text-2xl font-semibold mt-1 tabular-nums">
            {{ formatEur(summary.socialContributions) }}
          </p>
          <p class="text-xs text-muted mt-1">URSSAF / TNS / Assimilé salarié</p>
        </UCard>

        <UCard data-testid="kpi-taxes">
          <p class="text-xs font-medium text-muted uppercase tracking-wide">
            Impôts (IS + IR + PFU)
          </p>
          <p class="font-display text-2xl font-semibold mt-1 tabular-nums">
            {{ formatEur(summary.corporateTax + summary.incomeTax + summary.dividendTaxes) }}
          </p>
          <p class="text-xs text-muted mt-1 tabular-nums">
            IS {{ formatEur(summary.corporateTax) }} · IR {{ formatEur(summary.incomeTax) }}
          </p>
        </UCard>

        <UCard data-testid="kpi-effective-rate">
          <p class="text-xs font-medium text-muted uppercase tracking-wide">Taux effectif global</p>
          <p class="font-display text-2xl font-semibold mt-1 tabular-nums">
            {{ formatPercent(summary.effectiveTaxRate) }}
          </p>
          <p class="text-xs text-muted mt-1 tabular-nums">
            Total prélevé : {{ formatEur(totalTaxes) }}
          </p>
        </UCard>
      </div>

      <div v-if="rulesetVersion" class="flex justify-end">
        <span class="text-xs text-muted tabular-nums">Barème appliqué : v{{ rulesetVersion }}</span>
      </div>
    </div>
  </div>
</template>
