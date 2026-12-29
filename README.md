# FreelanceTax

Simulateur et comparateur fiscal pour freelances français (barème indicatif **2026**).

> **Avertissement :** Outil d’aide à la décision — les taux, seuils et calculs sont indicatifs et ne se substituent pas à un cabinet d’expertise comptable.

## Régimes pris en charge

- **Micro-BNC** : cotisations sociales (24,6 % du CA HT), abattement forfaitaire de 34 % puis IR progressif (ou option versement libératoire à 2,2 %).
- **EURL à l’IS** : cotisations TNS (45 %), IS (15 % jusqu’à 42 500 € puis 25 %), seuil de 10 % du capital social sur les dividendes.
- **SASU à l’IS** : cotisations patronales (42 %) et salariales (22 %), IS (15 % puis 25 %), PFU (30 %) sur dividendes distribués.
- **SASU à l’IR** : bénéfice BNC intégral (CA HT − charges, **sans abattement de 10 %**), prélèvements sociaux (18,2 %), IR progressif, IS = 0 €.

## Fonctionnalités

- **Revenus via TJM × jours travaillés** ou saisie directe du CA HT (la saisie du CA réinitialise TJM et jours).
- **Foyer fiscal** : gestion des parts fiscales (plafonnement du quotient familial) et champ **salaire net imposable du conjoint** affiché et pris en compte dès **2 parts ou plus**.
- **Arbitrage exclusif (EURL IS / SASU IS)** : choix mutuellement exclusif entre **100 % salaire**, **Mix salaire / dividendes** et **100 % dividendes**.
- **Pages dédiées** :
  - `/` — Simulateur interactif avec KPIs, alertes et trace de calcul.
  - `/comparateur` — Comparaison côte à côte des 4 régimes.
  - `/calculs` — Détail étape par étape de tous les régimes et rappel des formules / tranches IR 2026.
  - `/optimisation` — Recommandations générées à partir des règles métier JSON.
- **Conservation des valeurs** lors du changement de statut.
- **Thème clair / sombre**.

## Stack technique

- **Framework** : Nuxt 4, Vue 3, TypeScript
- **UI** : `@nuxt/ui` v4
- **State & Validation** : Pinia, Zod
- **Calculs financiers** : `decimal.js`
- **Tests & Qualité** : Vitest, Playwright, ESLint, Prettier

## Structure du projet

```text
app/
  components/   # Composants UI (simulateur, layout, optimisation)
  composables/  # Appels API de simulation et comparaison
  containers/   # Conteneurs par page
  layouts/      # Layout principal et navigation
  pages/        # Routes (/, /comparateur, /calculs, /optimisation)
  stores/       # Store Pinia de la simulation
server/
  api/v1/       # Endpoints REST (simulations, compare, rulesets)
  config/       # Barèmes JSON et schéma Zod (ex. 2026.json)
  domain/       # Moteur fiscal, calculateurs par régime, évaluateur de règles
  repositories/ # Accès aux règles fiscales
shared/
  schemas/      # Schémas Zod partagés client/serveur
  types/        # Types TypeScript partagés
tests/
  unit/         # Tests unitaires (Vitest)
  e2e/          # Tests end-to-end (Playwright)
```

## Démarrage rapide

```bash
npm install
npm run dev
```

L’application est accessible par défaut sur `http://localhost:3000`.

## Scripts disponibles

| Commande               | Description                            |
| ---------------------- | -------------------------------------- |
| `npm run dev`          | Lance le serveur de développement Nuxt |
| `npm run build`        | Compile l’application pour la prod     |
| `npm run preview`      | Prévisualise le build de production    |
| `npm run test:unit`    | Exécute les tests unitaires (Vitest)   |
| `npm run test:e2e`     | Exécute les tests E2E (Playwright)     |
| `npm run typecheck`    | Vérifie les types TypeScript           |
| `npm run lint`         | Vérifie le code avec ESLint            |
| `npm run lint:fix`     | Corrige automatiquement via ESLint     |
| `npm run format`       | Formate le projet avec Prettier        |
| `npm run format:check` | Vérifie le formatage Prettier          |
