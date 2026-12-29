import withNuxt from './.nuxt/eslint.config.mjs'
import prettier from 'eslint-config-prettier'

export default withNuxt(
  // 1. Politique globale : imposer l'écosystème officiel Nuxt
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'axios', message: 'Utiliser $fetch, useFetch ou useAsyncData natifs Nuxt.' },
            { name: 'ky', message: 'Utiliser $fetch, useFetch ou useAsyncData natifs Nuxt.' },
            { name: 'vuex', message: 'Utiliser @pinia/nuxt pour la gestion d’état.' },
            { name: 'lucide-vue-next', message: 'Utiliser @nuxt/icon.' },
            { name: 'primevue', message: 'Utiliser exclusivement les composants @nuxt/ui.' },
            { name: 'vuetify', message: 'Utiliser exclusivement les composants @nuxt/ui.' },
          ],
          patterns: [
            {
              group: ['@fontsource/*'],
              message: 'Utiliser @nuxt/fonts au lieu de paquets de polices manuels.',
            },
          ],
        },
      ],
    },
  },
  // 2. Frontière stricte : garder app/components/ 100% présentationnels
  {
    files: ['app/components/**/*.vue', 'app/components/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/server/**',
                '~~/server/**',
                '~/stores/**',
                '@/stores/**',
                '~/composables/useTaxSimulation*',
              ],
              message:
                'Les composants présentationnels ne doivent pas importer de code serveur, store ou composable API. Déplacer cette logique dans app/containers/.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        {
          name: '$fetch',
          message:
            'Ne pas appeler $fetch dans app/components/. Déléguer les appels API à app/containers/.',
        },
      ],
    },
  },
  prettier,
)
