import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

function parseArgs(argv) {
  const opts = {
    lcov: "coverage/lcov.info",
    out: "coverage/report",
    label: "coverage",
    title: "Coverage Report",
    backUrl: "../",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (!next) continue;
    if (arg === "--lcov") {
      opts.lcov = next;
      i += 1;
    } else if (arg === "--out") {
      opts.out = next;
      i += 1;
    } else if (arg === "--label") {
      opts.label = next;
      i += 1;
    } else if (arg === "--title") {
      opts.title = next;
      i += 1;
    } else if (arg === "--back-url") {
      opts.backUrl = next;
      i += 1;
    }
  }
  return opts;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPercent(hit, found) {
  if (found <= 0) return 0;
  return Math.round((hit / found) * 1000) / 10;
}

function formatPercentLabel(pct) {
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function badgeColor(pct) {
  if (pct >= 90) return "#4c1";
  if (pct >= 80) return "#97ca00";
  if (pct >= 60) return "#dfb317";
  if (pct >= 40) return "#fe7d37";
  return "#e05d44";
}

export function parseLcov(lcovContent, cwd = process.cwd()) {
  const files = [];
  let current = null;

  const ensureRecord = () => {
    if (!current) {
      current = {
        file: "unknown",
        linesFound: 0,
        linesHit: 0,
        branchesFound: 0,
        branchesHit: 0,
        functionsFound: 0,
        functionsHit: 0,
        uncoveredLines: [],
        seenDaLines: 0,
        seenDaHit: 0,
      };
    }
    return current;
  };

  for (const rawLine of lcovContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("SF:")) {
      const rawPath = line.slice(3).trim();
      const relPath = path.isAbsolute(rawPath) ? path.relative(cwd, rawPath) : rawPath;
      current = {
        file: relPath.replaceAll("\\", "/"),
        linesFound: 0,
        linesHit: 0,
        branchesFound: 0,
        branchesHit: 0,
        functionsFound: 0,
        functionsHit: 0,
        uncoveredLines: [],
        seenDaLines: 0,
        seenDaHit: 0,
      };
    } else if (line.startsWith("DA:")) {
      const rec = ensureRecord();
      const [lineNumStr, hitsStr] = line.slice(3).split(",");
      const lineNum = Number(lineNumStr);
      const hits = Number(hitsStr);
      rec.seenDaLines += 1;
      if (hits > 0) {
        rec.seenDaHit += 1;
      } else if (Number.isInteger(lineNum) && lineNum > 0) {
        rec.uncoveredLines.push(lineNum);
      }
    } else if (line.startsWith("LF:")) {
      ensureRecord().linesFound = Number(line.slice(3)) || 0;
    } else if (line.startsWith("LH:")) {
      ensureRecord().linesHit = Number(line.slice(3)) || 0;
    } else if (line.startsWith("BRF:")) {
      ensureRecord().branchesFound = Number(line.slice(4)) || 0;
    } else if (line.startsWith("BRH:")) {
      ensureRecord().branchesHit = Number(line.slice(4)) || 0;
    } else if (line.startsWith("FNF:")) {
      ensureRecord().functionsFound = Number(line.slice(4)) || 0;
    } else if (line.startsWith("FNH:")) {
      ensureRecord().functionsHit = Number(line.slice(4)) || 0;
    } else if (line === "end_of_record" && current) {
      if (current.linesFound === 0 && current.seenDaLines > 0) {
        current.linesFound = current.seenDaLines;
        current.linesHit = current.seenDaHit;
      }
      files.push(current);
      current = null;
    }
  }

  if (current) {
    if (current.linesFound === 0 && current.seenDaLines > 0) {
      current.linesFound = current.seenDaLines;
      current.linesHit = current.seenDaHit;
    }
    files.push(current);
  }

  const totals = files.reduce(
    (acc, f) => {
      acc.linesFound += f.linesFound;
      acc.linesHit += f.linesHit;
      acc.branchesFound += f.branchesFound;
      acc.branchesHit += f.branchesHit;
      acc.functionsFound += f.functionsFound;
      acc.functionsHit += f.functionsHit;
      return acc;
    },
    {
      linesFound: 0,
      linesHit: 0,
      branchesFound: 0,
      branchesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
    }
  );

  return {
    files,
    totals: {
      ...totals,
      linePct: formatPercent(totals.linesHit, totals.linesFound),
      branchPct: formatPercent(totals.branchesHit, totals.branchesFound),
      functionPct: formatPercent(totals.functionsHit, totals.functionsFound),
    },
  };
}

export function renderBadgeSvg(linePct, label = "coverage") {
  const valueText = formatPercentLabel(linePct);
  const color = badgeColor(linePct);
  const leftWidth = Math.max(62, Math.round(label.length * 6.8 + 14));
  const rightWidth = Math.max(40, Math.round(valueText.length * 7.4 + 14));
  const totalWidth = leftWidth + rightWidth;
  const leftCenter = Math.round((leftWidth / 2) * 10);
  const rightCenter = Math.round((leftWidth + rightWidth / 2) * 10);
  const titleText = `${label}: ${valueText}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${escapeXml(titleText)}">
  <title>${escapeXml(titleText)}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#555"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${leftCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapeXml(label)}</text>
    <text x="${leftCenter}" y="140" transform="scale(.1)">${escapeXml(label)}</text>
    <text aria-hidden="true" x="${rightCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapeXml(valueText)}</text>
    <text x="${rightCenter}" y="140" transform="scale(.1)">${escapeXml(valueText)}</text>
  </g>
</svg>
`;
}

export function renderHtmlReport(summary, generatedAtIso, { title = "Coverage Report", backUrl = "../" } = {}) {
  const { files, totals } = summary;
  const linePctText = formatPercentLabel(totals.linePct);
  const branchPctText =
    totals.branchesFound > 0 ? formatPercentLabel(totals.branchPct) : "N/A";
  const fnPctText =
    totals.functionsFound > 0 ? formatPercentLabel(totals.functionPct) : "N/A";

  const rowsHtml =
    files.length === 0
      ? `<tr><td colspan="6">No files found in LCOV report.</td></tr>`
      : files
          .map((file) => {
            const pct = formatPercent(file.linesHit, file.linesFound);
            const color = badgeColor(pct);
            const uncovered =
              file.uncoveredLines.length > 0 ? file.uncoveredLines.join(", ") : "-";
            return `<tr>
              <td><code>${escapeXml(file.file)}</code></td>
              <td>
                <div class="bar-wrap">
                  <div class="bar-fill" style="width:${pct}%;background:${color};"></div>
                </div>
                <span class="pct">${escapeXml(formatPercentLabel(pct))}</span>
              </td>
              <td>${file.linesHit} / ${file.linesFound}</td>
              <td>${file.branchesHit} / ${file.branchesFound}</td>
              <td>${file.functionsHit} / ${file.functionsFound}</td>
              <td><code>${escapeXml(uncovered)}</code></td>
            </tr>`;
          })
          .join("\n");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeXml(title)}</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; }
      main { max-width: 960px; margin: 2rem auto; padding: 0 1rem; }
      header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
      h1 { margin: 0; font-size: 1.5rem; }
      .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
      .card { background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 1rem; }
      .card-label { font-size: 0.85rem; color: #94a3b8; }
      .card-value { font-size: 1.75rem; font-weight: 700; margin-top: 0.25rem; }
      .card-detail { font-size: 0.85rem; color: #cbd5e1; margin-top: 0.25rem; }
      table { width: 100%; border-collapse: collapse; background: #1e293b; border: 1px solid #334155; border-radius: 8px; overflow: hidden; }
      th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #334155; font-size: 0.9rem; }
      th { background: #0b1220; color: #94a3b8; font-weight: 600; }
      .bar-wrap { display: inline-block; width: 90px; height: 10px; background: #334155; border-radius: 999px; overflow: hidden; vertical-align: middle; margin-right: 0.5rem; }
      .bar-fill { height: 100%; }
      .pct { font-weight: 600; }
      footer { margin-top: 1.5rem; font-size: 0.8rem; color: #94a3b8; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; }
      a { color: #38bdf8; }
    </style>
  </head>
  <body>
    <main>
      <header>
        <h1>${escapeXml(title)}</h1>
        <img src="./badges/coverage.svg" alt="Coverage badge" />
      </header>
      <section class="cards">
        <div class="card">
          <div class="card-label">Lines</div>
          <div class="card-value">${escapeXml(linePctText)}</div>
          <div class="card-detail">${totals.linesHit} / ${totals.linesFound}</div>
        </div>
        <div class="card">
          <div class="card-label">Branches</div>
          <div class="card-value">${escapeXml(branchPctText)}</div>
          <div class="card-detail">${totals.branchesHit} / ${totals.branchesFound}</div>
        </div>
        <div class="card">
          <div class="card-label">Functions</div>
          <div class="card-value">${escapeXml(fnPctText)}</div>
          <div class="card-detail">${totals.functionsHit} / ${totals.functionsFound}</div>
        </div>
      </section>
      <table>
        <thead>
          <tr>
            <th>File</th>
            <th>Coverage</th>
            <th>Lines</th>
            <th>Branches</th>
            <th>Functions</th>
            <th>Uncovered lines</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <footer>
        <span>Generated at ${escapeXml(generatedAtIso)}</span>
        <a href="${escapeXml(backUrl)}">Back</a>
      </footer>
    </main>
  </body>
</html>
`;
}

export function generateCoverageArtifacts({ lcov, out, label, title, backUrl }) {
  const lcovPath = path.resolve(lcov);
  const outputDir = path.resolve(out);
  if (!fs.existsSync(lcovPath)) {
    throw new Error(`LCOV file not found: ${lcovPath}`);
  }

  const summary = parseLcov(fs.readFileSync(lcovPath, "utf8"));
  const badgeDir = path.join(outputDir, "badges");
  fs.mkdirSync(badgeDir, { recursive: true });

  const svgPath = path.join(badgeDir, "coverage.svg");
  const htmlPath = path.join(outputDir, "index.html");

  fs.writeFileSync(svgPath, renderBadgeSvg(summary.totals.linePct, label), "utf8");
  fs.writeFileSync(
    htmlPath,
    renderHtmlReport(summary, new Date().toISOString(), { title, backUrl }),
    "utf8"
  );

  return { summary, svgPath, htmlPath };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  const { summary, svgPath, htmlPath } = generateCoverageArtifacts(opts);
  console.log(
    `Coverage: ${formatPercentLabel(summary.totals.linePct)} (${summary.totals.linesHit}/${summary.totals.linesFound}) -> ${svgPath}, ${htmlPath}`
  );
}
