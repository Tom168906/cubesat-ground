import {
  parseTelemetryFrame,
  evaluatePassWindow,
  filterAlertFrames,
  countAlertFrames,
} from "./telemetry.js";

function createCell(doc, text) {
  const td = doc.createElement("td");
  td.textContent = text;
  return td;
}

export function initApp(doc = document) {
  const history = [];
  const form = doc.getElementById("telemetry-form");
  const input = doc.getElementById("telemetry-input");
  const elevationInput = doc.getElementById("elevation-input");
  const passStatus = doc.getElementById("pass-status");
  const feedback = doc.getElementById("feedback");
  const alertCount = doc.getElementById("alert-count");
  const filterAlerts = doc.getElementById("filter-alerts");
  const tbody = doc.getElementById("telemetry-rows");

  if (!form || !input || !tbody) return;

  const updatePass = () => {
    const elev = Number(elevationInput?.value ?? 0);
    try {
      const res = evaluatePassWindow(elev);
      passStatus.textContent = res.visible
        ? `Passage actif (${res.elevationDeg}° ≥ ${res.minElevationDeg}°)`
        : `Hors fenêtre (${res.elevationDeg}° < ${res.minElevationDeg}°)`;
      passStatus.dataset.visible = String(res.visible);
    } catch (err) {
      passStatus.textContent = err.message;
    }
  };

  const renderJournal = () => {
    if (alertCount) {
      alertCount.textContent = `Trames en alerte : ${countAlertFrames(history)}`;
    }

    const visibleFrames = filterAlertFrames(history, Boolean(filterAlerts?.checked));
    const rows = visibleFrames.map((item) => {
      const tr = doc.createElement("tr");
      if (item.alert) {
        tr.className = "row-alert";
      }
      tr.append(
        createCell(doc, item.satId),
        createCell(doc, item.version),
        createCell(doc, Number.isNaN(item.battery) ? "N/A" : `${item.battery}%`),
        createCell(doc, Number.isNaN(item.temp) ? "N/A" : `${item.temp}°C`),
        createCell(doc, item.mode),
        createCell(doc, item.alert ? "ALERTE" : "OK")
      );
      return tr;
    });

    tbody.replaceChildren(...rows);
  };

  elevationInput?.addEventListener("input", updatePass);
  filterAlerts?.addEventListener("change", renderJournal);
  updatePass();
  renderJournal();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const parsed = parseTelemetryFrame(input.value);

    if (!parsed.valid) {
      feedback.textContent = `Erreur : ${parsed.error}`;
      feedback.className = "feedback error";
      return;
    }

    history.unshift(parsed);
    feedback.textContent = parsed.alert
      ? `Alerte détectée sur ${parsed.satId} (${parsed.version})`
      : `Trame ${parsed.version} archivée pour ${parsed.satId}`;
    feedback.className = parsed.alert ? "feedback alert" : "feedback ok";

    renderJournal();
    input.value = "";
  });
}

if (typeof document !== "undefined") {
  initApp(document);
}
