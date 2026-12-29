<script setup lang="ts">
type ArbitrageMode = 'full_salary' | 'mix' | 'full_dividends'

const props = defineProps<{
  directorRemuneration: number
  distributeAllProfits: boolean
  fullSalary: boolean
  maxRemuneration: number
  regimeLabel: string
}>()

const emit = defineEmits<{
  'update:arbitrage': [
    patch: {
      fullSalary: boolean
      directorRemuneration: number
      distributeAllProfits: boolean
    },
  ]
}>()

const modeOptions: Array<{ label: string; value: ArbitrageMode; testId: string }> = [
  { label: '100 % salaire', value: 'full_salary', testId: 'mode-full-salary' },
  { label: 'Mix salaire / dividendes', value: 'mix', testId: 'mode-mix' },
  { label: '100 % dividendes', value: 'full_dividends', testId: 'mode-full-dividends' },
]

const activeMode = computed<ArbitrageMode>(() => {
  if (props.fullSalary) return 'full_salary'
  if (props.directorRemuneration === 0 && props.distributeAllProfits) return 'full_dividends'
  return 'mix'
})

const displayedRemuneration = computed(() => {
  if (activeMode.value === 'full_salary') return props.maxRemuneration
  if (activeMode.value === 'full_dividends') return 0
  return props.directorRemuneration
})

function formatEur(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value)
}

function selectMode(mode: ArbitrageMode) {
  if (mode === 'full_salary') {
    emit('update:arbitrage', {
      fullSalary: true,
      directorRemuneration: props.maxRemuneration,
      distributeAllProfits: false,
    })
  } else if (mode === 'full_dividends') {
    emit('update:arbitrage', {
      fullSalary: false,
      directorRemuneration: 0,
      distributeAllProfits: true,
    })
  } else {
    const defaultMixRemuneration =
      props.directorRemuneration > 0 && !props.fullSalary
        ? props.directorRemuneration
        : Math.round(props.maxRemuneration / 2 / 1000) * 1000
    emit('update:arbitrage', {
      fullSalary: false,
      directorRemuneration: defaultMixRemuneration,
      distributeAllProfits: props.distributeAllProfits,
    })
  }
}

function onRemunerationChange(raw: number | undefined) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    emit('update:arbitrage', {
      fullSalary: false,
      directorRemuneration: raw,
      distributeAllProfits: props.distributeAllProfits,
    })
  }
}

function onDistributeChange(value: boolean) {
  emit('update:arbitrage', {
    fullSalary: false,
    directorRemuneration: props.directorRemuneration,
    distributeAllProfits: value,
  })
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-semibold">Arbitrage rémunération / dividendes</h3>
          <p class="text-xs text-muted">{{ props.regimeLabel }} — ajustement temps réel</p>
        </div>
        <UBadge color="primary" variant="subtle" size="sm" class="tabular-nums">
          {{ formatEur(displayedRemuneration) }}
        </UBadge>
      </div>
    </template>

    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-2">
        <UButton
          v-for="opt in modeOptions"
          :key="opt.value"
          :label="opt.label"
          :data-testid="opt.testId"
          :variant="activeMode === opt.value ? 'solid' : 'outline'"
          :color="activeMode === opt.value ? 'primary' : 'neutral'"
          size="sm"
          block
          @click="selectMode(opt.value)"
        />
      </div>

      <p v-if="activeMode === 'full_salary'" class="text-xs text-muted">
        100 % du résultat disponible est versé en rémunération + cotisations sociales (IS = 0 €,
        dividendes = 0 €).
      </p>

      <p v-else-if="activeMode === 'full_dividends'" class="text-xs text-muted">
        Rémunération dirigeant = 0 €. 100 % du résultat net après IS est distribué en dividendes.
      </p>

      <template v-else>
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs text-muted">
            <span>Rémunération annuelle dirigeant</span>
            <span class="tabular-nums font-medium text-default">
              {{ formatEur(props.directorRemuneration) }} / {{ formatEur(props.maxRemuneration) }}
            </span>
          </div>
          <USlider
            :model-value="props.directorRemuneration"
            :min="0"
            :max="Math.max(props.maxRemuneration, 1000)"
            :step="1000"
            @update:model-value="onRemunerationChange"
          />
        </div>

        <USwitch
          :model-value="props.distributeAllProfits"
          label="Distribuer 100 % du résultat net après IS en dividendes"
          @update:model-value="onDistributeChange(Boolean($event))"
        />
      </template>
    </div>
  </UCard>
</template>
