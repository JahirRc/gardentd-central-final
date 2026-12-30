import { RARITIES_CONFIG, STATUS_CONFIG } from "./constants";
import { getRarityBorderCSS } from "./rarity";

export const REVIEW_YEARS = [2025, 2026];

const YEAR_COLORS = ["#f39c12", "#2ecc71", "#468cd3", "#9b59b6"];
export const getYearColor = (year) => {
  const i = REVIEW_YEARS.indexOf(year);
  return YEAR_COLORS[(i < 0 ? 0 : i) % YEAR_COLORS.length];
};

export const RANK_COLORS = ["#fbbf24", "#cbd5e1", "#cd7f32", "#468cd3"];

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

export const parseLogDate = (value) => {
  if (value == null) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === "number" && isFinite(value)) {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  const str = String(value).trim();
  if (!str) return null;
  const m = str.match(DATE_RE);
  if (m) {
    const [, y, mo, d, h = "0", mi = "0", s = "0", frac = "0", tz] = m;
    const ms = (frac + "000").slice(0, 3);
    if (tz) {
      const norm = tz.toUpperCase() === "Z" ? "Z" : tz.replace(/^([+-]\d{2}):?(\d{2})$/, "$1:$2");
      const iso = `${y}-${mo}-${d}T${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}:${String(s).padStart(2, "0")}.${ms}${norm}`;
      const dt = new Date(iso);
      return isNaN(dt.getTime()) ? null : dt;
    }
    const dt = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s, +ms));
    return isNaN(dt.getTime()) ? null : dt;
  }
  const fallback = new Date(str);
  return isNaN(fallback.getTime()) ? null : fallback;
};

export const GENERAL_ADJUSTMENT_TS = Date.UTC(2026, 6, 8, 23, 59, 59, 999);

export const isGeneralAdjustment = (value) => {
  const d = parseLogDate(value);
  if (!d) return false;
  return d.getUTCFullYear() === 2026 && d.getUTCMonth() === 6 && d.getUTCDate() === 8;
};

export const parseReviewValue = (val) => {
  if (!val || val === "N/A") return 0;
  const clean = val.toString().toUpperCase().trim().replace("+", "");
  if (clean === "O/C") return 50000;
  const mult = clean.includes("K") ? 1000 : clean.includes("M") ? 1000000 : 1;
  if (clean.includes("-")) {
    const parts = clean.split("-").map((p) => {
      const m = p.includes("K") ? 1000 : p.includes("M") ? 1000000 : 1;
      return (parseFloat(p.replace(/[^0-9.]/g, "")) || 0) * m;
    });
    return (parts[0] + (parts[1] || parts[0])) / 2;
  }
  return (parseFloat(clean.replace(/[^0-9.]/g, "")) || 0) * mult;
};

export const filterLogsByYear = (logs, year, options = {}) => {
  const { afterAdjustment = false } = options;
  const list = Array.isArray(logs) ? logs : [];
  const entries = [];
  for (let i = 0; i < list.length; i++) {
    const log = list[i];
    const date = parseLogDate(log?.timestamp);
    if (!date) continue;
    const ts = date.getTime();
    if (date.getFullYear() !== year) continue;
    if (afterAdjustment && year === 2026 && ts <= GENERAL_ADJUSTMENT_TS) continue;
    entries.push({ log, ts, i });
  }
  entries.sort((a, b) => a.ts - b.ts || a.i - b.i);
  return entries.map((e) => e.log);
};

export const buildMarketData = (logs = []) => {
  const market = {};
  for (let i = 0; i < logs.length; i++) {
    const log = logs[i];
    const name = log.updatedData?.texts || log.previousData?.texts;
    if (!name) continue;
    const date = parseLogDate(log.timestamp);
    if (!date) continue;
    (market[name] ||= []).push({
      x: date.getTime(),
      y: parseReviewValue(log.updatedData?.values),
      label: log.updatedData?.values || "N/A",
      status: log.updatedData?.status || "STABLE",
      demand: log.updatedData?.demands || "N/A",
    });
  }
  return market;
};

export const buildReviewReports = (marketData = {}) => {
  const reports = [];
  Object.keys(marketData).forEach((unit) => {
    const history = marketData[unit];
    const real = history.filter((h) => h.y > 0);
    if (real.length < 1) return;
    const first = real[0];
    const last = real[real.length - 1];
    const changePct = real.length > 1 ? ((last.y - first.y) / first.y) * 100 : 0;
    let minVal = first.y;
    let minLabel = first.label;
    real.forEach((v) => {
      if (v.y < minVal) { minVal = v.y; minLabel = v.label; }
    });
    const bouncePct = minVal > 0 ? ((last.y - minVal) / minVal) * 100 : 0;
    reports.push({
      name: unit,
      change: isFinite(changePct) ? changePct : 0,
      net: last.y - first.y,
      logsTotal: history.length,
      recovery: isFinite(bouncePct) ? bouncePct : 0,
      start: first.label,
      end: last.label,
      low: minLabel,
    });
  });
  return reports;
};

export const formatRawChange = (val) => {
  const abs = Math.abs(val);
  const res = abs >= 1000000 ? (abs / 1000000).toFixed(1) + "M" : abs >= 1000 ? (abs / 1000).toFixed(1) + "K" : abs;
  return (val >= 0 ? "+" : "-") + res;
};

const pathStartEnd = (r) => `${r.start} ➔ ${r.end}`;
const pctText = (r) => `${r.change.toFixed(1)}%`;
const toneByChange = (r) => (r.change >= 0 ? "up" : "down");
const toneByNet = (r) => (r.net >= 0 ? "up" : "down");

export const REVIEW_TABS = [
  {
    id: "growth", label: "GROWTH %", title: "HIGHEST GROWTH %", accent: "#2ecc71",
    desc: "Units with the largest gains since first recorded value.",
    col: "%", sort: (a, b) => b.change - a.change,
    value: pctText, tone: toneByChange, topPath: pathStartEnd, rowPath: pathStartEnd,
  },
  {
    id: "loss", label: "LOSS %", title: "HIGHEST LOSS %", accent: "#e74c3c",
    desc: "Units that suffered the biggest value drops since first recorded value.",
    col: "%", sort: (a, b) => a.change - b.change,
    value: pctText, tone: toneByChange, topPath: pathStartEnd, rowPath: pathStartEnd,
  },
  {
    id: "profit-net", label: "NET PROFIT", title: "TOP NET PROFIT", accent: "#f1c40f",
    desc: "Raw value increase since first recorded value.",
    col: "RAW", sort: (a, b) => b.net - a.net,
    value: (r) => formatRawChange(r.net), tone: toneByNet, topPath: pathStartEnd, rowPath: pathStartEnd,
  },
  {
    id: "loss-net", label: "NET LOSS", title: "TOP NET LOSS", accent: "#e67e22",
    desc: "Raw value lost in market value since first recorded value.",
    col: "RAW", sort: (a, b) => a.net - b.net,
    value: (r) => formatRawChange(r.net), tone: toneByNet, topPath: pathStartEnd, rowPath: pathStartEnd,
  },
  {
    id: "activity", label: "ACTIVITY", title: "LOG ACTIVITY", accent: "#3498db",
    desc: "Total log count. Monitoring frequency per unit.",
    col: "LOGS", sort: (a, b) => b.logsTotal - a.logsTotal,
    value: (r) => r.logsTotal, tone: () => "",
    topPath: () => "TOTAL LOG ENTRIES", rowPath: () => "FULL RECORD",
  },
  {
    id: "recovery", label: "RECOVERY", title: "THE COMEBACK", accent: "#9b59b6",
    desc: "Bounce percentage from the lowest value to current.",
    col: "BOUNCE", sort: (a, b) => b.recovery - a.recovery,
    value: (r) => `${r.recovery.toFixed(1)}%`, tone: () => "up",
    topPath: (r) => `LOW: ${r.low} ➔ NOW: ${r.end}`, rowPath: (r) => `${r.low} ➔ ${r.end}`,
  },
];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const formatShortDate = (ts) => {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]}`;
};

export const formatAxisValue = (v) => {
  const abs = Math.abs(v);
  if (abs >= 1000000) return `${+(v / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `${+(v / 1000).toFixed(1)}K`;
  return `${+v.toFixed(2)}`;
};

const niceStep = (raw) => {
  if (!(raw > 0)) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const frac = raw / pow;
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return nice * pow;
};

export const buildYAxis = (values) => {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (lo === hi) {
    const pad = Math.abs(lo) * 0.2 || 1;
    lo -= pad;
    hi += pad;
  }
  const step = niceStep((hi - lo) / 4);
  const yMin = Math.floor(lo / step) * step;
  const yMax = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = yMin, n = 0; v <= yMax + step * 0.001 && n < 20; v += step, n++) {
    ticks.push(Math.round(v * 1e6) / 1e6);
  }
  return { yMin, yMax, ticks };
};

const FALLBACK_COLOR = "#ffffff";

const normName = (s) => String(s || "").toLowerCase().trim();
const normKey = (s) => String(s || "").trim().replace(/\s+/g, " ").toUpperCase();
const normRarityKey = (r) => String(r || "").toLowerCase().replace(/[\s_-]+/g, "");

const RARITY_LOOKUP = Object.keys(RARITIES_CONFIG).reduce((acc, key) => {
  acc[normRarityKey(key)] = RARITIES_CONFIG[key];
  return acc;
}, {});

const STATUS_LOOKUP = Object.keys(STATUS_CONFIG).reduce((acc, key) => {
  acc[normKey(key)] = key;
  return acc;
}, {});

export const getStatusColor = (state) => STATUS_CONFIG[STATUS_LOOKUP[normKey(state)]]?.color || "#ffffff";

export const formatRarity = (r) => String(r || "").replace(/[-_]+/g, " ").toUpperCase();

export const buildReviewUnits = (data) => {
  const list = Array.isArray(data) ? data : Object.values(data || {});
  const map = {};
  list.forEach((d) => {
    if (!d?.texts) return;
    const rarity = (d.rarity || "").toUpperCase();
    map[normName(d.texts)] = {
      unitKey: d.unitKey,
      texts: d.texts,
      image: d.image,
      rarity,
      secondaryRarity: null,
      color: RARITY_LOOKUP[normRarityKey(rarity)]?.gradient || FALLBACK_COLOR,
      specialBorder: null,
    };
  });
  return map;
};

export const findReviewUnit = (units, name) => (units && units[normName(name)]) || null;

export const getUnitBorder = (unit, fill = "#0a0a0a") => {
  if (unit.specialBorder) {
    return {
      background: unit.specialBorder,
      backgroundOrigin: "border-box",
      backgroundClip: "padding-box, border-box",
    };
  }
  return { background: getRarityBorderCSS(unit, false, fill) };
};