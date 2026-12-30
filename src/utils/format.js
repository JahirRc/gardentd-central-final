export const camelToLabel = (key) =>
  (key || "")
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();

export const formatStatKey = (key) => camelToLabel(key);

export const formatName = (name) => (name || "").trim();

export const capitalize = (s) => {
  const str = (s || "").toString();
  return str.charAt(0).toUpperCase() + str.slice(1);
};

export const norm = (s) => (s || "").trim().toLowerCase();

export const UNITS_KM = [[1e6, "M"], [1e3, "K"]];
export const UNITS_KMB = [[1e9, "B"], ...UNITS_KM];

export const pickUnit = (n, units = UNITS_KMB) =>
  units.find(([min]) => Math.abs(n) >= min) || [1, ""];

export const fmtNum = (n, decimals = 3) => {
  if (!n || n === "N/A" || isNaN(n)) return n;
  const v = parseFloat(n);
  if (v >= 1e3) {
    const [div, suffix] = pickUnit(v, UNITS_KM);
    return +(v / div).toFixed(decimals) + suffix;
  }
  return v.toLocaleString("en-US");
};

export const formatHP = (hp) => {
  if (hp == null) return "—";
  if (hp >= 1e3) {
    const [div, suffix] = pickUnit(hp, UNITS_KM);
    return `${(hp / div).toFixed(1)}${suffix}`;
  }
  return hp.toLocaleString();
};

export const formatDuration = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
};

export const formatPct = (v) => {
  if (v == null) return "—";
  const n = v * 100;
  const rounded = Math.round(n * 100) / 100;
  return `${v > 0 ? "+" : ""}${rounded}%`;
};

export const formatCountdown = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

export const fmtDate = (d) => {
  const dt = new Date(d);
  if (isNaN(dt)) return "N/A";
  return `${dt.getFullYear()}/${String(dt.getMonth() + 1).padStart(2, "0")}/${String(dt.getDate()).padStart(2, "0")}`;
};

export const firstDatePart = (dateStr) => (dateStr ? dateStr.split(" ")[0] : null);