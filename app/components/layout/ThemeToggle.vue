<script setup lang="ts">
const colorMode = useColorMode()

const modes = [
  { value: 'light', label: 'Clair', icon: 'i-lucide-sun' },
  { value: 'dark', label: 'Sombre', icon: 'i-lucide-moon' },
  { value: 'system', label: 'Système', icon: 'i-lucide-monitor' },
] as const

const currentIcon = computed(() => {
  if (colorMode.preference === 'dark') return 'i-lucide-moon'
  if (colorMode.preference === 'light') return 'i-lucide-sun'
  return 'i-lucide-monitor'
})

function setMode(mode: 'light' | 'dark' | 'system') {
  colorMode.preference = mode
}
</script>

<template>
  <div
    class="inline-flex items-center gap-0.5 rounded-lg border border-default p-0.5"
    role="group"
    aria-label="Thème"
  >
    <UButton
      v-for="mode in modes"
      :key="mode.value"
      :icon="mode.icon"
      :aria-label="`Mode ${mode.label}`"
      :title="`Mode ${mode.label}`"
      :data-testid="`theme-btn-${mode.value}`"
      :variant="colorMode.preference === mode.value ? 'soft' : 'ghost'"
      :color="colorMode.preference === mode.value ? 'primary' : 'neutral'"
      size="xs"
      @click="setMode(mode.value)"
    />
    <span class="sr-only">
      <UIcon :name="currentIcon" />
    </span>
  </div>
</template>
