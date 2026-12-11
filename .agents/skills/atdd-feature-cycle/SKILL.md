---
name: atdd-feature-cycle
description: >-
  Guides end-to-end feature implementation and bug fixes in cubesat-ground-mvp
  using Acceptance Test-Driven Development (ATDD) with Playwright for outer-loop
  acceptance tests and Node.js native test runner for inner-loop unit tests.
  Use whenever adding a feature, changing UI behavior, or fixing a bug in ATDD.
---

# Cycle ATDD (Double Boucle) — Station Sol CubeSat

Ce skill décrit la procédure pas à pas pour implémenter une fonctionnalité ou corriger un défaut selon l'approche ATDD sur ce dépôt.

## Étapes

### 1. Spécifier les critères d'acceptation
- Définir le scénario opérateur en **Étant donné / Quand / Alors** (Given / When / Then).
- Identifier les entrées exactes (ex. trame `v1`/`v2`, élévation antenne) et les sorties observables dans l'interface (`#pass-status`, `#feedback`, `#telemetry-rows`).
- Vérifier si la logique impacte le domaine pur ([`src/telemetry.js`](../../../src/telemetry.js)) ou uniquement la couche DOM ([`src/app.js`](../../../src/app.js), [`src/index.html`](../../../src/index.html)).

### 2. Boucle externe — Écrire le test d'acceptation (Rouge)
- Ajouter un test dans [`tests/e2e/station.spec.js`](../../../tests/e2e/station.spec.js) (ou un nouveau fichier `tests/e2e/*.spec.js`) utilisant `@playwright/test`.
- Utiliser les sélecteurs stables existants (`#elevation-input`, `#pass-status`, `#telemetry-form`, `#telemetry-input`, `#feedback`, `#telemetry-rows`) ou des rôles ARIA accessibles (`getByRole`).
- Exécuter uniquement les tests E2E pour confirmer l'échec attendu :
  ```bash
  npm run test:e2e
  ```
- Vérifier que l'échec correspond bien au comportement manquant et non à une erreur de syntaxe ou de sélecteur.

### 3. Boucle interne — Cycle TDD unitaire (`node --test`)
- Si la demande touche au décodage, aux alertes ou aux calculs de passage, ajouter d'abord les cas unitaires dans [`tests/unit/telemetry.test.js`](../../../tests/unit/telemetry.test.js) avec `node:test` et `node:assert/strict`.
- Vérifier l'échec unitaire :
  ```bash
  npm run test:unit
  ```
- Implémenter le code minimal dans [`src/telemetry.js`](../../../src/telemetry.js) (en gardant le module purement fonctionnel et sans référence au DOM) jusqu'à ce que `npm run test:unit` passe.

### 4. Intégration UI (Vanilla JS / ES Modules)
- Mettre à jour [`src/index.html`](../../../src/index.html), [`src/styles.css`](../../../src/styles.css) et [`src/app.js`](../../../src/app.js) si le scénario requiert une évolution visuelle ou événementielle.
- Maintenir la compatibilité statique de `src/` (aucun outil de build, imports relatifs ES Modules `.js`).

### 5. Boucle externe — Validation (Vert) et Refactoring
- Lancer la suite complète :
  ```bash
  npm test
  ```
- Si tous les tests passent, nettoyer ou factoriser le code sans dupliquer la logique, puis relancer `npm test` pour confirmer qu'aucune régression n'a été introduite.
