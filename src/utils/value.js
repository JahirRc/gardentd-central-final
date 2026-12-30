import { useState, useRef, useCallback } from "react";
import { pickUnit } from "./format";

const MULTIPLIERS = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
const LOG_FIELDS = ["values", "demands", "status"];

const parseAmount = (str) => {
  const c = String(str ?? "").toUpperCase().replace(/,|\+/g, "").trim();
  const match = c.match(/^([\d.]+)([KMBT]?)$/);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  return Number.isFinite(num) ? num * (MULTIPLIERS[match[2]] || 1) : 0;
};

export const isSpecialTradeValue = (val) => {
  if (val === null || val === undefined) return false;
  const s = String(val).toUpperCase().trim();
  const firstPart = s.split("-")[0].trim();
  return firstPart === "O/C" || firstPart === "N/A" || s.includes("O/C") || s.includes("N/A");
};

export const hasPlusTradeValue = (val) => {
  return typeof val === "string" && val.includes("+");
};

export const parseValue = (val) => {
  const cleanVal = String(val ?? "").toUpperCase().replace(/,/g, "").trim();
  const isPlus = cleanVal.includes("+");
  const baseVal = cleanVal.replace(/\+/g, "").trim();
  if (baseVal === "O/C" || baseVal === "N/A") {
    return { min: baseVal, max: baseVal, isPlus: false };
  }
  if (baseVal.includes("-")) {
    const [part1, part2] = baseVal.split("-");
    const v1 = parseValue(part1);
    const v2 = parseValue(part2);
    return {
      min: typeof v1.min === "number" ? v1.min : "O/C",
      max: typeof v2.max === "number" ? v2.max : "O/C",
      isPlus: isPlus || v1.isPlus || v2.isPlus,
    };
  }
  const num = parseAmount(baseVal);
  return { min: num, max: num, isPlus };
};

export const parseValueNumeric = (val) => {
  if (!val || val === "N/A") return 0;
  const s = String(val).toUpperCase().trim();
  if (s === "O/C") return 999_999_999;
  const firstPart = s.split("-")[0].trim();
  if (firstPart === "O/C" || firstPart === "N/A") return 0;
  return parseAmount(firstPart);
};

export const formatValue = (value, isPlus = false) => {
  if (["O/C", "N/A"].includes(value)) return value;
  let num = Number(value);
  if (isNaN(num)) return String(value);
  const [div, suffix] = pickUnit(num);
  num /= div;
  const precision = suffix === "K" ? 2 : 1;
  const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(precision);
  return formatted.replace(/\.0+$/, "").replace(/\.$/, "") + suffix + (isPlus ? "+" : "");
};

export const calculateTradeSide = (units = []) => {
  let totalValue = 0;
  let totalDemand = 0;
  let totalQty = 0;
  let hasSpecial = false;
  let hasPlus = false;

  units.forEach((unit) => {
    if (!unit || unit.isLookingFor) return;
    const qty = Number(unit.quantity) || 1;
    const rawVal = unit.value;
    const special = typeof unit.isSpecial === "boolean" ? unit.isSpecial : isSpecialTradeValue(rawVal);
    const plus = typeof unit.isPlus === "boolean" ? unit.isPlus : hasPlusTradeValue(rawVal);
    const numericVal = typeof unit.numericValue === "number" ? unit.numericValue : parseValueNumeric(rawVal);
    const numericDem = typeof unit.numericDemand === "number" ? unit.numericDemand : (parseFloat(unit.demand) || 0);

    if (special) hasSpecial = true;
    if (plus) hasPlus = true;

    totalValue += numericVal * qty;
    totalDemand += numericDem * qty;
    totalQty += qty;
  });

  return {
    totalValue,
    avgDemand: totalQty > 0 ? totalDemand / totalQty : 0,
    hasSpecial,
    hasPlus,
    hasUnits: totalQty > 0,
  };
};

export const formatTradeSideTotal = (side) => {
  if (side.hasSpecial) return "TOTAL VALUE: O/C OR N/A";
  if (!side.hasUnits) return "TOTAL VALUE: 0";
  return `TOTAL VALUE: ${formatValue(side.totalValue, side.hasPlus)}`;
};

export const evaluateTradeResult = (leftUnits = [], rightUnits = []) => {
  const left = calculateTradeSide(leftUnits);
  const right = calculateTradeSide(rightUnits);

  if (left.hasSpecial || right.hasSpecial) {
    return { text: "CANNOT CALCULATE (O/C or N/A)", tone: "warning" };
  }
  if (!left.hasUnits && !right.hasUnits) {
    return { text: "WAITING", tone: "waiting" };
  }

  const diff = right.totalValue - left.totalValue;
  const hp = left.hasPlus || right.hasPlus;

  if (diff > 0) return { text: `WIN! +${formatValue(diff, hp)}`, tone: "win" };
  if (diff < 0) return { text: `LOSE! -${formatValue(Math.abs(diff), hp)}`, tone: "lose" };
  return { text: "FAIR TRADE", tone: "fair" };
};

export const readLocalStorage = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const writeLocalStorage = (key, value) => {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

export const formatValueRange = (val) => {
  const p = parseValue(val);
  if (typeof p.min === "string") return p.min;
  if (p.min === p.max) return formatValue(p.min, p.isPlus);
  return `${formatValue(p.min)} - ${formatValue(p.max)}${p.isPlus ? "+" : ""}`;
};

export const parseDate = (dateString) => {
  if (!dateString) return null;
  const fixed = String(dateString).replace(" ", "T");
  const d = new Date(fixed.endsWith("Z") ? fixed : fixed + "Z");
  return isNaN(d.getTime()) ? null : d;
};

export const getDateOnlyString = (date) => (date ? date.toISOString().slice(0, 10) : null);

export const getLocalDateString = (date) => {
  if (!date) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const toLocalDay = (dateString) => {
  if (!dateString) return null;
  const str = String(dateString).trim();
  if (!/[T ]\d{2}:\d{2}/.test(str)) return str.split(/[T ]/)[0] || null;
  return getLocalDateString(parseDate(str)) ?? str.split(/[T ]/)[0];
};

export const LIST_UPDATE_GAP_MS = 12 * 60 * 60 * 1000;

const getEditedTs = (u) => parseDate(u?.lastUpdate ?? u?.edited_date)?.getTime() ?? null;

export const getLatestUnitDates = (units = []) => {
  let latestAdded = null;
  let latestEdited = null;
  const editedTimes = [];
  for (const u of units) {
    const added = getDateOnlyString(parseDate(u?.addedDate ?? u?.added_date));
    const edited = toLocalDay(u?.lastUpdate ?? u?.edited_date);
    if (added && (!latestAdded || added > latestAdded)) latestAdded = added;
    if (edited && (!latestEdited || edited > latestEdited)) latestEdited = edited;
    const ts = getEditedTs(u);
    if (ts !== null) editedTimes.push(ts);
  }

  let editedSince = null;
  if (editedTimes.length) {
    editedTimes.sort((a, b) => b - a);
    editedSince = editedTimes[0];
    for (let i = 1; i < editedTimes.length; i++) {
      if (editedSince - editedTimes[i] > LIST_UPDATE_GAP_MS) break;
      editedSince = editedTimes[i];
    }
  }
  return { latestAdded, latestEdited, editedSince };
};

export const getUnitTags = (unit, { latestAdded, editedSince } = {}) => {
  const editedTs = getEditedTs(unit);
  return {
    isNewUnit: !!latestAdded && getDateOnlyString(parseDate(unit?.addedDate ?? unit?.added_date)) === latestAdded,
    isLastListUpdate: editedSince != null && editedTs !== null && editedTs >= editedSince,
  };
};

export const parseValueForSort = (val) => {
  const str = String(val ?? "").trim();
  if (!str || str.toLowerCase() === "n/a") return 0;
  const isOC = str.toLowerCase().includes("o/c");
  const clean = str.toLowerCase()
    .replace(/,/g, "")
    .replace(/\(o\/c\)/g, "")
    .replace(/->/g, "-")
    .replace(/\+/g, "")
    .trim();
  const toNum = (part) => {
    const m = String(part).trim().match(/^([\d.]+)\s*([kmbt]?)/);
    return m ? parseFloat(m[1]) * (MULTIPLIERS[m[2].toUpperCase()] || 1) : NaN;
  };
  let num;
  if (clean.includes("-")) {
    const parts = clean.split("-");
    num = (toNum(parts[0]) + toNum(parts[1])) / 2;
  } else {
    num = toNum(clean);
  }
  const safe = Number.isNaN(num) ? 0 : num;
  return isOC ? 1_000_000_000 + safe : safe;
};

export const parseDemandForSort = (val) => {
  const s = String(val ?? "").trim().toLowerCase();
  if (!s || s === "n/a" || s === "o/c") return 0;
  const clean = s.replace(/,/g, "");
  let n;
  if (clean.includes("-")) {
    const parts = clean.split("-");
    n = (parseFloat(parts[0]) + parseFloat(parts[1])) / 2;
  } else {
    n = parseFloat(clean);
  }
  return Number.isFinite(n) ? n : 0;
};

export const parseChartValue = (v) => {
  if (!v) return null;
  let s = v.toString().toUpperCase().trim().replace(/\(O\/C\)/g, "").trim().replace(/\s*->\s*/g, "-");
  if (!s || s === "N/A" || s === "O/C" || s === "-") return null;
  s = s.replace(/,|\s/g, "");
  const parseOne = (x) => {
    x = x.replace(/\+/g, "").trim();
    return parseFloat(x) * (MULTIPLIERS[x.slice(-1)] || 1);
  };
  if (s.includes("-")) {
    const parts = s.split("-");
    if (parts.length >= 2) {
      const a = parseOne(parts[0]);
      const b = parseOne(parts[parts.length - 1]);
      if (!isNaN(a) && !isNaN(b)) return (a + b) / 2;
    }
  }
  const val = parseOne(s);
  return isNaN(val) ? null : val;
};

export const buildChartData = (logs = [], metric = "value", range = "1m", now = new Date()) => {
  const cutoff = new Date(now);
  if (range === "1m") cutoff.setDate(now.getDate() - 30);
  else if (range === "3m") cutoff.setDate(now.getDate() - 90);
  else cutoff.setFullYear(now.getFullYear() - 1);

  const field = metric === "value" ? "values" : "demands";
  const fieldLogs = logs.filter((l) =>
    l.data.previousData?.[field] !== undefined || l.data.updatedData?.[field] !== undefined
  );
  if (fieldLogs.length === 0) return [];

  const points = [];
  fieldLogs.forEach((l, i) => {
    const nextRaw = l.data.updatedData?.[field];
    const nextVal = parseChartValue(nextRaw);
    if (nextVal !== null) {
      points.push({ date: new Date(l.data.timestamp), val: nextVal, raw: nextRaw, isCurrent: i === 0 });
    }
  });

  const oldest = fieldLogs[fieldLogs.length - 1];
  const prevRaw = oldest.data.previousData?.[field];
  const prevVal = parseChartValue(prevRaw);
  if (prevVal !== null) {
    const ts = new Date(oldest.data.timestamp);
    ts.setSeconds(ts.getSeconds() - 1);
    points.push({ date: ts, val: prevVal, raw: prevRaw, isCurrent: false });
  }

  points.sort((a, b) => a.date - b.date);
  return points.filter((p) => p.isCurrent || p.date >= cutoff);
};

export const posNum = (v, fallback) => (typeof v === "number" && v > 0 ? v : fallback);
export const numOr = (v, fallback) => (typeof v === "number" ? v : fallback);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

const WIKI_BASE_URL = "https://gtd.fandom.com/wiki/";

export const getUnitWikiUrl = (unit) => {
  const name = String(unit?.texts || unit?.name || "").trim();
  if (!name || String(unit?.rarity || "").toLowerCase() === "item") return null;
  return WIKI_BASE_URL + encodeURIComponent(name.replace(/\s+/g, "_"));
};

export const LOOKING_FOR_ITEMS = [
  { id: "lf-add", type: "adds", text: "ADDS", emoji: ":Adds:" },
  { id: "lf-hugeadds", type: "hugeadds", text: "HUGE ADDS", emoji: ":HugeAdds:" },
  { id: "lf-tinyadds", type: "tinyadds", text: "TINY ADDS", emoji: ":TinyAdds:" },
  { id: "lf-lf", type: "lf", text: "LF", emoji: ":LF:" },
  { id: "lf-bulk", type: "bulk", text: "BULK", emoji: ":BULK:" },
  { id: "lf-question", type: "question", text: "?", emoji: ":question:" },
];

const DIGIT_EMOJI = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const VARIANTS = ["Gold", "Silver", "Bronze", "Glass"];
const VARIANT_RE = new RegExp(`^(${VARIANTS.join("|")})\\s+|\\s+\\(?(${VARIANTS.join("|")})\\)?$`, "i");
const TRADING_EMOJI = ":Trading:";

const toEmojiName = (name) => String(name).replace(/[^\w\s-]/g, "").trim().replace(/[\s-]+/g, "_");

const splitVariant = (unit) => {
  const rawName = String(unit.name || "");
  let variant = unit.variant ? String(unit.variant) : null;
  let baseName = rawName;
  const m = rawName.match(VARIANT_RE);
  if (m) {
    variant = variant || m[1] || m[2];
    baseName = rawName.replace(VARIANT_RE, "");
  }
  const found = variant && VARIANTS.find((x) => x.toLowerCase() === variant.toLowerCase());
  return { variant: found || null, baseName };
};

const quantityToEmoji = (qty) =>
  String(Math.floor(Number(qty)) || 1)
    .split("")
    .map((ch) => (DIGIT_EMOJI[ch] ? `:${DIGIT_EMOJI[ch]}:` : ch))
    .join(" ");

const lookingForEntry = (def) => ({
  unitId: def.id,
  id: def.id,
  isLookingFor: true,
  lfType: def.type,
  text: def.text,
  name: def.text,
});

const pushLookingFor = (entries, def) => {
  if (!entries.find((e) => e.isLookingFor && e.id === def.id)) entries.push(lookingForEntry(def));
};

export const formatTradeText = (leftUnits = [], rightUnits = [], mode = "text") => {
  if (mode === "discord") {
    const fmt = (units) =>
      units
        .map((u) => {
          if (u.isLookingFor) {
            const def = LOOKING_FOR_ITEMS.find((it) => it.id === u.id);
            return def ? def.emoji : u.text;
          }
          const { variant, baseName } = splitVariant(u);
          return [quantityToEmoji(u.quantity), variant && `:${variant}_Icon:`, `:${toEmojiName(baseName)}:`]
            .filter(Boolean)
            .join(" ");
        })
        .join(" ");
    return `${fmt(leftUnits)} ${TRADING_EMOJI} ${fmt(rightUnits)}`.trim();
  }
  const fmt = (units) => {
    if (units.length === 0) return "None";
    return units
      .map((u) => (u.isLookingFor ? u.text : `x${formatValue(u.quantity) || "1"} ${u.name}`))
      .join("\n");
  };
  return `Trading:\n${fmt(leftUnits)}\n\nLooking for:\n${fmt(rightUnits)}`;
};

const parsePlainSide = (part, { units, makeEntry }) => {
  const byName = new Map(units.map((u) => [u.name.toLowerCase(), u]));
  const entries = [];
  part
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      if (/^none$/i.test(line)) return;
      const lf = LOOKING_FOR_ITEMS.find((it) => it.text.toLowerCase() === line.toLowerCase());
      if (lf) {
        pushLookingFor(entries, lf);
        return;
      }
      const qm = line.match(/^x(\S+)\s+(.+)$/i);
      if (!qm) return;
      const qty = parseValueNumeric(qm[1]) > 0 ? parseValueNumeric(qm[1]) : parseInt(qm[1], 10) || 1;
      const unit = byName.get(qm[2].trim().toLowerCase());
      if (unit) entries.push(makeEntry(unit, qty));
    });
  return entries;
};

const parseDiscordSide = (part, { units, makeEntry }) => {
  const fullIndex = new Map();
  const baseIndex = new Map();
  units.forEach((u) => {
    fullIndex.set(toEmojiName(u.name).toLowerCase(), u);
    baseIndex.set(toEmojiName(splitVariant(u).baseName).toLowerCase(), u);
  });

  const findUnit = (key, variant) => {
    const k = key.toLowerCase();
    if (variant) {
      const v = variant.toLowerCase();
      const hit = fullIndex.get(`${v}_${k}`) || fullIndex.get(`${k}_${v}`);
      if (hit) return hit;
    }
    return fullIndex.get(k) || baseIndex.get(k);
  };

  const entries = [];
  let digits = "";
  let variant = null;
  (part.match(/:[A-Za-z0-9_]+:/g) || []).forEach((token) => {
    const name = token.slice(1, -1);
    const lower = name.toLowerCase();

    const digit = DIGIT_EMOJI.indexOf(lower);
    if (digit !== -1) {
      digits += digit;
      return;
    }

    const lf = LOOKING_FOR_ITEMS.find((it) => it.emoji.toLowerCase() === token.toLowerCase());
    if (lf) {
      pushLookingFor(entries, lf);
      digits = "";
      variant = null;
      return;
    }

    const variantHit = VARIANTS.find((x) => `${x}_icon`.toLowerCase() === lower);
    if (variantHit) {
      variant = variantHit;
      return;
    }

    const unit = findUnit(name, variant);
    if (unit) entries.push(makeEntry(unit, parseInt(digits, 10) || 1));
    digits = "";
    variant = null;
  });
  return entries;
};

export const parseTradeText = (text, ctx) => {
  if (!text || typeof text !== "string" || !ctx || typeof ctx.makeEntry !== "function") return null;
  const context = { units: ctx.units || [], makeEntry: ctx.makeEntry };

  const discordIdx = text.search(/:trading:/i);
  if (discordIdx !== -1) {
    return {
      leftUnits: parseDiscordSide(text.slice(0, discordIdx), context),
      rightUnits: parseDiscordSide(text.slice(discordIdx + TRADING_EMOJI.length), context),
    };
  }

  const idx = text.search(/looking for:/i);
  if (idx === -1) return null;
  return {
    leftUnits: parsePlainSide(text.slice(0, idx).replace(/trading:/i, ""), context),
    rightUnits: parsePlainSide(text.slice(idx).replace(/looking for:/i, ""), context),
  };
};

const OFFER_PARAM = "o";
const OFFER_MAX_LEN = 2000;
const OFFER_MAX_ITEMS = 60;
const ID_BITS = 22;
const LEGACY_LF_TYPES = ["add", "upgrade", "downgrade"];
const LF_TYPES = ["add", "hugeadds", "tinyadds", "lf", "bulk", "question"];
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const idHash = (str) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> (32 - ID_BITS);
};

const createWriter = () => {
  const bits = [];
  return {
    write(value, n) {
      for (let i = n - 1; i >= 0; i--) bits.push(Math.floor(value / 2 ** i) % 2);
    },
    toString() {
      let out = "";
      for (let i = 0; i < bits.length; i += 6) {
        let v = 0;
        for (let j = 0; j < 6; j++) v = v * 2 + (bits[i + j] || 0);
        out += B64[v];
      }
      return out;
    },
  };
};

const createReader = (str) => {
  const bits = [];
  for (const ch of str) {
    const v = B64.indexOf(ch);
    if (v < 0) throw new Error("invalid character");
    for (let i = 5; i >= 0; i--) bits.push((v >> i) & 1);
  }
  let pos = 0;
  return {
    read(n) {
      if (pos + n > bits.length) throw new Error("unexpected end");
      let v = 0;
      for (let i = 0; i < n; i++) v = v * 2 + bits[pos++];
      return v;
    },
  };
};

const isEncodable = (u) => !u.lf || LF_TYPES.includes(String(u.id).replace(/^lf-/, ""));

const writeOfferItem = (w, u) => {
  if (u.lf) {
    w.write(2, 2);
    w.write(LF_TYPES.indexOf(String(u.id).replace(/^lf-/, "")), 3);
    return;
  }
  w.write(0, 2);
  w.write(idHash(u.id), ID_BITS);
  w.write(0, 1);
  const qty = clamp(Math.round(Number(u.qty) || 1), 1, 2 ** 31 - 1);
  if (qty !== 1) {
    const n = qty.toString(2).length;
    w.write(1, 1);
    w.write(n, 5);
    w.write(qty, n);
  } else {
    w.write(0, 1);
  }
  w.write(0, 1);
};

const encodeOffer = (left, right) => {
  const l = left.filter(isEncodable).slice(0, OFFER_MAX_ITEMS);
  const r = right.filter(isEncodable).slice(0, OFFER_MAX_ITEMS);
  const w = createWriter();
  w.write(l.length, 6);
  w.write(r.length, 6);
  [...l, ...r].forEach((u) => writeOfferItem(w, u));
  return w.toString();
};

const decodeOffer = (code, ids = []) => {
  if (!code || code.length > OFFER_MAX_LEN) return null;
  try {
    const idMap = new Map();
    ids.forEach((id) => {
      const h = idHash(id);
      if (!idMap.has(h)) idMap.set(h, id);
    });
    const rd = createReader(code);
    const nl = rd.read(6);
    const nr = rd.read(6);
    if (nl > OFFER_MAX_ITEMS || nr > OFFER_MAX_ITEMS) return null;
    const readItem = () => {
      const kind = rd.read(2);
      if (kind === 1) {
        const t = LEGACY_LF_TYPES[rd.read(2)];
        return t ? { lf: true, id: "lf-" + t } : null;
      }
      if (kind === 2) {
        const t = LF_TYPES[rd.read(3)];
        return t ? { lf: true, id: "lf-" + t } : null;
      }
      if (kind !== 0) throw new Error("invalid item");
      const id = idMap.get(rd.read(ID_BITS));
      if (rd.read(1)) throw new Error("unsupported flag");
      let qty = 1;
      if (rd.read(1)) {
        const n = rd.read(5);
        qty = n ? rd.read(n) : 1;
      }
      rd.read(1);
      return id ? { id, qty: qty > 0 ? qty : 1 } : null;
    };
    const readSide = (n) => Array.from({ length: n }, () => readItem()).filter(Boolean);
    const left = readSide(nl);
    const right = readSide(nr);
    return left.length || right.length ? { left, right } : null;
  } catch {
    return null;
  }
};

const buildOfferUrl = (left, right) => {
  if (typeof window === "undefined" || (!left.length && !right.length)) return null;
  const { origin, pathname } = window.location;
  return `${origin}${pathname}?${OFFER_PARAM}=${encodeOffer(left, right)}`;
};

export const readOfferFromUrl = (ids) => {
  if (typeof window === "undefined") return null;
  const m = window.location.search.match(new RegExp(`[?&]${OFFER_PARAM}=([^&#]*)`));
  return m ? decodeOffer(m[1], ids) : null;
};

export const clearOfferFromUrl = () => {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete(OFFER_PARAM);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  } catch {}
};

export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
};

export const copyOfferLink = async (left, right) => {
  const url = buildOfferUrl(left, right);
  return url ? copyToClipboard(url) : false;
};

const TRANSPARENT_PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const swapDriveImagesForAltText = (root) => {
  const restores = [];
  root.querySelectorAll("img").forEach((img) => {
    const src = img.currentSrc || img.src || "";
    if (!src.includes("drive.google.com")) return;
    const parent = img.parentElement;
    if (!parent) return;
    const prevPosition = parent.style.position;
    const prevSrc = img.src;
    const prevOnError = img.onerror;
    if (window.getComputedStyle(parent).position === "static") parent.style.position = "relative";
    img.onerror = null;
    img.src = TRANSPARENT_PIXEL;
    const boxSize = Math.min(img.offsetWidth, img.offsetHeight) || 60;
    const fontSize = Math.max(7, Math.min(15, boxSize * 0.14));
    const label = document.createElement("div");
    label.textContent = img.alt || "";
    Object.assign(label.style, {
      position: "absolute", inset: "0", zIndex: "1",
      display: "flex", alignItems: "center", justifyContent: "center",
      textAlign: "center", padding: "6%", fontSize: `${fontSize}px`,
      lineHeight: "1.2", color: "#fff", background: "#000",
      overflow: "hidden", wordBreak: "break-word", pointerEvents: "none",
    });
    parent.insertBefore(label, img.nextSibling);
    restores.push(() => {
      label.remove();
      img.src = prevSrc;
      img.onerror = prevOnError;
      parent.style.position = prevPosition;
    });
  });
  return () => restores.forEach((fn) => fn());
};

const FALLBACK_BG = "#050505";
const isTransparent = (c) => !c || c === "transparent" || /rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c);

const urlToDataUrl = async (url) => {
  const res = await fetch(url, { mode: "cors", cache: "force-cache" });
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const inlineCssUrls = async (cssValue) => {
  const matches = [...cssValue.matchAll(/url\((['"]?)(.*?)\1\)/g)];
  let out = cssValue;
  for (const m of matches) {
    if (m[2].startsWith("data:")) continue;
    try {
      const dataUrl = await urlToDataUrl(m[2]);
      out = out.replace(m[0], `url("${dataUrl}")`);
    } catch {
    }
  }
  return out;
};

const sizeToPx = (size, el) => {
  if (!size || size.includes(",")) return size;
  const root = document.documentElement;
  const isRoot = el === document.body || el === root;
  const w = isRoot ? root.clientWidth : el.clientWidth;
  const h = isRoot ? Math.max(root.scrollHeight, root.clientHeight) : el.clientHeight;
  return size
    .split(" ")
    .map((t, i) => (t.endsWith("%") ? `${(parseFloat(t) / 100) * (i === 0 ? w : h)}px` : t))
    .join(" ");
};

const resolvePageBackground = async (node) => {
  let color = null;
  let layer = null;
  for (let el = node; el && el.nodeType === 1; el = el.parentElement) {
    const sources = [
      window.getComputedStyle(el, "::before"),
      window.getComputedStyle(el, "::after"),
      window.getComputedStyle(el),
    ];
    for (const cs of sources) {
      if (cs.content === "none" && cs !== sources[2]) continue;
      if (!color && !isTransparent(cs.backgroundColor)) color = cs.backgroundColor;
      if (!layer && cs.backgroundImage && cs.backgroundImage !== "none") {
        layer = {
          image: cs.backgroundImage,
          size: sizeToPx(cs.backgroundSize, el),
          position: cs.backgroundPosition,
          repeat: cs.backgroundRepeat,
          blend: cs.backgroundBlendMode,
        };
      }
    }
    if (color && layer) break;
  }
  const style = {};
  if (layer) {
    style.backgroundImage = await inlineCssUrls(layer.image);
    style.backgroundSize = layer.size;
    style.backgroundPosition = layer.position;
    style.backgroundRepeat = layer.repeat;
    style.backgroundBlendMode = layer.blend;
    style.backgroundAttachment = "scroll";
  }
  console.debug("[screenshot] fondo detectado:", { color, ...style, backgroundImage: style.backgroundImage?.slice(0, 80) });
  return { color: color || FALLBACK_BG, style };
};

export const captureNodeAsWebp = async (node, filename) => {
  if (!node) return false;
  const restoreImages = swapDriveImagesForAltText(node);
  try {
    const bg = await resolvePageBackground(node);
    const options = {
      backgroundColor: bg.color,
      style: bg.style,
      pixelRatio: 2,
    };
    try { await window.htmlToImage.toPng(node, options); } catch { }
    const dataUrl = await window.htmlToImage.toPng(node, options);
    const img = new Image();
    img.src = dataUrl;
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; });
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/webp", 0.9);
    link.click();
    return true;
  } catch (err) {
    console.error("Screenshot failed:", err);
    return false;
  } finally {
    restoreImages();
  }
};

export const useScreenshot = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const bothSidesRef = useRef(null);

  const take = useCallback(async (target) => {
    const node = target === "left" ? document.getElementById("left")
      : target === "right" ? document.getElementById("right")
      : bothSidesRef.current;
    if (!node) return;
    setMenuOpen(false);
    setBusy(true);
    try { await captureNodeAsWebp(node, `fnaftd2-trade-${target}-${Date.now()}.webp`); }
    finally { setBusy(false); }
  }, []);

  return { menuOpen, setMenuOpen, busy, bothSidesRef, take };
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const latestDateGroup = (units, field) => {
  let latest = null;
  units.forEach((u) => {
    const d = u[field];
    if (DATE_RE.test(d || "") && (!latest || d > latest)) latest = d;
  });
  return { date: latest, units: latest ? units.filter((u) => u[field] === latest) : [] };
};

export const RECENT_CATEGORIES = [["units", "Units"], ["items", "Items"]];

const unitCategory = (u) => (u.rarity === "cosmetic" ? "cosmetics" : u.rarity === "item" ? "items" : "units");

export const filterByCategory = (list, key, getUnit = (x) => x) => list.filter((x) => unitCategory(getUnit(x)) === key);

const GARDEN_TD_LOGS_URL = "./gardentd_logs.json";

export const formatLogTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return String(timestamp || "");
  return date.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
};

export const extractLogChanges = (entry) => {
  const prev = entry?.previousData || {};
  const next = entry?.updatedData || {};
  const changes = [];

  for (const field of LOG_FIELDS) {
    const oldVal = prev[field] ?? "N/A";
    const newVal = next[field] ?? "N/A";
    if (String(oldVal) !== String(newVal)) {
      changes.push({
        field,
        oldValue: String(oldVal),
        newValue: String(newVal),
      });
    }
  }

  return changes;
};

export const normalizeGardenTdLogs = (rawLogs = [], unitName = "") => {
  const normalizedTarget = String(unitName || "").trim().toLowerCase();

  return (Array.isArray(rawLogs) ? rawLogs : [])
    .filter((entry) => {
      if (!normalizedTarget) return true;
      const prevName = String(entry?.previousData?.texts ?? "").trim().toLowerCase();
      const nextName = String(entry?.updatedData?.texts ?? "").trim().toLowerCase();
      return prevName === normalizedTarget || nextName === normalizedTarget;
    })
    .map((entry, index) => {
      const changes = extractLogChanges(entry);
      const unitLabel = entry?.updatedData?.texts || entry?.previousData?.texts || "";
      return {
        id: `${entry?.timestamp || "log"}-${index}`,
        unitName: unitLabel,
        editedBy: entry?.editedBy || "Unknown",
        timestamp: entry?.timestamp || "",
        formattedDate: formatLogTimestamp(entry?.timestamp),
        changes,
      };
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

export const fetchGardenTdLogs = async (unitName = "", signal) => {
  const res = await fetch(GARDEN_TD_LOGS_URL, { signal });
  if (!res.ok) throw new Error(`gardentd_logs ${res.status}`);
  const data = await res.json();
  return normalizeGardenTdLogs(data, unitName);
};