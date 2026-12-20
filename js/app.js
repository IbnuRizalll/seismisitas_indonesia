"use strict";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const fmt = (n) => n.toLocaleString("id-ID");
const fmtDec = (n, d = 1) => n.toFixed(d).replace(".", ",");

const COLORS = {
  text: "#e9eef3",
  muted: "#97a5b3",
  grid: "rgba(151,165,179,0.14)",
  amber: "#f2a33c",
  orange: "#e8710a",
  red: "#e5484d",
  teal: "#35c4b5",
  blue: "#4a90c4",
};

Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
Chart.defaults.font.size = 12.5;
Chart.defaults.color = COLORS.muted;
Chart.defaults.borderColor = COLORS.grid;
Chart.defaults.plugins.tooltip.backgroundColor = "#1c242e";
Chart.defaults.plugins.tooltip.borderColor = "#26303c";
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.titleColor = COLORS.text;
Chart.defaults.plugins.tooltip.bodyColor = "#cdd6df";
Chart.defaults.plugins.tooltip.padding = 10;

let ALL = [];
const charts = {};

function depthCategory(d) {
  if (d < 60) return 0;        // dangkal
  if (d <= 300) return 1;      // menengah
  return 2;                    // dalam
}
const DEPTH_LABELS = ["Dangkal (< 60 km)", "Menengah (60–300 km)", "Dalam (> 300 km)"];
const DEPTH_COLORS = [COLORS.red, COLORS.orange, COLORS.blue];

function filtered() {
  const year = document.getElementById("filter-year").value;
  const minMag = parseFloat(document.getElementById("filter-mag").value);
  return ALL.filter((e) => (year === "all" || e.t.startsWith(year)) && e.m >= minMag);
}

function monthKeys(year) {
  const keys = [];
  const years = year === "all" ? [2021, 2022, 2023, 2024, 2025] : [parseInt(year, 10)];
  for (const y of years) {
    for (let m = 1; m <= 12; m++) keys.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  return keys;
}

function buildCharts() {
  charts.trend = new Chart(document.getElementById("chart-trend"), {
    type: "line",
    data: { labels: [], datasets: [
      { label: "Jumlah kejadian", data: [], borderColor: COLORS.amber,
        backgroundColor: "rgba(242,163,60,0.13)", fill: true, tension: 0.25,
        borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, yAxisID: "y" },
      { label: "Magnitudo terbesar bulan itu", data: [], borderColor: COLORS.red,
        borderWidth: 1.6, tension: 0.25, pointRadius: 0, pointHoverRadius: 4, yAxisID: "y1" },
    ]},
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { labels: { usePointStyle: true, boxHeight: 6 } } },
      scales: {
        x: { ticks: { maxTicksLimit: 12, maxRotation: 0 }, grid: { display: false } },
        y: { beginAtZero: true, title: { display: true, text: "Jumlah kejadian" },
             ticks: { callback: (v) => fmt(v) } },
        y1: { position: "right", min: 4, max: 8, grid: { drawOnChartArea: false },
              title: { display: true, text: "Magnitudo terbesar" },
              ticks: { callback: (v) => fmtDec(v) } },
      },
    },
  });

  charts.region = new Chart(document.getElementById("chart-region"), {
    type: "bar",
    data: { labels: [], datasets: [{ label: "Jumlah kejadian", data: [],
      backgroundColor: COLORS.teal, borderRadius: 4, maxBarThickness: 26 }] },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false },
        tooltip: { callbacks: { label: (c) => ` ${fmt(c.parsed.x)} kejadian` } } },
      scales: {
        x: { beginAtZero: true, title: { display: true, text: "Jumlah kejadian" },
             ticks: { callback: (v) => fmt(v) } },
        y: { grid: { display: false }, ticks: { color: COLORS.text } },
      },
    },
  });

  charts.depth = new Chart(document.getElementById("chart-depth"), {
    type: "pie",
    data: { labels: DEPTH_LABELS, datasets: [{ data: [],
      backgroundColor: DEPTH_COLORS, borderColor: "#161c23", borderWidth: 2 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom",
          labels: { usePointStyle: true, boxHeight: 7, padding: 16,
            generateLabels: (chart) => {
              const data = chart.data.datasets[0].data;
              const total = data.reduce((a, b) => a + b, 0) || 1;
              return chart.data.labels.map((label, i) => ({
                text: `${label} · ${fmtDec((data[i] / total) * 100)}%`,
                fillStyle: DEPTH_COLORS[i], strokeStyle: DEPTH_COLORS[i],
                fontColor: COLORS.text, index: i,
              }));
            } } },
        tooltip: { callbacks: { label: (c) => {
          const total = c.dataset.data.reduce((a, b) => a + b, 0) || 1;
          return ` ${fmt(c.parsed)} kejadian (${fmtDec((c.parsed / total) * 100)}%)`;
        } } },
      },
    },
  });

  charts.scatter = new Chart(document.getElementById("chart-scatter"), {
    type: "bubble",
    data: { datasets: DEPTH_LABELS.map((label, i) => ({
      label, data: [], backgroundColor: DEPTH_COLORS[i] + "99",
      borderColor: DEPTH_COLORS[i], borderWidth: 1,
    })) },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { usePointStyle: true, boxHeight: 6 } },
        tooltip: { callbacks: { label: (c) =>
          ` M${fmtDec(c.raw.x)} · kedalaman ${fmt(Math.round(c.raw.y))} km · ${c.raw.place}` } },
      },
      scales: {
        x: { min: 4.4, max: 7.8, title: { display: true, text: "Magnitudo" },
             ticks: { callback: (v) => fmtDec(v) } },
        y: { reverse: true, min: 0, title: { display: true, text: "Kedalaman (km)" },
             ticks: { callback: (v) => fmt(v) } },
      },
    },
  });
}

function drawSparkline() {
  const canvas = document.getElementById("sparkline");
  const keys = monthKeys("all");
  const counts = keys.map((k) => ALL.filter((e) => e.t.startsWith(k)).length);
  const peak = Math.max(...counts);
  const peakIdx = counts.indexOf(peak);

  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = 44;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const pad = 2, top = 12;
  const x = (i) => pad + (i / (counts.length - 1)) * (w - pad * 2);
  const y = (v) => top + (1 - v / peak) * (h - top - 4);

  ctx.beginPath();
  counts.forEach((v, i) => (i === 0 ? ctx.moveTo(x(i), y(v)) : ctx.lineTo(x(i), y(v))));
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.lineTo(x(counts.length - 1), h - 2);
  ctx.lineTo(x(0), h - 2);
  ctx.closePath();
  ctx.fillStyle = "rgba(242,163,60,0.10)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x(peakIdx), y(peak), 3.2, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.red;
  ctx.fill();
  ctx.fillStyle = COLORS.muted;
  ctx.font = "11px 'IBM Plex Mono', monospace";
  ctx.fillText(`puncak ${peak} · Jan 2023`, Math.min(x(peakIdx) + 8, w - 130), y(peak) + 3);
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function formatCoord(lat, lon) {
  const la = `${fmtDec(Math.abs(lat), 2)}° ${lat < 0 ? "LS" : "LU"}`;
  const lo = `${fmtDec(Math.abs(lon), 2)}° BT`;
  return `${la}, ${lo}`;
}

function update() {
  const year = document.getElementById("filter-year").value;
  const events = filtered();
  const total = events.length;

  document.getElementById("filter-readout").textContent =
    `Menampilkan ${fmt(total)} dari ${fmt(ALL.length)} kejadian`;

  // KPI
  document.getElementById("kpi-total").textContent = fmt(total);
  const monthCount = year === "all" ? 60 : 12;
  document.getElementById("kpi-total-note").textContent =
    `rata-rata ${fmtDec(total / monthCount)} kejadian per bulan`;

  const strongest = events.reduce((a, e) => (!a || e.m > a.m ? e : a), null);
  document.getElementById("kpi-max").textContent = strongest ? `M${fmtDec(strongest.m)}` : "–";
  document.getElementById("kpi-max-note").textContent = strongest
    ? `${strongest.p} · ${formatDate(strongest.t)} · kedalaman ${fmt(Math.round(strongest.d))} km`
    : "tidak ada kejadian pada filter ini";

  const strong = events.filter((e) => e.m >= 6).length;
  document.getElementById("kpi-strong").textContent = fmt(strong);
  document.getElementById("kpi-strong-note").textContent = total
    ? `${fmtDec((strong / total) * 100)}% dari kejadian yang ditampilkan`
    : "–";

  const shallow = events.filter((e) => e.d < 60).length;
  document.getElementById("kpi-shallow").textContent = total ? `${fmtDec((shallow / total) * 100)}%` : "–";
  document.getElementById("kpi-shallow-note").textContent =
    `${fmt(shallow)} dari ${fmt(total)} kejadian berkedalaman di bawah 60 km`;

  // Tren per bulan
  const keys = monthKeys(year);
  charts.trend.data.labels = keys.map((k) => {
    const [y, m] = k.split("-").map(Number);
    return year === "all" ? `${MONTHS[m - 1]} ${String(y).slice(2)}` : MONTHS[m - 1];
  });
  charts.trend.data.datasets[0].data = keys.map((k) => events.filter((e) => e.t.startsWith(k)).length);
  charts.trend.data.datasets[1].data = keys.map((k) => {
    const inMonth = events.filter((e) => e.t.startsWith(k));
    return inMonth.length ? Math.max(...inMonth.map((e) => e.m)) : null;
  });
  charts.trend.update();

  // Per wilayah
  const byRegion = {};
  for (const e of events) byRegion[e.r] = (byRegion[e.r] || 0) + 1;
  const regionRows = Object.entries(byRegion).sort((a, b) => b[1] - a[1]);
  charts.region.data.labels = regionRows.map((r) => r[0]);
  charts.region.data.datasets[0].data = regionRows.map((r) => r[1]);
  charts.region.update();

  // Komposisi kedalaman
  const depthCounts = [0, 0, 0];
  for (const e of events) depthCounts[depthCategory(e.d)]++;
  charts.depth.data.datasets[0].data = depthCounts;
  charts.depth.update();

  // Scatter kedalaman vs magnitudo
  const scatterData = [[], [], []];
  for (const e of events) {
    scatterData[depthCategory(e.d)].push({
      x: e.m, y: e.d, r: Math.max(2, (e.m - 4) * 2.4), place: e.p,
    });
  }
  scatterData.forEach((arr, i) => (charts.scatter.data.datasets[i].data = arr));
  charts.scatter.update();

  // Tabel 10 terbesar
  const top = [...events].sort((a, b) => b.m - a.m || a.ts - b.ts).slice(0, 10);
  const tbody = document.querySelector("#table-top tbody");
  tbody.innerHTML = top.map((e) => `
    <tr>
      <td class="mono">${formatDate(e.t)}</td>
      <td class="mag${e.m >= 6.5 ? " mag--strong" : ""}">M${fmtDec(e.m)}</td>
      <td class="mono">${fmt(Math.round(e.d))} km</td>
      <td>${e.r}</td>
      <td>${e.p}</td>
      <td class="mono">${formatCoord(e.lat, e.lon)}</td>
    </tr>`).join("");
}

fetch("data/events.json")
  .then((r) => r.json())
  .then((data) => {
    ALL = data;
    buildCharts();
    drawSparkline();
    update();
    document.getElementById("filter-year").addEventListener("change", update);
    document.getElementById("filter-mag").addEventListener("change", update);
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(drawSparkline, 200);
    });
  })
  .catch(() => {
    document.getElementById("filter-readout").textContent =
      "Data gagal dimuat. Periksa koneksi lalu muat ulang halaman.";
  });
