---
name: coverage-badge
description: >-
  Configures automated test coverage measurement in GitHub Actions, generates a
  self-hosted SVG badge and HTML coverage report without third-party services,
  publishes them to the gh-pages branch (and optionally GitHub Pages), and
  embeds the badge in README.md using a raw=true link. Use whenever asked to add
  a self-hosted GitHub coverage badge or measure coverage in CI without
  Codecov, Coveralls, or Shields.io.
---

# Self-Hosted GitHub Coverage Badge

Implements a zero-third-party-service test coverage badge in GitHub Actions without polluting the `main` branch commit history.

## Principles

- **No third-party services**: Generate the SVG badge locally in CI instead of calling Codecov, Coveralls, or Shields.io.
- **No commits on `main`**: Publish generated artifacts (`badges/coverage.svg` and `index.html`) to a dedicated `gh-pages` branch.
- **Private-repo compatible `README.md` link**: Reference the SVG via GitHub's `?raw=true` URL on `gh-pages` so private repositories do not break when temporary raw tokens expire.
- **Preserve existing Pages apps**: If the workflow already deploys an app via `actions/deploy-pages`, merge the app at `/` and the coverage report under `/coverage/` instead of overwriting the site root.

## Procedure

### 1. Inspect the repository
- Identify `<OWNER>` and `<REPO>` from `git remote -v`.
- Inspect `.github/workflows/*.yml`, `package.json` (or language build config), and `.gitignore`.
- Check whether GitHub Pages is already deployed in CI (e.g., `actions/deploy-pages`).
- Ensure `coverage` (or the local output directory) is listed in `.gitignore`.

### 2. Enable coverage measurement
Prefer built-in runner capabilities so lockfiles (`package-lock.json`, etc.) stay valid if dependencies are not reinstalled:
- **Node.js `>=22` (`node --test`)**:
  ```bash
  mkdir -p coverage && node --test --experimental-test-coverage --test-coverage-include="src/**/*.js" --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/unit/*.test.js
  ```
- **Other stacks**: Configure the test runner to emit an `lcov.info` report (e.g., Jest `--coverage --coverageReporters=lcov`, Vitest `lcov`, Pytest `--cov-report=lcov`, Go `go test -coverprofile` converted or parsed) or use the stack's native badge generator (such as `jacoco-badge-generator` for JaCoCo).

### 3. Generate the SVG badge and HTML report locally
For any stack emitting `lcov.info`, copy or invoke [generate-coverage-badge.mjs](./scripts/generate-coverage-badge.mjs):

```bash
node scripts/generate-coverage-badge.mjs \
  --lcov coverage/lcov.info \
  --out coverage/report \
  --label coverage \
  --title "Coverage Report"
```

Outputs:
- `coverage/report/badges/coverage.svg`
- `coverage/report/index.html`

### 4. Update the GitHub Actions workflow
1. In the test/verify job:
   - Run the coverage command instead of (or in addition to) plain unit tests so failing tests block badge publication.
   - Upload `coverage/report/` as a workflow artifact (`actions/upload-artifact@v7`, e.g. `name: coverage-report`).
2. In the publish/deploy job (`needs: <test-job>`):
   - Grant `permissions: contents: write` (alongside `pages: write` and `id-token: write` if deploying Pages).
   - Download `coverage-report` via `actions/download-artifact@v8`.
   - Push `coverage-report` to the `gh-pages` branch (skipping PRs so forks do not fail):
     ```yaml
     - name: Publish coverage badge and report to gh-pages
       if: github.event_name != 'pull_request'
       uses: JamesIves/github-pages-deploy-action@v4
       with:
         branch: gh-pages
         folder: coverage-report
         token: ${{ secrets.GITHUB_TOKEN }}
     ```
   - If the repository also deploys a static app with `actions/deploy-pages@v5`, stage the app at `_site/` and `coverage-report/` at `_site/coverage/`, then upload `_site`.

### 5. Add the badge to `README.md`
Embed the clickable badge using `?raw=true` on the `gh-pages` branch:

```markdown
[![Test Coverage](https://github.com/<OWNER>/<REPO>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<OWNER_LOWER>.github.io/<REPO>/coverage/)
```

### 6. Verify
- Run the coverage command locally when the language runtime is available and confirm `badges/coverage.svg` and `index.html` render valid markup without modifying tracked files.
- Validate `package.json` (`python3 -m json.tool package.json`) and workflow YAML syntax.
- Remind the user that **Settings → Actions → General → Workflow permissions** must permit `GITHUB_TOKEN` read/write access if repository defaults restrict writes to `gh-pages`.
