# AGENTS.md — Station Sol CubeSat 3U (MVP)

Ce fichier définit les règles permanentes pour tout agent travaillant sur `cubesat-ground-mvp`.

## Stack technique et architecture

- **Nature du projet** : application web statique sans étape de build (Vanilla JS, ES Modules `"type": "module"`, HTML5, CSS3), servie localement par `http-server` et déployée directement depuis `src/` sur GitHub Pages.
- **Runtime** : Node.js `>=22` (CI configurée sur Node `24`).
- **Structure** :
  - `src/index.html`, `src/styles.css` : interface opérateur en français.
  - `src/telemetry.js` : logique métier pure (`parseTelemetryFrame`, `evaluatePassWindow`). **Ne doit jamais dépendre du DOM** (`document`, `window`) afin de rester testable directement avec `node --test`.
  - `src/app.js` : branchement DOM (`initApp(doc = document)`), gestion du formulaire, de la fenêtre de passage et du journal de télémétrie.
  - `tests/unit/*.test.js` : tests unitaires natifs Node.js (`node:test` et `node:assert/strict`).
  - `tests/e2e/*.spec.js` : tests fonctionnels et d'acceptation de bout en bout avec Playwright (`@playwright/test`, Chromium headless, `baseURL: http://127.0.0.1:4173`).
  - `.github/workflows/ci-cd.yml` : pipeline CI/CD (`test-and-verify` puis `deploy-pages` sur `main`).

## Commandes de référence

- `npm start` : démarre le serveur local (`http-server src -p 4173 -c-1`) sur `http://127.0.0.1:4173`.
- `npm run test:unit` : exécute les tests unitaires (`node --test tests/unit/*.test.js`).
- `npm run test:coverage` : exécute les tests unitaires avec couverture LCOV et génère `coverage/report/badges/coverage.svg` + `coverage/report/index.html`.
- `npm run test:e2e` : exécute les tests Playwright (`playwright test`).
- `npm test` : enchaîne `npm run test:unit && npm run test:e2e`.

## Méthodologie ATDD obligatoire (Double boucle)

Tout ajout de fonctionnalité ou correction de bug suit le cycle **ATDD (Acceptance Test-Driven Development)** :

1. **Critères d'acceptation** : formuler le comportement attendu du point de vue opérateur (Given / When / Then, trames d'exemple, états UI).
2. **Boucle externe — Rouge (`tests/e2e/`)** : écrire ou compléter d'abord le test d'acceptation Playwright dans `tests/e2e/` et exécuter `npm run test:e2e` pour vérifier qu'il échoue pour la bonne raison (fonctionnalité absente ou comportement défectueux).
3. **Boucle interne — TDD (`tests/unit/` + `src/`)** :
   - Écrire le ou les tests unitaires dans `tests/unit/` pour la logique métier (`src/telemetry.js`), vérifier l'échec avec `npm run test:unit`.
   - Implémenter le code minimal pour faire passer les tests unitaires.
   - Brancher l'interface dans `src/app.js` / `src/index.html` / `src/styles.css`.
4. **Boucle externe — Vert & Refactoring** : exécuter `npm test` (`test:unit` + `test:e2e`) et vérifier que l'ensemble passe sans régression, puis refactoriser si nécessaire en relançant `npm test`.

## Contraintes et conventions

- **Zéro dépendance de build** : ne pas introduire de bundler ni de dépendances runtime dans `src/` ; le dossier `src/` doit rester directement déployable tel quel sur GitHub Pages.
- **Intégrité des tests** : ne jamais commenter, sauter (`test.skip`) ou affaiblir une assertion pour faire passer un test en échec.
- **Langue** : conserver le français pour l'interface utilisateur (`src/index.html`, messages de feedback dans `src/app.js` et erreurs de `src/telemetry.js`) ainsi que pour les descriptions de tests.
- **Qualité DOM & sécurité** : lors de l'affichage de valeurs issues d'une trame utilisateur dans le DOM, éviter toute injection HTML si de nouveaux champs texte libres sont rendus (privilégier `textContent` ou l'échappement).
- **Vérification avant fin de tâche** : toute modification de code ou de test doit se conclure par l'exécution complète de `npm test`.

## Skills du projet

Consulter et appliquer les skills dédiés dans `.agents/skills/` selon la tâche :
- `atdd-feature-cycle` : orchestration complète du cycle ATDD sur ce projet.
- `telemetry-protocol` : évolution du parseur de trames (`v1`/`v2`), seuils d'alerte et fenêtre de passage.
- `playwright-e2e-verify` : écriture, exécution et débogage des tests E2E Playwright et parité CI.
- `coverage-badge` : ajout réutilisable d'un badge de couverture SVG + rapport HTML sans service tiers (`gh-pages` + `?raw=true`).
