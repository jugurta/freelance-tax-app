<script setup lang="ts">
const route = useRoute()

const navItems = [
  { label: 'Simulateur', to: '/', icon: 'i-lucide-calculator' },
  { label: 'Comparateur', to: '/comparateur', icon: 'i-lucide-scale' },
  { label: 'Calculs', to: '/calculs', icon: 'i-lucide-file-spreadsheet' },
  { label: 'Optimisation', to: '/optimisation', icon: 'i-lucide-sparkles' },
]
</script>

<template>
  <UApp>
    <div class="min-h-screen flex flex-col bg-default text-default">
      <header
        class="border-t-2 border-primary border-b border-b-default sticky top-0 z-30 bg-default/90 backdrop-blur"
      >
        <div
          class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4"
        >
          <div class="flex items-center gap-6">
            <NuxtLink
              to="/"
              class="flex items-center gap-2 font-display font-bold tracking-tight text-lg"
            >
              <UIcon name="i-lucide-landmark" class="size-5 text-primary" />
              <span>Freelance<span class="text-primary">Tax</span></span>
            </NuxtLink>

            <nav class="hidden sm:flex items-center gap-1" aria-label="Navigation principale">
              <UButton
                v-for="item in navItems"
                :key="item.to"
                :to="item.to"
                :icon="item.icon"
                :label="item.label"
                :variant="route.path === item.to ? 'soft' : 'ghost'"
                :color="route.path === item.to ? 'primary' : 'neutral'"
                size="sm"
              />
            </nav>
          </div>

          <div class="flex items-center gap-3">
            <UBadge color="neutral" variant="subtle" size="sm" class="tabular-nums">
              Barème 2026
            </UBadge>
            <LayoutThemeToggle />
          </div>
        </div>

        <nav
          class="sm:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto"
          aria-label="Navigation mobile"
        >
          <UButton
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :icon="item.icon"
            :label="item.label"
            :variant="route.path === item.to ? 'soft' : 'ghost'"
            :color="route.path === item.to ? 'primary' : 'neutral'"
            size="xs"
          />
        </nav>
      </header>

      <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <slot />
      </main>

      <footer class="border-t border-default py-6 mt-12">
        <div
          class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted"
        >
          <p>
            Outil d’aide à la décision — ne se substitue pas à un cabinet d’expertise comptable.
          </p>
          <p>Taux et seuils indicatifs (Phase 1 · Barème JSON v2026.1.0).</p>
        </div>
      </footer>
    </div>
  </UApp>
</template>
