<script setup lang="ts">
import type { Regime } from '~~/shared/schemas/simulation.schema'
import type { SimulationResponse } from '~~/shared/types/tax'

const props = defineProps<{
  results: Record<Regime, SimulationResponse> | null
  pending: boolean
}>()

const regimeLabels: Record<Regime, string> = {
  micro_bnc: 'Micro-BNC',
  eurl_is: 'EURL à l’IS',
  sasu_is: 'SASU à l’IS',
  sasu_ir: 'SASU à l’IR',
}

const regimes: Regime[] = ['micro_bnc', 'eurl_is', 'sasu_is', 'sasu_ir']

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

const bestRegime = computed<Regime | null>(() => {
  if (!props.results) return null
  return regimes.reduce((best, current) =>
    props.results![current].summary.netDisposable > props.results![best].summary.netDisposable
      ? current
      : best,
  )
})
</script>

<template>
  <UCard data-testid="comparison-table">
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold">Comparatif multi-régimes</h2>
          <p class="text-xs text-muted">
            Même niveau de chiffre d’affaires, charges et foyer fiscal côte à côte.
          </p>
        </div>
        <UBadge v-if="bestRegime" color="primary" variant="subtle" size="sm">
          Meilleur net : {{ regimeLabels[bestRegime] }}
        </UBadge>
      </div>
    </template>

    <div v-if="pending && !results" class="space-y-3">
      <USkeleton v-for="idx in 6" :key="idx" class="h-8 w-full" />
    </div>

    <div v-else-if="results" class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-default text-left">
            <th class="py-3 pr-4 font-medium text-muted">Indicateur</th>
            <th
              v-for="regime in regimes"
              :key="regime"
              class="py-3 px-4 font-semibold text-right"
              :data-testid="`compare-col-${regime}`"
            >
              <span>{{ regimeLabels[regime] }}</span>
              <UBadge
                v-if="bestRegime === regime"
                color="primary"
                variant="soft"
                size="xs"
                class="ml-2"
              >
                Top
              </UBadge>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-default tabular-nums">
          <tr>
            <td class="py-3 pr-4 text-muted">Chiffre d’affaires HT</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right">
              {{ formatEur(results[r].summary.revenue) }}
            </td>
          </tr>
          <tr>
            <td class="py-3 pr-4 text-muted">Charges d’exploitation</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right">
              {{ formatEur(results[r].summary.expenses) }}
            </td>
          </tr>
          <tr>
            <td class="py-3 pr-4 text-muted">Cotisations sociales</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right">
              {{ formatEur(results[r].summary.socialContributions) }}
            </td>
          </tr>
          <tr>
            <td class="py-3 pr-4 text-muted">Impôt sur les sociétés (IS)</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right">
              {{ formatEur(results[r].summary.corporateTax) }}
            </td>
          </tr>
          <tr>
            <td class="py-3 pr-4 text-muted">Impôt sur le revenu (IR)</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right">
              {{ formatEur(results[r].summary.incomeTax) }}
            </td>
          </tr>
          <tr>
            <td class="py-3 pr-4 text-muted">Taxes sur dividendes (PFU / IR forfaitaire)</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right">
              {{ formatEur(results[r].summary.dividendTaxes) }}
            </td>
          </tr>
          <tr>
            <td class="py-3 pr-4 text-muted">Taux effectif global</td>
            <td v-for="r in regimes" :key="r" class="py-3 px-4 text-right font-medium">
              {{ formatPercent(results[r].summary.effectiveTaxRate) }}
            </td>
          </tr>
          <tr class="bg-elevated/50 font-semibold">
            <td class="py-3 pr-4">Reste à vivre net annuel</td>
            <td
              v-for="r in regimes"
              :key="r"
              class="py-3 px-4 text-right"
              :class="bestRegime === r ? 'text-primary' : ''"
            >
              {{ formatEur(results[r].summary.netDisposable) }}
            </td>
          </tr>
        </tbody>
      </table>

      <div class="mt-4 space-y-2">
        <template v-for="r in regimes" :key="`warn-${r}`">
          <UAlert
            v-for="(warning, idx) in results[r].warnings"
            :key="`${r}-${idx}`"
            color="warning"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            :title="regimeLabels[r]"
            :description="warning"
          />
        </template>
      </div>
    </div>
  </UCard>
</template>
