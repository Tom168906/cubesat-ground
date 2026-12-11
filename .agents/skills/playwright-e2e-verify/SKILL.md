---
name: playwright-e2e-verify
description: >-
  Runbook for authoring, running, and troubleshooting Playwright end-to-end
  acceptance tests against the local http-server and ensuring parity with the
  GitHub Actions CI/CD workflow (.github/workflows/ci-cd.yml). Use when writing
  or debugging tests in tests/e2e/ or validating changes before pushing.
---

# Vérification Playwright E2E & Parité CI

Ce skill guide l'écriture, l'exécution et le débogage des tests d'acceptation Playwright configurés dans [`playwright.config.js`](../../../playwright.config.js) et exécutés en CI dans [`.github/workflows/ci-cd.yml`](../../../.github/workflows/ci-cd.yml).

## Configuration actuelle

- Répertoire de tests : `./tests/e2e`
- URL de base : `http://127.0.0.1:4173`
- Serveur web auto-géré par Playwright : `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`)
- Navigateur : Chromium headless (`timeout: 30_000`)

## Procédure de vérification

1. **Exécuter les tests E2E** :
   ```bash
   npm run test:e2e
   ```
   Pour cibler un fichier précis :
   ```bash
   npx playwright test tests/e2e/station.spec.js
   ```
2. **Diagnostic en cas d'échec** :
   - Si le binaire Chromium manque sur le poste local, installer uniquement le shell headless comme en CI :
     ```bash
     npx playwright install --with-deps --only-shell chromium
     ```
   - Inspecter les captures/traces ou le rapport généré dans `playwright-report/` si un sélecteur ou une assertion échoue.
   - Vérifier qu'un autre processus n'occupe pas le port `4173` avec une version obsolète de `src/` (en local `reuseExistingServer` est actif).
3. **Bonnes pratiques pour les tests d'acceptation ATDD** :
   - Préférer les assertions auto-retrying (`await expect(locator).toContainText(...)`, `toHaveCount(...)`, `toBeVisible()`) plutôt que des attentes fixes (`waitForTimeout`).
   - Ancrer les assertions sur ce que voit l'opérateur : `#pass-status`, `#feedback`, `#telemetry-rows`, rôles et intitulés visibles dans [`src/index.html`](../../../src/index.html).
   - Garder chaque test indépendant (chaque `page.goto("/")` repart avec un historique mémoire vide).
4. **Checklist avant `git push` vers `main`** :
   - Exécuter `npm test` (unitaires + E2E) et vérifier 0 échec et 0 test ignoré.
   - Vérifier que `src/` reste autonome sans étape de compilation pour le job `deploy-pages` (GitHub Pages publie directement le dossier `src/`).
