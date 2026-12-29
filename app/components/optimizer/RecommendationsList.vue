<script setup lang="ts">
import type { OptimizationSuggestion } from '~~/shared/types/tax'

defineProps<{
  recommendations: OptimizationSuggestion[]
  pending?: boolean
}>()

const priorityColor = {
  high: 'error',
  medium: 'warning',
  low: 'neutral',
} as const

const priorityLabel = {
  high: 'Priorité haute',
  medium: 'Priorité moyenne',
  low: 'Priorité faible',
} as const

const complexityLabel = {
  low: 'Simple',
  medium: 'Modéré',
  high: 'Complexe',
} as const
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold">Recommandations d’optimisation</h3>
          <p class="text-xs text-muted">
            Suggestions déterministes à titre indicatif selon votre situation simulée.
          </p>
        </div>
        <UBadge color="neutral" variant="subtle" size="xs">
          {{ recommendations.length }} piste(s)
        </UBadge>
      </div>
    </template>

    <div v-if="pending" class="space-y-3">
      <USkeleton v-for="idx in 2" :key="idx" class="h-16 w-full" />
    </div>

    <div v-else-if="recommendations.length > 0" class="space-y-3">
      <div
        v-for="item in recommendations"
        :key="item.id"
        class="rounded-lg border border-default p-4 space-y-2"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="font-medium text-sm">{{ item.label }}</h4>
          <div class="flex items-center gap-1.5">
            <UBadge :color="priorityColor[item.priority]" variant="subtle" size="xs">
              {{ priorityLabel[item.priority] }}
            </UBadge>
            <UBadge color="neutral" variant="outline" size="xs">
              {{ complexityLabel[item.complexity] }}
            </UBadge>
          </div>
        </div>
        <p class="text-sm text-muted">{{ item.message }}</p>
      </div>
    </div>

    <UAlert
      v-else
      color="primary"
      variant="subtle"
      icon="i-lucide-check-circle"
      title="Aucune alerte détectée"
      description="Votre simulation ne déclenche aucune règle de défiscalisation ou d’alerte de seuil sur le barème actuel."
    />
  </UCard>
</template>
