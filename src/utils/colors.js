export const GRADIENT = /^(linear|radial|conic)-gradient\s*\(/i;
export const HEX = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
export const FUNC_COLOR = /^(rgb|hsl)a?\s*\(/i;

const ANGLE_RE = /^(.*?)\s*:\s*(-?\d+(?:\.\d+)?)\s*$/;
const STOP_RE = /^(.*?)(?:\s+(-?\d+(?:\.\d+)?(?:%|px)))?$/;
const DIR_RE = /^(to\s|-?\d*\.?\d+(deg|grad|rad|turn)\b|circle|ellipse|closest-|farthest-|at\s|from\s|in\s)/i;

function splitTop(s, sep) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === sep && depth === 0) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function isValidColor(c) {
  if (HEX.test(c) || FUNC_COLOR.test(c)) return true;
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function") return CSS.supports("color", c);
  return true;
}

function resolveStop(stop) {
  const t = stop.trim();
  if (!t) return "";
  const m = t.match(STOP_RE);
  const color = m[1].trim();
  return m[2] ? `${color} ${m[2]}` : color;
}

export function resolveColor(v, fallback = "") {
  const s = String(v ?? "").trim();
  if (!s) return fallback;
  if (GRADIENT.test(s)) return s;

  const parts = splitTop(s, ">");
  if (parts.length > 1) {
    let angle = 90;
    const last = parts[parts.length - 1];
    const am = last.match(ANGLE_RE);
    if (am) {
      parts[parts.length - 1] = am[1];
      angle = parseFloat(am[2]);
    }
    const stops = parts.map(resolveStop).filter(Boolean);
    if (stops.length > 1) return `linear-gradient(${angle}deg, ${stops.join(", ")})`;
  }

  return isValidColor(s) ? s : fallback;
}

export function solidColor(v, fallback = "") {
  const c = resolveColor(v, fallback);
  if (!GRADIENT.test(c)) return c;
  const inner = c.slice(c.indexOf("(") + 1, c.lastIndexOf(")"));
  const first = splitTop(inner, ",").map((p) => p.trim()).find((p) => p && !DIR_RE.test(p));
  if (!first) return fallback;
  const m = first.match(STOP_RE);
  return m ? m[1] : first;
}

export function textStyle(v, bold = false) {
  const c = resolveColor(v);
  if (!c) return { style: {}, className: "" };
  const base = bold ? { fontWeight: "bold" } : {};
  if (GRADIENT.test(c)) {
    return {
      className: "gradient-text",
      style: {
        ...base,
        background: c,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        WebkitTextFillColor: "transparent",
        color: "transparent",
      },
    };
  }
  return { style: { ...base, color: c, WebkitTextFillColor: c }, className: "" };
}

export function plainTextStyle(v, bold = false) {
  return textStyle(v, bold).style;
}

const fillLayer = (c) => (GRADIENT.test(c) ? c : `linear-gradient(${c}, ${c})`);

export function borderVars(o, inner = "#030303") {
  if (!o || !o.borderColor) return undefined;
  const color = resolveColor(o.borderColor);
  if (!color) return undefined;
  const bw = o.borderWidth === "" || o.borderWidth == null ? NaN : Number(o.borderWidth);
  const width = Number.isFinite(bw) && bw >= 0 ? { "--bd-w": `${bw}px` } : {};
  if (GRADIENT.test(color)) {
    const fill = resolveColor(inner, "#030303");
    return {
      "--bd-solid": "transparent",
      "--bd-img": color,
      "--bd-fill": fillLayer(fill),
      "--bd-hover": "transparent",
      "--bd-style": "solid",
      ...width,
    };
  }
  return { "--bd-solid": color, ...width };
}

export const hasGradientBorder = (v) => !!v && "--bd-img" in v;