<script setup lang="ts">
import type { Regime, SimulationInput } from '~~/shared/schemas/simulation.schema'

export interface PresetOption {
  key: string
  label: string
  description: string
}

const props = defineProps<{
  modelValue: SimulationInput
  presets: PresetOption[]
  showRegimeSelector?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: SimulationInput]
  'apply-preset': [key: string]
}>()

const regimeOptions: { label: string; value: Regime }[] = [
  { label: 'Micro-BNC', value: 'micro_bnc' },
  { label: 'EURL à l’IS', value: 'eurl_is' },
  { label: 'SASU à l’IS', value: 'sasu_is' },
  { label: 'SASU à l’IR', value: 'sasu_ir' },
]

function updateField<K extends keyof SimulationInput>(key: K, value: SimulationInput[K]) {
  const next: SimulationInput = {
    ...props.modelValue,
    [key]: value,
  }
  if (key === 'taxShares' && Number(value) < 2) {
    next.spouseSalary = 0
  }
  if (key === 'fullSalary' && value === true) {
    next.distributeAllProfits = false
  }
  emit('update:modelValue', next)
}

function updateNumberField(key: keyof SimulationInput, raw: string | number) {
  const num = Number(raw)
  if (!Number.isFinite(num)) return
  updateField(key, num as never)
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold">Paramètres de simulation</h2>
          <p class="text-xs text-muted">
            Saisissez vos hypothèses annuelles HT ou chargez un profil type.
          </p>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <UButton
            v-for="preset in presets"
            :key="preset.key"
            :label="preset.label"
            :title="preset.description"
            variant="outline"
            color="neutral"
            size="xs"
            @click="emit('apply-preset', preset.key)"
          />
        </div>
      </div>
    </template>

    <div class="space-y-5">
      <div v-if="showRegimeSelector !== false" class="space-y-1.5">
        <label class="text-sm font-medium block">Régime fiscal</label>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <UButton
            v-for="opt in regimeOptions"
            :key="opt.value"
            :label="opt.label"
            :data-testid="`regime-${opt.value}`"
            :variant="modelValue.regime === opt.value ? 'solid' : 'outline'"
            :color="modelValue.regime === opt.value ? 'primary' : 'neutral'"
            size="sm"
            block
            @click="updateField('regime', opt.value)"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="space-y-1.5">
          <label for="input-revenue" class="text-sm font-medium block">
            Chiffre d’affaires HT (€ / an)
          </label>
          <UInput
            id="input-revenue"
            data-testid="input-revenue"
            type="number"
            min="0"
            step="1000"
            class="w-full tabular-nums"
            :model-value="modelValue.revenue"
            @update:model-value="updateNumberField('revenue', $event)"
          />
        </div>

        <div class="space-y-1.5">
          <label for="input-expenses" class="text-sm font-medium block">
            Charges d’exploitation (€ / an)
          </label>
          <UInput
            id="input-expenses"
            data-testid="input-expenses"
            type="number"
            min="0"
            step="500"
            class="w-full tabular-nums"
            :model-value="modelValue.expenses"
            @update:model-value="updateNumberField('expenses', $event)"
          />
        </div>

        <div class="space-y-1.5">
          <label for="input-tax-shares" class="text-sm font-medium block">
            Parts fiscales (IR)
          </label>
          <UInput
            id="input-tax-shares"
            data-testid="input-tax-shares"
            type="number"
            min="1"
            step="0.5"
            class="w-full tabular-nums"
            :model-value="modelValue.taxShares"
            @update:model-value="updateNumberField('taxShares', $event)"
          />
        </div>

        <div v-if="modelValue.taxShares >= 2" class="space-y-1.5">
          <label for="input-spouse-salary" class="text-sm font-medium block">
            Salaire net imposable du conjoint (€ / an)
          </label>
          <UInput
            id="input-spouse-salary"
            data-testid="input-spouse-salary"
            type="number"
            min="0"
            step="1000"
            class="w-full tabular-nums"
            :model-value="modelValue.spouseSalary"
            @update:model-value="updateNumberField('spouseSalary', $event)"
          />
        </div>

        <div class="space-y-1.5">
          <label for="input-other-income" class="text-sm font-medium block">
            Autres revenus du foyer (€)
          </label>
          <UInput
            id="input-other-income"
            type="number"
            min="0"
            step="1000"
            class="w-full tabular-nums"
            :model-value="modelValue.otherHouseholdIncome"
            @update:model-value="updateNumberField('otherHouseholdIncome', $event)"
          />
        </div>

        <div v-if="modelValue.regime === 'eurl_is'" class="space-y-1.5">
          <label for="input-share-capital" class="text-sm font-medium block">
            Capital social EURL (€)
          </label>
          <UInput
            id="input-share-capital"
            type="number"
            min="1"
            step="500"
            class="w-full tabular-nums"
            :model-value="modelValue.shareCapital"
            @update:model-value="updateNumberField('shareCapital', $event)"
          />
        </div>
      </div>

      <div v-if="modelValue.regime === 'micro_bnc'" class="pt-1">
        <UCheckbox
          :model-value="modelValue.liberatoryTaxOption"
          label="Activer l’option versement libératoire de l’IR"
          @update:model-value="updateField('liberatoryTaxOption', Boolean($event))"
        />
      </div>

      <div
        v-if="
          showRegimeSelector === false ||
          modelValue.regime === 'eurl_is' ||
          modelValue.regime === 'sasu_is'
        "
        class="pt-1"
      >
        <UCheckbox
          data-testid="checkbox-full-salary"
          :model-value="modelValue.fullSalary"
          label="100 % salaire pour EURL à l’IS et SASU à l’IS"
          @update:model-value="updateField('fullSalary', Boolean($event))"
        />
      </div>
    </div>
  </UCard>
</template>
