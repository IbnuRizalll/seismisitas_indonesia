"use strict";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const fmt = (n) => n.toLocaleString("id-ID");
const fmtDec = (n, d = 1) => n.toFixed(d).replace(".", ",");

const COLORS = {
  ink: "#16283c",
  muted: "#6b7c8f",
  grid: "rgba(22,40,60,0.09)",
  red: "#c0271b",
  orange: "#e07b1f",
  blue: "#2e6da4",
  primary: "#14508c",
};
const DEPTH_LABELS = ["Dangkal (< 60 km)", "Menengah (60–300 km)", "Dalam (> 300 km)"];
const DEPTH_COLORS = [COLORS.red, COLORS.orange, COLORS.blue];

Chart.defaults.font.family = "'Open Sans', Arial, sans-serif";
Chart.defaults.font.size = 12.5;
Chart.defaults.color = COLORS.muted;
Chart.defaults.borderColor = COLORS.grid;
Chart.defaults.plugins.tooltip.backgroundColor = "#14365c";
Chart.defaults.plugins.tooltip.titleColor = "#ffffff";
Chart.defaults.plugins.tooltip.bodyColor = "#d7e3f0";
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.displayColors = false;

const state = { year: "all", minMag: 4.5, region: null, depth: null, range: null };
let trendKeys = [];
let currentStrongest = null;
let dragSel = null;
let ALL = [];
let COAST = { indonesia: [], tetangga: [] };
const charts = {};
const kpiShown = { total: 0, strong: 0 };

function depthCategory(d) {
  if (d < 60) return 0;
  if (d <= 300) return 1;
  return 2;
}

function filtered(except) {
  return ALL.filter((e) => {
    if (except !== "year" && state.year !== "all" && !e.t.startsWith(state.year)) return false;
    if (e.m < state.minMag) return false;
    if (except !== "region" && state.region && e.r !== state.region) return false;
    if (except !== "depth" && state.depth !== null && depthCategory(e.d) !== state.depth) return false;
    if (except !== "range" && state.range) {
      const k = e.t.slice(0, 7);
      if (k < state.range[0] || k > state.range[1]) return false;
    }
    return true;
  });
}

function downloadCsv(events, filename) {
  const esc = (v) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = ["tanggal,waktu_utc,magnitudo,kedalaman_km,lintang,bujur,wilayah,lokasi_usgs,potensi_tsunami,id_usgs"];
  for (const e of events) {
    const dt = new Date(e.ts);
    const waktu = [dt.getUTCHours(), dt.getUTCMinutes(), dt.getUTCSeconds()]
      .map((n) => String(n).padStart(2, "0")).join(":");
    lines.push([e.t, waktu, e.m, e.d, e.lat, e.lon, e.r, e.p, e.tsu, e.id].map(esc).join(","));
  }
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function monthKeys(year) {
  const keys = [];
  const years = year === "all" ? [2021, 2022, 2023, 2024, 2025] : [parseInt(year, 10)];
  for (const y of years) {
    for (let m = 1; m <= 12; m++) keys.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  return keys;
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function formatCoord(lat, lon) {
  return `${fmtDec(Math.abs(lat), 2)}° ${lat < 0 ? "LS" : "LU"}, ${fmtDec(Math.abs(lon), 2)}° BT`;
}

const coastlinePlugin = {
  id: "coastline",
  beforeDatasetsDraw(chart) {
    if (chart.canvas.id !== "chart-map") return;
    const { ctx, chartArea, scales } = chart;
    const drawRings = (rings, fill, stroke) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
      ctx.clip();
      for (const ring of rings) {
        ctx.beginPath();
        ring.forEach(([lon, lat], i) => {
          const x = scales.x.getPixelForValue(lon);
          const y = scales.y.getPixelForValue(lat);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.restore();
    };
    drawRings(COAST.tetangga, "#eef2f7", "#c3d0de");
    drawRings(COAST.indonesia, "#e0eaf4", "#8fa9c4");
  },
};
Chart.register(coastlinePlugin);

const rangePlugin = {
  id: "rangeSel",
  afterDatasetsDraw(chart) {
    if (chart.canvas.id !== "chart-trend") return;
    const { ctx, chartArea, scales } = chart;
    const draw = (x0, x1) => {
      ctx.save();
      ctx.fillStyle = "rgba(20,80,140,0.13)";
      ctx.fillRect(Math.min(x0, x1), chartArea.top, Math.abs(x1 - x0), chartArea.height);
      ctx.strokeStyle = COLORS.primary;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.min(x0, x1), chartArea.top, Math.abs(x1 - x0), chartArea.height);
      ctx.restore();
    };
    if (dragSel) draw(dragSel.x0, dragSel.x1);
    else if (state.range && trendKeys.length) {
      const i0 = trendKeys.indexOf(state.range[0]);
      const i1 = trendKeys.indexOf(state.range[1]);
      if (i0 >= 0 && i1 >= 0) {
        const step = trendKeys.length > 1
          ? scales.x.getPixelForValue(1) - scales.x.getPixelForValue(0) : 20;
        draw(scales.x.getPixelForValue(i0) - step / 2, scales.x.getPixelForValue(i1) + step / 2);
      }
    }
  },
};
Chart.register(rangePlugin);

const barLabelPlugin = {
  id: "barLabels",
  afterDatasetsDraw(chart) {
    if (chart.canvas.id !== "chart-region") return;
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    ctx.save();
    ctx.font = "600 12px 'Open Sans', Arial, sans-serif";
    ctx.fillStyle = COLORS.ink;
    ctx.textBaseline = "middle";
    meta.data.forEach((bar, i) => {
      const value = chart.data.datasets[0].data[i];
      ctx.fillText(fmt(value), bar.x + 6, bar.y);
    });
    ctx.restore();
  },
};
Chart.register(barLabelPlugin);

const strongestPlugin = {
  id: "strongestLabel",
  afterDatasetsDraw(chart) {
    if (chart.canvas.id !== "chart-map" || !currentStrongest) return;
    const { ctx, chartArea, scales } = chart;
    const e = currentStrongest;
    const x = scales.x.getPixelForValue(e.lon);
    const y = scales.y.getPixelForValue(e.lat);
    const text = `Terbesar M${fmtDec(e.m)} · ${formatDate(e.t)}`;
    ctx.save();
    ctx.font = "600 12.5px 'Open Sans', Arial, sans-serif";
    const w = ctx.measureText(text).width + 14;
    let lx = x + 14;
    if (lx + w > chartArea.right) lx = x - w - 14;
    let ly = y - 34;
    if (ly < chartArea.top + 4) ly = y + 16;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(lx + (lx > x ? 0 : w), ly + 11);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = COLORS.rule || "#d7dee8";
    ctx.beginPath();
    ctx.rect(lx, ly, w, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.textBaseline = "middle";
    ctx.fillText(text, lx + 7, ly + 12);
    ctx.restore();
  },
};
Chart.register(strongestPlugin);

function showDetail(e) {
  const panel = document.getElementById("detail-panel");
  document.getElementById("detail-place").textContent = e.p;
  document.getElementById("detail-mag").textContent = `M${fmtDec(e.m)}`;
  document.getElementById("detail-depth").textContent =
    `${fmt(Math.round(e.d))} km (${DEPTH_LABELS[depthCategory(e.d)].split(" (")[0].toLowerCase()})`;
  const dt = new Date(e.ts);
  const hh = String(dt.getUTCHours()).padStart(2, "0");
  const mm = String(dt.getUTCMinutes()).padStart(2, "0");
  document.getElementById("detail-date").textContent = `${formatDate(e.t)}, ${hh}.${mm} UTC`;
  document.getElementById("detail-region").textContent = e.r;
  document.getElementById("detail-coord").textContent = formatCoord(e.lat, e.lon);
  document.getElementById("detail-tsunami").innerHTML = e.tsu
    ? "Penanda katalog: <strong>berpotensi tsunami</strong>" : "";
  document.getElementById("detail-usgs").href =
    `https://earthquake.usgs.gov/earthquakes/eventpage/${e.id}/executive`;
  panel.hidden = false;
  charts.map.data.datasets[3].data = [{ x: e.lon, y: e.lat, r: 15, place: e.p, mag: e.m, depth: e.d, date: e.t }];
  charts.map.update();
}

function buildCharts() {
  charts.map = new Chart(document.getElementById("chart-map"), {
    type: "bubble",
    data: { datasets: [
      ...DEPTH_LABELS.map((label, i) => ({
        label, data: [], backgroundColor: DEPTH_COLORS[i] + "b3",
        borderColor: DEPTH_COLORS[i], borderWidth: 0.6,
      })),
      { label: "Sorotan", data: [], backgroundColor: "transparent",
        borderColor: COLORS.ink, borderWidth: 2 },
    ] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      onClick: (evt, elements) => {
        const hit = elements.find((el) => el.datasetIndex < 3);
        if (hit) showDetail(charts.map.data.datasets[hit.datasetIndex].data[hit.index].ev);
      },
      onHover: (evt, elements) => {
        evt.native.target.style.cursor = elements.length ? "pointer" : "default";
      },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: {
          title: (items) => items[0].raw.place,
          label: (c) => `M${fmtDec(c.raw.mag)} · kedalaman ${fmt(Math.round(c.raw.depth))} km · ${formatDate(c.raw.date)}`,
        } },
      },
      scales: {
        x: { min: 95, max: 141, title: { display: true, text: "Bujur timur" },
             ticks: { stepSize: window.innerWidth < 640 ? 20 : 10, callback: (v) => (window.innerWidth < 640 && v < 100 ? "" : `${v}° BT`) } },
        y: { min: -12, max: 7, title: { display: true, text: "Lintang" },
             ticks: { stepSize: 5, callback: (v) => (v === 0 ? "0°" : `${Math.abs(v)}° ${v < 0 ? "LS" : "LU"}`) } },
      },
    },
  });

  charts.trend = new Chart(document.getElementById("chart-trend"), {
    type: "line",
    data: { labels: [], datasets: [
      { label: "Jumlah kejadian", data: [], borderColor: COLORS.primary,
        backgroundColor: (context) => {
          const { ctx, chartArea } = context.chart;
          if (!chartArea) return "rgba(20,80,140,0.10)";
          const grad = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          grad.addColorStop(0, "rgba(20,80,140,0.28)");
          grad.addColorStop(1, "rgba(20,80,140,0.02)");
          return grad;
        }, fill: true, tension: 0.25,
        borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, yAxisID: "y" },
      { label: "Magnitudo terbesar bulan itu", data: [], borderColor: COLORS.red,
        borderWidth: 1.6, tension: 0.25, pointRadius: 0, pointHoverRadius: 4, yAxisID: "y1" },
    ] },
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
      backgroundColor: COLORS.primary, maxBarThickness: 26 }] },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (!elements.length) return;
        const label = charts.region.data.labels[elements[0].index];
        state.region = state.region === label ? null : label;
        update();
      },
      onHover: (evt, elements) => {
        evt.native.target.style.cursor = elements.length ? "pointer" : "default";
      },
      plugins: { legend: { display: false },
        tooltip: { callbacks: { label: (c) => ` ${fmt(c.parsed.x)} kejadian — klik untuk memfilter` } } },
      scales: {
        x: { beginAtZero: true, grace: "12%", title: { display: true, text: "Jumlah kejadian" },
             ticks: { callback: (v) => fmt(v) } },
        y: { grid: { display: false }, ticks: { color: COLORS.ink } },
      },
    },
  });

  charts.depth = new Chart(document.getElementById("chart-depth"), {
    type: "pie",
    data: { labels: DEPTH_LABELS, datasets: [{ data: [],
      backgroundColor: DEPTH_COLORS, borderColor: "#fbfcfe", borderWidth: 2 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (!elements.length) return;
        const idx = elements[0].index;
        state.depth = state.depth === idx ? null : idx;
        update();
      },
      onHover: (evt, elements) => {
        evt.native.target.style.cursor = elements.length ? "pointer" : "default";
      },
      plugins: {
        legend: { position: "bottom",
          labels: { usePointStyle: true, boxHeight: 7, padding: 16,
            generateLabels: (chart) => {
              const data = chart.data.datasets[0].data;
              const total = data.reduce((a, b) => a + b, 0) || 1;
              return chart.data.labels.map((label, i) => ({
                text: `${label} · ${fmtDec((data[i] / total) * 100)}%`,
                fillStyle: DEPTH_COLORS[i], strokeStyle: DEPTH_COLORS[i],
                fontColor: COLORS.ink, index: i,
              }));
            } } },
        tooltip: { callbacks: { label: (c) => {
          const total = c.dataset.data.reduce((a, b) => a + b, 0) || 1;
          return ` ${fmt(c.parsed)} kejadian (${fmtDec((c.parsed / total) * 100)}%) — klik untuk memfilter`;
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
      responsive: true, maintainAspectRatio: false, animation: false,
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

function countUp(el, from, to) {
  const start = performance.now();
  const dur = 450;
  const step = (now) => {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderChips() {
  const box = document.getElementById("active-chips");
  const chips = [];
  if (state.region) chips.push({ key: "region", text: `Wilayah: ${state.region}` });
  if (state.depth !== null) chips.push({ key: "depth", text: `Kedalaman: ${DEPTH_LABELS[state.depth]}` });
  if (state.range) {
    const label = (k) => {
      const [y, m] = k.split("-").map(Number);
      return `${MONTHS[m - 1]} ${y}`;
    };
    chips.push({ key: "range", text: `Bulan: ${label(state.range[0])} – ${label(state.range[1])}` });
  }
  const isDefault = state.year === "all" && state.minMag === 4.5 && !state.region && state.depth === null && !state.range;
  box.innerHTML = chips.map((c) =>
    `<span class="chip">${c.text}<button type="button" data-clear="${c.key}" aria-label="Hapus filter">×</button></span>`
  ).join("") + (isDefault ? "" : `<span class="chip"><button type="button" data-clear="all" style="padding-left:4px">Atur ulang semua</button></span>`);
  box.querySelectorAll("button[data-clear]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.clear;
      if (k === "region") state.region = null;
      if (k === "depth") state.depth = null;
      if (k === "range") state.range = null;
      if (k === "all") {
        state.year = "all"; state.minMag = 4.5; state.region = null; state.depth = null; state.range = null;
        document.getElementById("mag-slider").value = "4.5";
        document.querySelectorAll("#year-buttons button").forEach((b) =>
          b.classList.toggle("active", b.dataset.year === "all"));
      }
      update();
    });
  });
}

let loadingTimer = null;
function update() {
  const overlay = document.getElementById("loading-overlay");
  if (overlay) {
    overlay.hidden = false;
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => { overlay.hidden = true; }, 450);
  }
  const events = filtered();
  const total = events.length;

  document.getElementById("mag-output").textContent = `M ≥ ${fmtDec(state.minMag)}`;
  document.getElementById("filter-readout").textContent =
    `Menampilkan ${fmt(total)} dari ${fmt(ALL.length)} kejadian`;
  renderChips();

  countUp(document.getElementById("kpi-total"), kpiShown.total, total);
  kpiShown.total = total;
  const monthCount = state.year === "all" ? 60 : 12;
  document.getElementById("kpi-total-note").textContent =
    `rata-rata ${fmtDec(total / monthCount)} kejadian per bulan`;

  const strongest = events.reduce((a, e) => (!a || e.m > a.m ? e : a), null);
  currentStrongest = strongest;
  document.getElementById("kpi-max").textContent = strongest ? `M${fmtDec(strongest.m)}` : "–";
  document.getElementById("kpi-max-note").textContent = strongest
    ? `${strongest.p} · ${formatDate(strongest.t)} · kedalaman ${fmt(Math.round(strongest.d))} km`
    : "tidak ada kejadian pada filter ini";

  const strong = events.filter((e) => e.m >= 6).length;
  countUp(document.getElementById("kpi-strong"), kpiShown.strong, strong);
  kpiShown.strong = strong;
  document.getElementById("kpi-strong-note").textContent = total
    ? `${fmtDec((strong / total) * 100)}% dari kejadian yang ditampilkan`
    : "–";

  const shallow = events.filter((e) => e.d < 60).length;
  document.getElementById("kpi-shallow").textContent = total ? `${fmtDec((shallow / total) * 100)}%` : "–";
  document.getElementById("sum-total").textContent = fmt(total);
  document.getElementById("sum-max").textContent = strongest ? `M${fmtDec(strongest.m)}` : "–";
  document.getElementById("sum-strong").textContent = fmt(strong);
  document.getElementById("sum-shallow").textContent = total ? `${fmtDec((shallow / total) * 100)}%` : "–";
  const summary = document.getElementById("sticky-summary");
  summary.classList.remove("pulse");
  void summary.offsetWidth;
  summary.classList.add("pulse");
  document.getElementById("kpi-shallow-note").textContent =
    `${fmt(shallow)} dari ${fmt(total)} kejadian berkedalaman di bawah 60 km`;

  const mapData = [[], [], []];
  for (const e of events) {
    mapData[depthCategory(e.d)].push({
      x: e.lon, y: e.lat, r: 1.6 + (e.m - 4.5) * 2.2,
      place: e.p, mag: e.m, depth: e.d, date: e.t, ev: e,
    });
  }
  mapData.forEach((arr, i) => (charts.map.data.datasets[i].data = arr));
  charts.map.update();

  const keys = monthKeys(state.year);
  trendKeys = keys;
  const trendEvents = filtered("range");
  charts.trend.data.labels = keys.map((k) => {
    const [y, m] = k.split("-").map(Number);
    return state.year === "all" ? `${MONTHS[m - 1]} ${String(y).slice(2)}` : MONTHS[m - 1];
  });
  charts.trend.data.datasets[0].data = keys.map((k) => trendEvents.filter((e) => e.t.startsWith(k)).length);
  charts.trend.data.datasets[1].data = keys.map((k) => {
    const inMonth = trendEvents.filter((e) => e.t.startsWith(k));
    return inMonth.length ? Math.max(...inMonth.map((e) => e.m)) : null;
  });
  charts.trend.update();

  const byRegion = {};
  for (const e of filtered("region")) byRegion[e.r] = (byRegion[e.r] || 0) + 1;
  const regionRows = Object.entries(byRegion).sort((a, b) => b[1] - a[1]);
  charts.region.data.labels = regionRows.map((r) => r[0]);
  charts.region.data.datasets[0].data = regionRows.map((r) => r[1]);
  charts.region.data.datasets[0].backgroundColor = regionRows.map((r) =>
    !state.region ? COLORS.primary : r[0] === state.region ? COLORS.red : "rgba(20,80,140,0.35)");
  charts.region.update();

  const depthCounts = [0, 0, 0];
  for (const e of filtered("depth")) depthCounts[depthCategory(e.d)]++;
  charts.depth.data.datasets[0].data = depthCounts;
  charts.depth.data.datasets[0].backgroundColor = DEPTH_COLORS.map((c, i) =>
    state.depth === null || state.depth === i ? c : c + "59");
  charts.depth.update();

  const scatterData = [[], [], []];
  for (const e of events) {
    scatterData[depthCategory(e.d)].push({
      x: e.m, y: e.d, r: Math.max(2, (e.m - 4.5) * 2.6 + 2), place: e.p,
    });
  }
  scatterData.forEach((arr, i) => (charts.scatter.data.datasets[i].data = arr));
  charts.scatter.update();

  const top = [...events].sort((a, b) => b.m - a.m || a.ts - b.ts).slice(0, 10);
  const tbody = document.querySelector("#table-top tbody");
  tbody.innerHTML = top.map((e, i) => `
    <tr data-idx="${i}">
      <td class="mono">${formatDate(e.t)}</td>
      <td class="mag${e.m >= 6.5 ? " mag--strong" : ""}">M${fmtDec(e.m)}</td>
      <td class="mono">${fmt(Math.round(e.d))} km</td>
      <td>${e.r}</td>
      <td>${e.p}</td>
      <td class="mono">${formatCoord(e.lat, e.lon)}</td>
    </tr>`).join("");
  tbody.querySelectorAll("tr").forEach((row) => {
    row.addEventListener("click", () => {
      const e = top[Number(row.dataset.idx)];
      tbody.querySelectorAll("tr").forEach((r) => r.classList.remove("active"));
      row.classList.add("active");
      showDetail(e);
      document.getElementById("section-map").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

Promise.all([
  fetch("data/events.json").then((r) => r.json()),
  fetch("data/coastline.json").then((r) => r.json()),
]).then(([events, coast]) => {
  ALL = events;
  COAST = coast;
  buildCharts();
  update();

  const downloadBtn = document.getElementById("download-csv");
  downloadBtn.disabled = false;
  downloadBtn.addEventListener("click", () => downloadCsv(filtered(), "gempa-terfilter.csv"));
  document.getElementById("download-dataset").addEventListener("click", (evt) => {
    evt.preventDefault();
    downloadCsv(ALL, "dataset.csv");
  });

  document.querySelectorAll("#year-buttons button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.year = btn.dataset.year;
      state.range = null;
      playIdx = monthKeys(state.year).length - 1;
      syncScrub();
      document.querySelectorAll("#year-buttons button").forEach((b) =>
        b.classList.toggle("active", b === btn));
      update();
    });
  });

  document.getElementById("detail-close").addEventListener("click", () => {
    document.getElementById("detail-panel").hidden = true;
    charts.map.data.datasets[3].data = [];
    charts.map.update();
  });

  const trendCanvas = document.getElementById("chart-trend");
  const posX = (evt) => {
    const rect = trendCanvas.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    return clientX - rect.left;
  };
  const startDrag = (evt) => {
    if (evt.touches && evt.touches.length > 1) return;
    dragSel = { x0: posX(evt), x1: posX(evt) };
  };
  const moveDrag = (evt) => {
    if (!dragSel) return;
    dragSel.x1 = posX(evt);
    charts.trend.update("none");
  };
  const endDrag = () => {
    if (!dragSel) return;
    const { x0, x1 } = dragSel;
    dragSel = null;
    if (Math.abs(x1 - x0) < 12 || !trendKeys.length) {
      charts.trend.update("none");
      return;
    }
    const scale = charts.trend.scales.x;
    const clamp = (i) => Math.max(0, Math.min(trendKeys.length - 1, i));
    const i0 = clamp(Math.round(scale.getValueForPixel(Math.min(x0, x1))));
    const i1 = clamp(Math.round(scale.getValueForPixel(Math.max(x0, x1))));
    state.range = [trendKeys[i0], trendKeys[i1]];
    update();
  };
  trendCanvas.addEventListener("mousedown", startDrag);
  trendCanvas.addEventListener("mousemove", moveDrag);
  window.addEventListener("mouseup", endDrag);
  trendCanvas.addEventListener("touchstart", startDrag, { passive: true });
  trendCanvas.addEventListener("touchmove", moveDrag, { passive: true });
  trendCanvas.addEventListener("touchend", endDrag);

  let playTimer = null;
  let playIdx = 0;
  let playSpeed = 300;
  const playBtn = document.getElementById("play-btn");
  const playLabel = document.getElementById("play-label");
  const scrub = document.getElementById("scrub-slider");
  const scrubMonth = document.getElementById("scrub-month");
  const monthName = (key) => {
    const [y, m] = key.split("-").map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  };
  const syncScrub = () => {
    const keys = monthKeys(state.year);
    scrub.max = String(keys.length - 1);
    scrub.value = String(Math.min(playIdx, keys.length - 1));
    scrubMonth.textContent = monthName(keys[Math.min(playIdx, keys.length - 1)]);
  };
  const renderMonth = (idx) => {
    const keys = monthKeys(state.year);
    const events = filtered("range");
    const key = keys[idx];
    const upTo = events.filter((e) => e.t.slice(0, 7) <= key);
    const thisMonth = events.filter((e) => e.t.startsWith(key));
    const mapData = [[], [], []];
    for (const e of upTo) {
      const fresh = e.t.startsWith(key);
      mapData[depthCategory(e.d)].push({
        x: e.lon, y: e.lat,
        r: (1.6 + (e.m - 4.5) * 2.2) * (fresh ? 1.7 : 1),
        place: e.p, mag: e.m, depth: e.d, date: e.t, ev: e,
      });
    }
    mapData.forEach((arr, i) => (charts.map.data.datasets[i].data = arr));
    charts.map.update("none");
    playLabel.innerHTML = `<strong>${monthName(key)}</strong> · ${fmt(thisMonth.length)} kejadian bulan ini · total ${fmt(upTo.length)}`;
    scrub.value = String(idx);
    scrubMonth.textContent = monthName(key);
  };
  const stopPlayback = (resetLabel) => {
    clearInterval(playTimer);
    playTimer = null;
    playBtn.textContent = "Putar ulang waktu";
    if (resetLabel) {
      playLabel.textContent = "";
      update();
    }
  };
  const playStep = () => {
    const keys = monthKeys(state.year);
    const events = filtered("range");
    if (playIdx >= keys.length) {
      stopPlayback(false);
      playLabel.innerHTML = `Total <strong>${fmt(events.length)} kejadian</strong> sampai ${keys[keys.length - 1].slice(0, 4)}.`;
      playIdx = 0;
      return;
    }
    renderMonth(playIdx);
    playIdx++;
  };
  playBtn.addEventListener("click", () => {
    if (playTimer) {
      stopPlayback(true);
      playIdx = 0;
      syncScrub();
      return;
    }
    if (playIdx >= monthKeys(state.year).length) playIdx = 0;
    playBtn.textContent = "Berhenti";
    playStep();
    playTimer = setInterval(playStep, playSpeed);
  });
  document.querySelectorAll("#speed-buttons button").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSpeed = parseInt(btn.dataset.speed, 10);
      document.querySelectorAll("#speed-buttons button").forEach((b) =>
        b.classList.toggle("active", b === btn));
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = setInterval(playStep, playSpeed);
      }
    });
  });
  scrub.addEventListener("input", () => {
    clearInterval(playTimer);
    playTimer = null;
    playBtn.textContent = "Putar ulang waktu";
    playIdx = parseInt(scrub.value, 10);
    renderMonth(playIdx);
    playIdx++;
  });
  playIdx = monthKeys(state.year).length - 1;
  syncScrub();

  let sliderTimer;
  document.getElementById("mag-slider").addEventListener("input", (evt) => {
    state.minMag = parseFloat(evt.target.value);
    document.getElementById("mag-output").textContent = `M ≥ ${fmtDec(state.minMag)}`;
    clearTimeout(sliderTimer);
    sliderTimer = setTimeout(update, 70);
  });
}).catch(() => {
  document.getElementById("filter-readout").textContent =
    "Data gagal dimuat. Periksa koneksi lalu muat ulang halaman.";
});
