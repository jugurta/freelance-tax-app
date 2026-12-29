<script setup lang="ts">
import type { CalculationStep } from '~~/shared/types/tax'

const props = defineProps<{
  steps: CalculationStep[]
  rulesetVersion?: string
}>()

function formatEur(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

const accordionItems = computed(() =>
  props.steps.map((step) => ({
    label: `${step.label} — ${formatEur(step.amount)}`,
    value: step.code,
    content: step.formula,
    rateApplied: step.rateApplied,
  })),
)
</script>

<template>
  <UCard data-testid="breakdown-accordion">
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold">Trace de calcul détaillée</h3>
          <p class="text-xs text-muted">
            Cliquez sur une ligne pour vérifier la formule et le taux appliqués.
          </p>
        </div>
        <UBadge
          v-if="rulesetVersion"
          color="neutral"
          variant="outline"
          size="xs"
          class="tabular-nums"
        >
          v{{ rulesetVersion }}
        </UBadge>
      </div>
    </template>

    <UAccordion v-if="accordionItems.length > 0" :items="accordionItems" type="multiple">
      <template #content="{ item }">
        <div
          class="px-3 pb-3 text-xs text-muted flex flex-wrap items-center justify-between gap-2 tabular-nums"
        >
          <span>{{ item.content }}</span>
          <UBadge v-if="item.rateApplied !== undefined" color="neutral" variant="subtle" size="xs">
            Taux : {{ (item.rateApplied * 100).toFixed(2) }} %
          </UBadge>
        </div>
      </template>
    </UAccordion>

    <p v-else class="text-sm text-muted">Aucune étape de calcul disponible.</p>
  </UCard>
</template>
