---
name: telemetry-protocol
description: >-
  Provides the specification and validation procedure for CubeSat 3U telemetry
  frame parsing (v1 and v2 formats), alert thresholds, and antenna pass-window
  evaluation in src/telemetry.js and tests/unit/telemetry.test.js. Use when
  modifying telemetry parsing rules, adding frame fields/versions, or fixing
  validation edge cases.
---

# Protocole de Télémétrie & Règles Domaine

Ce skill encadre toute évolution de [`src/telemetry.js`](../../../src/telemetry.js) et de ses tests unitaires dans [`tests/unit/telemetry.test.js`](../../../tests/unit/telemetry.test.js).

## Contrats existants à préserver

- **Formats supportés par `parseTelemetryFrame(rawLine)`** :
  - `v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL` (`solarActive: null`)
  - `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD` (`solarActive: fields.SOLAR === "1"`)
- **Structure de retour attendue** :
  - Succès : `{ valid: true, version, satId, battery, temp, solarActive, mode, alert, raw }`
  - Rejet : `{ valid: false, error: "<message en français>" }`
- **Règles d'alerte (`alert: true`)** :
  - `battery < 20` ou `temp > 45` (ou valeur numérique invalide si non rejetée en amont).
- **Fenêtre de passage `evaluatePassWindow(elevationDeg, minElevationDeg = 15)`** :
  - Lève `Error("Élévation invalide")` si `elevationDeg` n'est pas un nombre valide (`typeof !== "number"` ou `NaN`).
  - Retourne `{ visible: elevationDeg >= minElevationDeg, elevationDeg, minElevationDeg }`.

## Procédure de modification

1. **Tester d'abord (TDD/ATDD)** : ajouter les cas nominaux et les cas limites (trame vide, séparateurs manquants, champs requis absents comme `BAT` ou `TEMP`, valeurs non numériques, seuils exacts `BAT:20`, `TEMP:45`, élévation `15°`) dans [`tests/unit/telemetry.test.js`](../../../tests/unit/telemetry.test.js).
2. **Isoler le domaine** : garder `src/telemetry.js` strictement indépendant du DOM (`document`, `window`) et des API navigateur non disponibles sous Node.js `>=22`.
3. **Vérifier l'impact UI** : si un nouveau champ ou état est ajouté au résultat de `parseTelemetryFrame`, vérifier son affichage dans [`src/app.js`](../../../src/app.js) et [`src/index.html`](../../../src/index.html).
4. **Valider** :
   ```bash
   npm run test:unit
   npm test
   ```
