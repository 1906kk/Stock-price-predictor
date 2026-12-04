const tickerInput = document.querySelector("#ticker");
const searchButton = document.querySelector("#search");
const statusMessage = document.querySelector("#status");
const dashboard = document.querySelector("#dashboard");
const alertFeedback = document.querySelector("#alert-feedback");
const chartTitles = { "1mo": "Last month", "3mo": "Last 3 months", "6mo": "Last 6 months", "1y": "Last year" };
let selectedRange = "3mo";
let selectedChartStyle = "line";
let activeCurrency = "USD";
let currentHistory = [];
let refreshTimer;

document.querySelector("#today").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
}).format(new Date());

async function loadStock(symbol) {
  const cleanedSymbol = symbol.trim().toUpperCase();
  if (!cleanedSymbol) {
    showError("Enter a ticker symbol to continue.");
    return;
  }

  tickerInput.value = cleanedSymbol;
  searchButton.disabled = true;
  statusMessage.textContent = `Loading ${cleanedSymbol}…`;
  statusMessage.className = "status";

  try {
    const response = await fetch(`/api/stock/${encodeURIComponent(cleanedSymbol)}?range=${selectedRange}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load stock data.");
    renderStock(data);
    checkAlerts(data);
    statusMessage.textContent = "";
    dashboard.hidden = false;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => loadStock(cleanedSymbol), 60_000);
  } catch (error) {
    showError(error.message);
  } finally {
    searchButton.disabled = false;
  }
}

function showError(message) {
  dashboard.hidden = true;
  statusMessage.textContent = message;
  statusMessage.className = "status error";
}

function renderStock(data) {
  activeCurrency = data.details.currency || "USD";
  document.querySelector("#symbol").textContent = data.symbol;
  document.querySelector("#price").textContent = money(data.price);
  const change = document.querySelector("#change");
  change.textContent = `${signedMoney(data.change)} (${signedPercent(data.changePercent)}) from previous close`;
  change.className = `change ${data.change >= 0 ? "positive" : "negative"}`;

  document.querySelector("#prediction").textContent = money(data.prediction);
  const predictionChange = document.querySelector("#prediction-change");
  predictionChange.textContent = `${signedPercent(data.predictionChangePercent)} estimated trend`;
  predictionChange.className = `change ${data.predictionChangePercent >= 0 ? "positive" : "negative"}`;
  document.querySelector("#updated").textContent = new Date(data.updatedAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  renderDetails(data.details);
  document.querySelector("#chart-title").textContent = chartTitles[data.range] || chartTitles["3mo"];
  document.querySelectorAll(".range-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.range === data.range);
  });
  currentHistory = data.history;
  drawChart(data.history);
  renderAlerts(data.symbol);
}

function renderDetails(details) {
  document.querySelector("#company-name").textContent = details.companyName || "Company details unavailable";
  document.querySelector("#exchange").textContent = details.exchange || "—";
  document.querySelector("#sector").textContent = details.sector || "—";
  document.querySelector("#industry").textContent = details.industry || "—";
  document.querySelector("#market-cap").textContent = details.marketCap
    ? new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: activeCurrency,
        notation: "compact",
        maximumFractionDigits: 2,
      }).format(details.marketCap)
    : "—";
  document.querySelector("#week-range").textContent = details.weekLow != null && details.weekHigh != null
    ? `${money(details.weekLow)} – ${money(details.weekHigh)}`
    : "—";
  document.querySelector("#day-open").textContent = details.dayOpen != null ? money(details.dayOpen) : "—";
  document.querySelector("#day-range").textContent = details.dayHigh != null && details.dayLow != null
    ? `${money(details.dayHigh)} / ${money(details.dayLow)}`
    : "—";
  document.querySelector("#volume").textContent = details.volume != null
    ? new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 2 }).format(details.volume)
    : "—";
  document.querySelector("#details-note").textContent = details.companyName
    ? "Company profile and trading statistics provided by Yahoo Finance."
    : "Yahoo Finance did not provide company profile details for this ticker.";
}

function drawChart(points) {
  if (selectedChartStyle === "candles") {
    drawCandlestickChart(points);
    return;
  }

  const chart = document.querySelector("#chart");
  const labels = document.querySelector("#chart-labels");
  const width = 780;
  const height = 220;
  const padding = { top: 16, right: 12, bottom: 12, left: 12 };
  const values = points.map((point) => point.price);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const spread = maximum - minimum || 1;
  const coordinates = points.map((point, index) => {
    const x = padding.left + index * (width - padding.left - padding.right) / Math.max(points.length - 1, 1);
    const y = height - padding.bottom - (point.price - minimum) / spread * (height - padding.top - padding.bottom);
    return [x, y];
  });
  const line = coordinates.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${coordinates.at(-1)[0]},${height} L${coordinates[0][0]},${height} Z`;
  const rising = values.at(-1) >= values[0];
  const color = rising ? "#79e2a4" : "#ff8585";
  chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".2"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#fill)"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  chart.setAttribute("aria-label", `Price history from ${money(minimum)} to ${money(maximum)}`);
  labels.innerHTML = `<span>${points[0].date}</span><span>${points[Math.floor(points.length / 2)].date}</span><span>${points.at(-1).date}</span>`;
}

function drawCandlestickChart(points) {
  const chart = document.querySelector("#chart");
  const labels = document.querySelector("#chart-labels");
  const width = 780;
  const height = 220;
  const padding = { top: 14, right: 12, bottom: 12, left: 12 };
  const minimum = Math.min(...points.map((point) => point.low));
  const maximum = Math.max(...points.map((point) => point.high));
  const spread = maximum - minimum || 1;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const candleWidth = Math.max(1, Math.min(12, plotWidth / points.length * 0.62));
  const y = (price) => height - padding.bottom - (price - minimum) / spread * plotHeight;
  const grid = [0.25, 0.5, 0.75].map((fraction) => {
    const position = padding.top + plotHeight * fraction;
    return `<line x1="${padding.left}" y1="${position}" x2="${width - padding.right}" y2="${position}" stroke="#29352d" stroke-width="1"/>`;
  }).join("");
  const candles = points.map((point, index) => {
    const x = padding.left + index * plotWidth / Math.max(points.length - 1, 1);
    const rising = point.close >= point.open;
    const color = rising ? "#79e2a4" : "#ff8585";
    const openY = y(point.open);
    const closeY = y(point.close);
    const bodyTop = Math.min(openY, closeY);
    const bodyHeight = Math.max(Math.abs(closeY - openY), 1);
    const tooltip = `${point.date} — O ${point.open.toFixed(2)}, H ${point.high.toFixed(2)}, L ${point.low.toFixed(2)}, C ${point.close.toFixed(2)}`;
    return `<g stroke="${color}" fill="${color}"><title>${tooltip}</title>
      <line x1="${x}" y1="${y(point.high)}" x2="${x}" y2="${y(point.low)}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
      <rect x="${x - candleWidth / 2}" y="${bodyTop}" width="${candleWidth}" height="${bodyHeight}" stroke-width="1" vector-effect="non-scaling-stroke"/>
    </g>`;
  }).join("");

  chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">${grid}${candles}</svg>`;
  chart.setAttribute("aria-label", `Candlestick price chart from ${money(minimum)} to ${money(maximum)}. Hover over a candle for open, high, low, and close.`);
  labels.innerHTML = `<span>${points[0].date}</span><span>${points[Math.floor(points.length / 2)].date}</span><span>${points.at(-1).date}</span>`;
}

function money(value) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: activeCurrency }).format(value);
}

function signedMoney(value) {
  return `${value >= 0 ? "+" : "−"}${money(Math.abs(value))}`;
}

function signedPercent(value) {
  return `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}%`;
}

function getAlerts() {
  try {
    const saved = JSON.parse(localStorage.getItem("market-pulse-alerts") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not read saved price alerts.", error);
    alertFeedback.textContent = "Saved alerts could not be read from this browser.";
    return [];
  }
}

function saveAlerts(alerts) {
  try {
    localStorage.setItem("market-pulse-alerts", JSON.stringify(alerts));
    return true;
  } catch (error) {
    console.error("Could not save price alerts.", error);
    alertFeedback.textContent = "Could not save alerts. Check browser storage settings.";
    return false;
  }
}

function renderAlerts(symbol = tickerInput.value.trim().toUpperCase()) {
  const list = document.querySelector("#alert-list");
  const matchingAlerts = getAlerts().filter((alert) => alert.symbol === symbol);
  list.replaceChildren();

  if (!matchingAlerts.length) {
    const empty = document.createElement("li");
    empty.className = "empty-alerts";
    empty.textContent = `No alerts set for ${symbol}.`;
    list.append(empty);
    return;
  }

  matchingAlerts.forEach((alert) => {
    const item = document.createElement("li");
    item.className = "alert-item";
    const description = document.createElement("span");
    description.textContent = `${alert.symbol} ${alert.direction === "above" ? "≥" : "≤"} ${money(alert.target)}`;
    const state = document.createElement("span");
    state.className = alert.triggered ? "alert-state triggered" : "alert-state";
    state.textContent = alert.triggered ? "Triggered" : "Watching";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-alert";
    remove.dataset.alertId = alert.id;
    remove.textContent = "Remove";
    item.append(description, state, remove);
    list.append(item);
  });
}

function checkAlerts(data) {
  const alerts = getAlerts();
  let changed = false;
  alerts.forEach((alert) => {
    if (alert.symbol !== data.symbol || alert.triggered) return;
    const reached = alert.direction === "above" ? data.price >= alert.target : data.price <= alert.target;
    if (!reached) return;

    alert.triggered = true;
    changed = true;
    const message = `${alert.symbol} reached ${money(data.price)} (target ${money(alert.target)}).`;
    alertFeedback.textContent = message;
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("Market Pulse price alert", { body: message });
      } catch (error) {
        console.error("Could not display the browser notification.", error);
        alertFeedback.textContent = `${message} Browser notification could not be displayed.`;
      }
    }
  });
  if (changed) saveAlerts(alerts);
  renderAlerts(data.symbol);
}

document.querySelector("#alert-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const symbol = tickerInput.value.trim().toUpperCase();
  const target = Number(document.querySelector("#alert-target").value);
  const direction = document.querySelector("#alert-direction").value;
  if (!Number.isFinite(target) || target <= 0) {
    alertFeedback.textContent = "Enter a target price greater than zero.";
    return;
  }

  if ("Notification" in window && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch (error) {
      console.error("Could not request browser notification permission.", error);
      alertFeedback.textContent = "Browser permission was unavailable; the alert will still appear in the dashboard.";
    }
  }

  const alerts = getAlerts();
  alerts.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    symbol,
    target,
    direction,
    triggered: false,
  });
  if (!saveAlerts(alerts)) return;
  document.querySelector("#alert-target").value = "";
  if ("Notification" in window && Notification.permission === "denied") {
    alertFeedback.textContent = `Alert added for ${symbol}. Browser notifications are blocked; keep this dashboard open to see the in-page alert.`;
  } else {
    alertFeedback.textContent = `Alert added for ${symbol}. Keep this dashboard open to monitor it.`;
  }
  renderAlerts(symbol);
});

document.querySelector("#alert-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-alert-id]");
  if (!button) return;
  const alerts = getAlerts().filter((alert) => alert.id !== button.dataset.alertId);
  if (saveAlerts(alerts)) renderAlerts(tickerInput.value.trim().toUpperCase());
});

document.querySelectorAll(".range-button").forEach((button) => {
  button.addEventListener("click", () => {
    if (selectedRange === button.dataset.range) return;
    selectedRange = button.dataset.range;
    document.querySelectorAll(".range-button").forEach((rangeButton) => {
      rangeButton.classList.toggle("active", rangeButton === button);
    });
    loadStock(tickerInput.value);
  });
});

document.querySelectorAll(".style-button").forEach((button) => {
  button.addEventListener("click", () => {
    selectedChartStyle = button.dataset.style;
    document.querySelectorAll(".style-button").forEach((styleButton) => {
      const active = styleButton === button;
      styleButton.classList.toggle("active", active);
      styleButton.setAttribute("aria-pressed", String(active));
    });
    if (!dashboard.hidden && currentHistory.length) drawChart(currentHistory);
  });
});

searchButton.addEventListener("click", () => loadStock(tickerInput.value));
tickerInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") loadStock(tickerInput.value);
});
document.querySelectorAll("[data-symbol]").forEach((button) => {
  button.addEventListener("click", () => loadStock(button.dataset.symbol));
});

renderAlerts();
loadStock(tickerInput.value);
