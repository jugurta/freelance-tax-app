<script setup lang="ts">
import type { Regime } from '~~/shared/schemas/simulation.schema'
import type { CompareResponse } from '~~/shared/types/tax'
import { useSimulationStore } from '~/stores/simulation.store'

const store = useSimulationStore()
const { runComparison } = useTaxSimulation()

const comparison = ref<CompareResponse | null>(null)
const pending = ref(false)
const errorMessage = ref<string | null>(null)
const selectedFilter = ref<'all' | Regime>('all')

const allRegimes: Regime[] = ['micro_bnc', 'eurl_is', 'sasu_is', 'sasu_ir']

const regimeLabels: Record<Regime, string> = {
  micro_bnc: 'Micro-BNC',
  eurl_is: 'EURL à l’IS',
  sasu_is: 'SASU à l’IS',
  sasu_ir: 'SASU à l’IR',
}

const filterOptions: Array<{ label: string; value: 'all' | Regime }> = [
  { label: 'Tous les régimes', value: 'all' },
  { label: 'Micro-BNC', value: 'micro_bnc' },
  { label: 'EURL à l’IS', value: 'eurl_is' },
  { label: 'SASU à l’IS', value: 'sasu_is' },
  { label: 'SASU à l’IR', value: 'sasu_ir' },
]

const visibleRegimes = computed<Regime[]>(() =>
  selectedFilter.value === 'all' ? allRegimes : [selectedFilter.value],
)

const regimeRulesSummary = [
  {
    regime: 'Micro-BNC',
    formula:
      'Cotisations sociales 24,6 % du CA HT. Abattement forfaitaire de 34 % puis barème progressif IR (ou option versement libératoire 2,2 %).',
  },
  {
    regime: 'EURL à l’IS',
    formula:
      'Cotisations TNS 45 % sur rémunération. IS à 15 % jusqu’à 42 500 € puis 25 %. Dividendes ≤ 10 % du capital au PFU (30 %), au-delà TNS (45 %) + IR forfaitaire (12,8 %).',
  },
  {
    regime: 'SASU à l’IS',
    formula:
      'Cotisations patronales 42 % et salariales 22 % sur rémunération brute. IS à 15 % puis 25 %. Dividendes distribués taxés au PFU de 30 %.',
  },
  {
    regime: 'SASU à l’IR',
    formula:
      'Bénéfice BNC intégral (CA HT − charges, sans abattement de 10 %), prélèvements sociaux 18,2 %, IR progressif, IS = 0 €.',
  },
]

const irBrackets2026 = [
  { range: '0 € à 11 497 €', rate: '0 %' },
  { range: '11 497 € à 29 315 €', rate: '11 %' },
  { range: '29 315 € à 83 823 €', rate: '30 %' },
  { range: '83 823 € à 180 294 €', rate: '41 %' },
  { range: 'Au-delà de 180 294 €', rate: '45 %' },
]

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

async function loadCalculations() {
  pending.value = true
  errorMessage.value = null
  try {
    comparison.value = await runComparison(store.input)
  } catch (err: unknown) {
    const message =
      err && typeof err === 'object' && 'statusMessage' in err
        ? String((err as { statusMessage?: string }).statusMessage)
        : 'Impossible de charger le détail des calculs.'
    errorMessage.value = message
  } finally {
    pending.value = false
  }
}

onMounted(() => {
  void loadCalculations()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Détail des calculs
        </h1>
        <p class="text-sm text-muted mt-1">
          Trace complète étape par étape pour tous les régimes et rappel des formules appliquées.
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

    <UCard>
      <template #header>
        <h2 class="text-base font-semibold">Paramètres actifs</h2>
      </template>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-sm tabular-nums">
        <div>
          <p class="text-xs text-muted">CA HT</p>
          <p class="font-semibold">{{ formatEur(store.input.revenue) }}</p>
        </div>
        <div>
          <p class="text-xs text-muted">Charges</p>
          <p class="font-semibold">{{ formatEur(store.input.expenses) }}</p>
        </div>
        <div>
          <p class="text-xs text-muted">Rémunération dirigeant</p>
          <p class="font-semibold">{{ formatEur(store.input.directorRemuneration) }}</p>
        </div>
        <div>
          <p class="text-xs text-muted">Parts fiscales (IR)</p>
          <p class="font-semibold">{{ store.input.taxShares }}</p>
        </div>
        <div v-if="store.input.taxShares >= 2">
          <p class="text-xs text-muted">Salaire conjoint</p>
          <p class="font-semibold">{{ formatEur(store.input.spouseSalary) }}</p>
        </div>
        <div>
          <p class="text-xs text-muted">Autres revenus</p>
          <p class="font-semibold">{{ formatEur(store.input.otherHouseholdIncome) }}</p>
        </div>
      </div>
    </UCard>

    <div class="flex flex-wrap gap-2">
      <UButton
        v-for="opt in filterOptions"
        :key="opt.value"
        :label="opt.label"
        :variant="selectedFilter === opt.value ? 'solid' : 'outline'"
        :color="selectedFilter === opt.value ? 'primary' : 'neutral'"
        size="sm"
        @click="selectedFilter = opt.value"
      />
    </div>

    <div v-if="pending && !comparison" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <USkeleton v-for="idx in 4" :key="idx" class="h-64 w-full" />
    </div>

    <div v-else-if="comparison" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div
        v-for="regime in visibleRegimes"
        :key="regime"
        class="space-y-3"
        :data-testid="`calc-section-${regime}`"
      >
        <UCard>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-semibold">{{ regimeLabels[regime] }}</h2>
            <div class="flex items-center gap-3 text-sm tabular-nums">
              <span class="text-muted">
                Net :
                <strong class="text-default">
                  {{ formatEur(comparison.results[regime].summary.netDisposable) }}
                </strong>
              </span>
              <UBadge color="neutral" variant="subtle" size="xs">
                Taux effectif :
                {{ formatPercent(comparison.results[regime].summary.effectiveTaxRate) }}
              </UBadge>
            </div>
          </div>
        </UCard>

        <SimulatorBreakdownAccordion
          :steps="comparison.results[regime].breakdown"
          :ruleset-version="comparison.rulesetVersion"
        />
      </div>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-base font-semibold">Règles &amp; formules appliquées (Barème 2026)</h2>
      </template>

      <div class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="item in regimeRulesSummary"
            :key="item.regime"
            class="rounded-md border border-default p-3 space-y-1"
          >
            <h3 class="text-sm font-semibold">{{ item.regime }}</h3>
            <p class="text-xs text-muted leading-relaxed">{{ item.formula }}</p>
          </div>
        </div>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold">Tranches du barème progressif IR 2026 (par part)</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-xs tabular-nums">
              <thead>
                <tr class="border-b border-default text-left text-muted">
                  <th class="py-2 pr-4 font-medium">Tranche de revenu net imposable</th>
                  <th class="py-2 font-medium text-right">Taux marginal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-default">
                <tr v-for="bracket in irBrackets2026" :key="bracket.range">
                  <td class="py-2 pr-4">{{ bracket.range }}</td>
                  <td class="py-2 text-right font-semibold">{{ bracket.rate }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="text-xs text-muted">
            Plafonnement du quotient familial : 1 791 € par demi-part supplémentaire au-delà de 1
            part.
          </p>
        </div>
      </div>
    </UCard>
  </div>
</template>
