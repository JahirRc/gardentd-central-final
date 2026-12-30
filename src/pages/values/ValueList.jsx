import { useState, useEffect, useRef, useMemo, useCallback, memo } from "react";
import { RARITIES_CONFIG, STATUS_CONFIG } from "../../utils/constants";
import LoadingScreen from "../../components/common/LoadingScreen";
import BackButton from "../../components/common/BackButton";
import { ThumbnailMapProvider, useThumbnailMap } from "../../contexts/ThumbnailMapContext";
import { useWikiImages } from "../../hooks/useWikiImages";
import { readLocalStorage, parseValueNumeric as parseValue, getUnitWikiUrl, getLatestUnitDates, getUnitTags, parseDate, parseValueForSort, parseDemandForSort, buildChartData, parseChartValue } from "../../utils/value";
import { fmtNum } from "../../utils/format";
import { parseLogDate, isGeneralAdjustment } from "../../utils/review";
import { toSlug, toUrlSlug, simpleSlug } from "../../utils/url";
import { getRarityBorderCSS, rarityOrder } from "../../utils/rarity";
import { useUrlEntity } from "../../hooks/useUrlEntity";
import { getImageSrc, handleImageError } from "../../utils/images";

const API_URL    = "/gardentd_units.json";
const LOGS_URL   = "/gardentd_logs.json";
const PREF_KEY   = "gardentd_pref_v1";
const ITEMS_PER_PAGE = 24;

function normalizeStatusKey(s) {
  return (s || "").toString().trim().replace(/\s+/g, " ").toUpperCase();
}

const STATUS_LOOKUP = Object.keys(STATUS_CONFIG).reduce((acc, key) => {
  acc[normalizeStatusKey(key)] = key;
  return acc;
}, {});

function getStatusConfig(state) {
  const canonicalKey = STATUS_LOOKUP[normalizeStatusKey(state)];
  return canonicalKey ? STATUS_CONFIG[canonicalKey] : undefined;
}

const normRarityKey = (r) => String(r || "").toLowerCase().replace(/[\s_-]+/g, "");
const RARITY_LOOKUP = Object.keys(RARITIES_CONFIG).reduce((acc, key) => {
  acc[normRarityKey(key)] = RARITIES_CONFIG[key];
  return acc;
}, {});
const rarityLabel = (r) => String(r || "").replace(/[-_]+/g, " ").toUpperCase();
const getRarityConfig = (rarity) => RARITY_LOOKUP[normRarityKey(rarity)];

const ALL_STATUSES  = Object.keys(STATUS_CONFIG);
const FALLBACK_GRAD = "linear-gradient(#fff,#fff)";

const LOG_FIELDS = ["texts", "values", "demands", "status"];
const LOG_LABELS = { texts: "NAME", values: "VALUE", demands: "DEMAND", status: "STATUS" };
const METRIC_FIELD = { value: "values", demand: "demands" };

const CHART_COLORS = {
  up: "#2ecc71", down: "#e74c3c", flat: "#468cd3",
  value: "#2ecc71", demand: "#468cd3", adjust: "#f1c40f",
};

const normName = (s) => String(s || "").toLowerCase().trim();

const DEFAULT_FILTERS = {
  sort:"default", rarity:new Set(), status:new Set(),
  demand:"", onlyUnits:false, recent:false, lastAdded:false, saveFilters:false,
};

const isBasic = (r) => {
  const u = r?.toLowerCase();
  return u==="item"||u==="cosmetic"||u==="byte";
};

const LOWER_RARITY_GROUP = new Set(["LOWER RARITIES", "EPIC", "RARE", "UNCOMMON"]);
const rarityFilterKey = (r) => {
  const u = r?.toUpperCase();
  return LOWER_RARITY_GROUP.has(u) ? "LOWER RARITIES" : u;
};

const utcDay = (value) => parseLogDate(value)?.toISOString().slice(0, 10) || "";

const fmtUtc = (value) => {
  const date = parseLogDate(value);
  if (!date) return "N/A";
  const iso = date.toISOString();
  const hasTime = typeof value === "number" || /\d{2}:\d{2}/.test(typeof value === "string" ? value : "");
  return `${iso.slice(0, 10)}${hasTime ? ` ${iso.slice(11, 16)}` : ""}`;
};

function buildTrendMap(allLogs) {
  const byKey = {};
  for (const d of allLogs || []) {
    if (!d?.updatedData) continue;
    const key = d.updatedData.texts || d.previousData?.texts;
    if (!key) continue;
    const prev = parseValue(d.previousData?.values);
    const next = parseValue(d.updatedData.values);
    (byKey[key] ||= []).push({
      ts: parseLogDate(d.timestamp)?.getTime() || 0,
      prev: prev > 0 ? prev : 0, next: next > 0 ? next : 0,
      prevRaw: d.previousData?.values, nextRaw: d.updatedData.values,
    });
  }

  const result = {};
  for (const [key, list] of Object.entries(byKey)) {
    list.sort((a, b) => a.ts - b.ts);
    let li = -1;
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].next > 0 && list[i].next !== list[i].prev) { li = i; break; }
    }
    if (li < 0) continue;
    const last = list[li];

    if (last.prev > 0) {
      result[key] = { dir: last.next > last.prev ? "up" : "down", prev: last.prevRaw, next: last.nextRaw };
      continue;
    }

    let known = null;
    for (let i = li - 1; i >= 0; i--) {
      if (list[i].next > 0) { known = { v: list[i].next, raw: list[i].nextRaw }; break; }
      if (list[i].prev > 0) { known = { v: list[i].prev, raw: list[i].prevRaw }; break; }
    }
    if (!known) result[key] = { dir: "new", next: last.nextRaw };
    else if (known.v !== last.next) result[key] = { dir: last.next > known.v ? "up" : "down", prev: known.raw, next: last.nextRaw };
  }
  return result;
}

function countActiveFilters(f) {
  return f.rarity.size + f.status.size
    + (f.demand !== "" ? 1 : 0)
    + [f.onlyUnits, f.recent, f.lastAdded].filter(Boolean).length;
}

function buildUnitLabel(unit) {
  return unit.texts || "";
}

function buildUnitId(unit) {
  return toSlug(buildUnitLabel(unit));
}

function buildUnitAliases(unit) {
  const label = buildUnitLabel(unit);
  return [toUrlSlug(label), simpleSlug(label)];
}

const getBorderStyle = (item) => {
  if (item.specialBorder) {
    return {
      background: item.specialBorder,
      backgroundOrigin: "border-box",
      backgroundClip: "padding-box, border-box",
    };
  }
  return {
    background: getRarityBorderCSS(item, false, "#0a0a0a"),
  };
};

function StatusBadge({ state }) {
  const statusCfg = getStatusConfig(state);
  const color = statusCfg?.color || "#fff";
  const desc  = statusCfg?.description || "";
  const [open, setOpen]         = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [hovered, setHovered]   = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const check = () => setIsMobile(window.matchMedia("(hover:none)").matches);
    check();
    const mq = window.matchMedia("(hover:none)");
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [open]);

  const tooltipVisible = isMobile ? open : hovered;
  const InfoIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
    </svg>
  );

  return (
    <div ref={ref}
      className="status-badge"
      onMouseEnter={() => !isMobile && setHovered(true)}
      onMouseLeave={() => !isMobile && setHovered(false)}>

      <div className="status-badge-header">
        <span className="status-badge-label">STATUS</span>

        {isMobile && desc && (
          <button
            type="button"
            onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); }}
            className="status-info-button"
            aria-label="Status info">
            <InfoIcon />
          </button>
        )}
      </div>
      <span className="status-badge-value" style={{ color }}>{state}</span>

      {tooltipVisible && desc && (
        <div
          onClick={e => { e.preventDefault(); e.stopPropagation(); if (isMobile) setOpen(false); }}
          className="status-tooltip" style={{ borderColor: color }}>
          {desc}
          <div className="status-tooltip-arrow" style={{ borderTopColor: color }} />
        </div>
      )}
    </div>
  );
}

const TREND_META = {
  up:   { color: "#34d399", icon: "up", label: "Value increased" },
  down: { color: "#ff4444", icon: "down", label: "Value decreased" },
  new:  { color: "#facc15", icon: "star", label: "Value newly set" },
};

function trendDescription(trend) {
  if (trend.dir === "new") return `This unit was just given its first value: ${trend.next}`;
  return `Value ${trend.dir === "up" ? "increased" : "decreased"} from ${trend.prev} to ${trend.next}`;
}

function TrendIndicator({ trend }) {
  const [isMobile, setIsMobile] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const meta = TREND_META[trend.dir];

  useEffect(() => {
    const mq = window.matchMedia("(hover:none)");
    const check = () => setIsMobile(mq.matches);
    check();
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [open]);

  const visible = isMobile ? open : hovered;

  return (
    <span ref={ref} className="unit-card-trend-wrap"
      onMouseEnter={() => !isMobile && setHovered(true)}
      onMouseLeave={() => !isMobile && setHovered(false)}>
      <button type="button" className={`unit-card-trend is-${trend.dir}`} aria-label={meta.label}
        onClick={e => { if (isMobile) { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); } }}>
        <img src={`/icons/${meta.icon}.png`} alt="" className="unit-card-trend-icon" />
      </button>
      {visible && (
        <div className="status-tooltip unit-card-trend-tooltip" style={{ borderColor: meta.color }}
          onClick={e => { e.preventDefault(); e.stopPropagation(); if (isMobile) setOpen(false); }}>
          {trendDescription(trend)}
          <div className="status-tooltip-arrow" style={{ borderTopColor: meta.color }} />
        </div>
      )}
    </span>
  );
}

const UnitCard = memo(function UnitCard({ item, onOpen, trend, isNewUnit, isLastListUpdate }) {
  const thumbnailMap = useThumbnailMap();
  const borderStyles = getBorderStyle(item);
  const hasGrad = typeof item.grad === "string" && item.grad.includes("gradient(");

  return (
    <a className="unit-card"
      href={`/list/${buildUnitId(item)}`}
      style={{ "--card-border": borderStyles.background }}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
          e.preventDefault();
          onOpen(item);
        }
      }}>

      <div className="unit-card-header">
        <div className="unit-card-image-section">
          {isNewUnit && <span className="unit-card-tag unit-card-tag--new">NEW UNIT</span>}
          {isLastListUpdate && <span className="unit-card-tag unit-card-tag--update">LAST LIST UPDATE</span>}
          <div className="unit-card-image-frame" style={{ ...borderStyles }}>
            <img loading="lazy" src={getImageSrc(item.image, thumbnailMap)} onError={e => handleImageError(e, item.image)} alt={item.texts}
              className="unit-card-image" />
          </div>
        </div>

        <div className="unit-card-info">
          <h2 className={`unit-card-name${hasGrad ? " has-grad" : ""}`}
            style={hasGrad
              ? { background: item.grad }
              : { color: item.grad }}>
            {item.texts}
          </h2>
        </div>
      </div>

      <div className="unit-card-stats">
        {[
          ["VALUE",       item.value,                      "#34d399", false],
          ["DEMAND",      item.demand,                     "#fff",    false],
          ["STATUS",      item.state,                      null,      true ],
          ["LAST UPDATE", utcDay(item.lastUpdate) || "N/A", "#fff", false],
        ].map(([lbl, val, color, isStatus]) => (
          isStatus
            ? <StatusBadge key={lbl} state={val} />
            : <div key={lbl} className="unit-card-stat">
                <span className="status-badge-label">
                  {lbl}
                  {lbl === "VALUE" && trend && <TrendIndicator trend={trend} />}
                </span>
                <span className="status-badge-value" style={{ color }}>{val}</span>
              </div>
        ))}
      </div>
    </a>
  );
});

function FilterCheckbox({ checked, onChange, children }) {
  return (
    <div onClick={() => onChange(!checked)} className={`filter-checkbox${checked ? " is-checked" : ""}`}>
      {children}
    </div>
  );
}

function FilterModal({ show, onClose, rarities, statuses, filters, setFilters }) {
  if (!show) return null;
  const set    = (k, v) => setFilters(f => ({ ...f, [k]: v }));
  const toggle = (k, v) => setFilters(f => {
    const s = new Set(f[k]); s.has(v) ? s.delete(v) : s.add(v); return { ...f, [k]: s };
  });

  const Section = ({ title, children }) => (
    <div className="filter-group">
      <h3 className="filter-group-title">{title}</h3>
      <div className="filter-options-grid">
        {children}
      </div>
    </div>
  );

  return (
    <div className="vl-filter-overlay"
         onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="vl-filter-dialog">
        <div className="filter-modal-header">
          <h2 className="filter-modal-title">ADVANCED FILTERS</h2>
          <button onClick={onClose} className="filter-modal-close">×</button>
        </div>

        <Section title="SORT BY">
          {[["default","DEFAULT"],["value_desc","VALUE (↓)"],["demand_desc","DEMAND (↓)"],["update_desc","EDITED DATE (↓)"],["alpha_asc","NAME (↑)"]].map(([v,l]) => (
            <FilterCheckbox key={v} checked={filters.sort===v} onChange={() => set("sort",v)}><div>{l}</div></FilterCheckbox>
          ))}
        </Section>

        <Section title="RARITY">
          {rarities.map(r => (
            <FilterCheckbox key={r} checked={filters.rarity.has(r)} onChange={() => toggle("rarity",r)}>
              <div className="filter-rarity-label" style={{ background: getRarityConfig(r)?.gradient || FALLBACK_GRAD }}>{rarityLabel(r)}</div>
            </FilterCheckbox>
          ))}
        </Section>

        <Section title="STATUS">
          {statuses.map(st => (
            <FilterCheckbox key={st} checked={filters.status.has(st)} onChange={() => toggle("status",st)}>
              <div style={{ color:getStatusConfig(st)?.color || "#fff" }}>{st}</div>
            </FilterCheckbox>
          ))}
        </Section>

        <div className="filter-group">
          <h3 className="filter-group-title">EXACT DEMAND</h3>
          <input type="number" step="0.1" placeholder="ENTER DEMAND (EX: 8)"
            value={filters.demand} onChange={e => set("demand",e.target.value)}
            className="filter-number-input" />
        </div>

        <Section title="OTHER">
          {[["onlyUnits","ONLY UNITS"],["recent","LAST UPDATED"],
            ["lastAdded","LAST ADDED"],["saveFilters","SAVE FILTERS"]].map(([k,l]) => (
            <FilterCheckbox key={k} checked={!!filters[k]} onChange={v => set(k,v)}><div>{l}</div></FilterCheckbox>
          ))}
        </Section>
      </div>
    </div>
  );
}

function Pagination({ currentPage, totalPages, onChange }) {
  const [val, setVal] = useState(currentPage);
  useEffect(() => setVal(currentPage), [currentPage]);
  if (!totalPages) return null;

  const commit = () => {
    let p = parseInt(val);
    if (isNaN(p)||p<1) p=1; if(p>totalPages) p=totalPages; onChange(p);
  };

  return (
    <div className="pagination">
      <button className="pagination-button"
              disabled={currentPage===1} onClick={() => onChange(currentPage-1)}>&lt;</button>
      <div className="pagination-info">
        PAGE{" "}
        <input type="number" value={val} min={1} max={totalPages}
          onChange={e => setVal(e.target.value)} onBlur={commit}
          onKeyDown={e => e.key==="Enter"&&commit()}
          className="pagination-input" />
        {" "}OF {totalPages}
      </div>
      <button className="pagination-button"
              disabled={currentPage>=totalPages} onClick={() => onChange(currentPage+1)}>&gt;</button>
    </div>
  );
}

function ChangeChart({ unitLogs }) {
  const [metric, setMetric]   = useState("value");
  const [range, setRange]     = useState("1m");
  const [tooltip, setTooltip] = useState(null);
  const [logPage, setLogPage] = useState(1);
  const svgRef = useRef(null);

  const accent = CHART_COLORS[metric];

  const dataPoints = useMemo(() => buildChartData(unitLogs, metric, range), [unitLogs, metric, range]);

  const allLogsSorted = useMemo(() =>
    [...unitLogs].sort((a, b) => new Date(b.data.timestamp) - new Date(a.data.timestamp)),
  [unitLogs]);

  const LOGS_PP   = 5;
  const totalLogP = Math.ceil(allLogsSorted.length / LOGS_PP);
  const pageLogs  = allLogsSorted.slice((logPage - 1) * LOGS_PP, logPage * LOGS_PP);

  const VW = 800, CHART_H = 240;
  const PAD = { top: 24, right: 24, bottom: 44, left: 64 };
  const chartW = VW - PAD.left - PAD.right;

  const handleMouseMove = (e) => {
    if (!svgRef.current || dataPoints.length < 2) return;
    if (!dataPoints.every(p => Number.isFinite(p.val))) return;
    const rect = svgRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left - PAD.left * (rect.width / VW);
    const pct    = Math.max(0, Math.min(1, mouseX / (rect.width - PAD.left * (rect.width / VW) - PAD.right * (rect.width / VW))));
    const minDate = dataPoints[0].date.getTime();
    const maxDate = dataPoints[dataPoints.length - 1].date.getTime();
    const target  = minDate + pct * (maxDate - minDate);
    let closest = dataPoints[0], minDist = Infinity;
    dataPoints.forEach(p => { const d = Math.abs(p.date.getTime() - target); if (d < minDist) { minDist = d; closest = p; } });
    const minVal = Math.min(...dataPoints.map(p => p.val));
    const maxVal = Math.max(...dataPoints.map(p => p.val));
    const dateRange = maxDate - minDate || 1;
    const valRange = maxVal - minVal || 1;
    const scaledMin = minVal;
    const cx = PAD.left + ((closest.date.getTime() - minDate) / dateRange) * chartW;
    const cy = PAD.top  + CHART_H - ((closest.val - scaledMin) / valRange) * CHART_H;
    setTooltip({ x: cx, y: cy, point: closest });
  };

  const renderChart = () => {
    if (dataPoints.length < 2) return null;
    if (!dataPoints.every(p => Number.isFinite(p.val))) return null;
    const minVal    = Math.min(...dataPoints.map(p => p.val));
    const maxVal    = Math.max(...dataPoints.map(p => p.val));
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) return null;
    const valRange  = maxVal - minVal || 1;
    const minDate   = dataPoints[0].date.getTime();
    const maxDate   = dataPoints[dataPoints.length - 1].date.getTime();
    const dateRange = maxDate - minDate || 1;
    const singlePoint = dataPoints.length === 1;
    const scaledMin = minVal;
    const toX = (d) => singlePoint
      ? PAD.left + chartW / 2
      : PAD.left + ((d.getTime() - minDate) / dateRange) * chartW;
    const toY = (v) => PAD.top + CHART_H - ((v - scaledMin) / valRange) * CHART_H;

    const areaPath = `M ${toX(dataPoints[0].date)},${PAD.top + CHART_H} `
      + dataPoints.map(p => `L ${toX(p.date)},${toY(p.val)}`).join(" ")
      + ` L ${toX(dataPoints[dataPoints.length - 1].date)},${PAD.top + CHART_H} Z`;

    const yLabels = (() => {
      let step = metric === "demand" ? 0.5 : 1;
      while (valRange / step > 20) step *= 10;
      while (valRange / step < 2 && step > 0.01) step /= 10;

      const rawMin = Math.floor(scaledMin / step) * step;
      const rawMax = Math.ceil((scaledMin + valRange) / step) * step;
      const ticks  = [];
      const MAX_TICKS = 100;
      for (
        let v = rawMin;
        v <= rawMax + step * 0.01 && ticks.length < MAX_TICKS;
        v = Math.round((v + step) * 100) / 100
      ) {
        if (v >= scaledMin - step * 0.01 &&
            v <= scaledMin + valRange + step * 0.01) {
          ticks.push(v);
        }
      }
      if (ticks.length > 5) {
        const nth = Math.ceil(ticks.length / 5);
        return ticks.filter((_, i) => i % nth === 0 || i === ticks.length - 1);
      }
      return ticks;
    })().map(v => ({ v, y: toY(v) }));

    const fmtShortDate = (d) => utcDay(d).slice(2);
    const xCount  = Math.min(dataPoints.length, 4);
    const xLabels = Array.from({ length: xCount }, (_, i) => {
      const idx = Math.round((i / Math.max(xCount - 1, 1)) * (dataPoints.length - 1));
      const p   = dataPoints[Math.min(idx, dataPoints.length - 1)];
      return { x: toX(p.date), label: fmtShortDate(p.date) };
    });

    let ttip = null;
    if (tooltip) {
      const hasNote = isGeneralAdjustment(tooltip.point.date);
      const rawStr = String(tooltip.point.raw);
      const dateStr = fmtUtc(tooltip.point.date);
      const noteStr = hasNote ? "General Value Adjustment" : "";

      const rawW = rawStr.length * 8.2;
      const dateW = dateStr.length * 5.5;
      const noteW = noteStr.length * 5.5;

      const maxContentW = Math.max(rawW, dateW, noteW);
      const maxChartW = VW - PAD.left - PAD.right;
      const boxW = Math.min(maxChartW, Math.max(110, maxContentW + 26));
      const boxH = hasNote ? 64 : 46;

      const bx = Math.min(Math.max(tooltip.x - boxW / 2, PAD.left), VW - PAD.right - boxW);
      const by = tooltip.y - boxH - 12 < PAD.top ? tooltip.y + 12 : tooltip.y - boxH - 12;
      ttip = { vbX: tooltip.x, vbY: tooltip.y, bx, by, boxW, boxH, hasNote };
    }

    const fmtY = (v) => fmtNum(v);

    return (
      <svg ref={svgRef}
        viewBox={`0 0 ${VW} ${PAD.top + CHART_H + PAD.bottom}`}
        className="change-chart-canvas"
        onMouseMove={handleMouseMove} onMouseLeave={() => setTooltip(null)}>
        <defs>
          <linearGradient id={`cg_${metric}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={accent} stopOpacity="0.3" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {yLabels.map(({ y }, i) => (
          <line key={i} x1={PAD.left} x2={VW - PAD.right} y1={y} y2={y}
            stroke={i === 0 ? "#2a2a2a" : "#151515"} strokeWidth="1" />
        ))}

        {xLabels.map(({ x }, i) => (
          <line key={i} x1={x} x2={x} y1={PAD.top} y2={PAD.top + CHART_H}
            stroke="#111" strokeWidth="1" />
        ))}

        <path d={areaPath} fill={`url(#cg_${metric})`} />

        {dataPoints.map((p, i) => {
          if (i === 0) return null;
          const prev = dataPoints[i - 1];
          const segColor = isGeneralAdjustment(p.date) ? CHART_COLORS.adjust : p.val > prev.val ? CHART_COLORS.up : p.val < prev.val ? CHART_COLORS.down : CHART_COLORS.flat;
          const x1 = toX(prev.date), y1 = toY(prev.val);
          const x2 = toX(p.date),   y2 = toY(p.val);
          return (
            <g key={`seg-${i}`}>
              <line x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={segColor} strokeWidth="4" strokeLinecap="round" opacity="0.25" filter="url(#glow)" />
              <line x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={segColor} strokeWidth="2" strokeLinecap="round" />
            </g>
          );
        })}

        {dataPoints.map((p, i) => {
          const prev = dataPoints[i - 1];
          const changed = !prev || p.val !== prev.val;
          if (!changed && !p.isCurrent) return null;
          const dotColor = isGeneralAdjustment(p.date) ? CHART_COLORS.adjust : !prev ? accent : p.val > prev.val ? CHART_COLORS.up : p.val < prev.val ? CHART_COLORS.down : CHART_COLORS.flat;
          return (
            <g key={i}>
              {p.isCurrent && <circle cx={toX(p.date)} cy={toY(p.val)} r="9" fill={dotColor} opacity="0.15" />}
              <circle cx={toX(p.date)} cy={toY(p.val)} r={p.isCurrent ? 5 : 3}
                fill={p.isCurrent ? dotColor : "#0a0a0a"} stroke={dotColor} strokeWidth="2" />
            </g>
          );
        })}

        {yLabels.map(({ v, y }, i) => (
          <text key={i} x={PAD.left - 10} y={y + 4} textAnchor="end"
            fill="#a0a0a0" fontSize="11" fontFamily="'Source Code Pro',monospace">{fmtY(v)}</text>
        ))}

        {xLabels.map(({ x, label }, i) => (
          <text key={i} x={x} y={PAD.top + CHART_H + 20} textAnchor="middle"
            fill="#a0a0a0" fontSize="10" fontFamily="'Source Code Pro',monospace">{label}</text>
        ))}

        {ttip && tooltip && (
          <>
            <line x1={ttip.vbX} x2={ttip.vbX} y1={PAD.top} y2={PAD.top + CHART_H}
              stroke={accent} strokeWidth="1" strokeDasharray="3,4" opacity="0.4" />
            <circle cx={ttip.vbX} cy={ttip.vbY} r="7" fill={accent} filter="url(#glow)" />
            <circle cx={ttip.vbX} cy={ttip.vbY} r="4" fill={accent} />
            <rect x={ttip.bx} y={ttip.by} width={ttip.boxW} height={ttip.boxH} rx="8"
              fill="#0c0c0c" stroke={accent} strokeWidth="1" opacity="0.97" />
            <text x={ttip.bx + 12} y={ttip.by + 16} fill="#666" fontSize="9"
              fontFamily="'Source Code Pro',monospace" letterSpacing="1">
              {fmtUtc(tooltip.point.date)}
            </text>
            <text x={ttip.bx + 12} y={ttip.by + 36} fill={accent} fontSize="13"
              fontFamily="'Source Code Pro',monospace" fontWeight="bold">
              {tooltip.point.raw}
            </text>
            {ttip.hasNote && (
              <text x={ttip.bx + 12} y={ttip.by + 54} fill="#999" fontSize="9"
                fontFamily="'Source Code Pro',monospace" fontStyle="italic">
                General Value Adjustment
              </text>
            )}
          </>
        )}
      </svg>
    );
  };

  const Pill = ({ active, accentOverride, onClick, children }) => {
    const col = accentOverride || CHART_COLORS.value;
    return (
      <button onClick={onClick} className={`pill${active ? " is-active" : ""}`} style={active ? { background: `${col}18`, borderColor: col, color: col } : undefined}>{children}</button>
    );
  };

  return (
    <div className="change-history">
      <div className="change-history-header">
        <span className="change-history-title">CHANGE HISTORY</span>
        <div className="change-history-divider" />
        <div className="change-history-dots">
          {[["value","VALUE",CHART_COLORS.value],["demand","DEMAND",CHART_COLORS.demand]].map(([k,l,c]) => (
            <Pill key={k} active={metric===k} accentOverride={c}
              onClick={() => { setMetric(k); setTooltip(null); }}>{l}</Pill>
          ))}
        </div>
        <div className="change-history-dot" />
        <div className="change-history-dots">
          {[["1m","1 MO"],["3m","3 MO"],["1y","1 YR"]].map(([k,l]) => (
            <Pill key={k} active={range===k} accentOverride={accent}
              onClick={() => { setRange(k); setTooltip(null); }}>{l}</Pill>
          ))}
        </div>
      </div>

      <div className="change-chart-card">
        <div className="change-chart-header">
          <div className="change-chart-legend">
            <div className="change-chart-legend-dot" style={{ background:accent }} />
            <span className="change-chart-legend-text">
              {metric.toUpperCase()} — LAST {range==="1m"?"30 DAYS":range==="3m"?"90 DAYS":"12 MONTHS"}
            </span>
          </div>
        </div>

        <div className="change-chart-body">
          {dataPoints.length < 2 ? (
            <div className="change-chart-empty">
              <div className="change-chart-empty-icon">◈</div>
              <span className="change-chart-empty-text">
                NO DATA FOR THIS RANGE
              </span>
            </div>
          ) : renderChart()}
        </div>
      </div>

      <div>
        <div className="change-logs-header">
          <span className="change-logs-title">CHANGE LOGS</span>
          <div className="change-logs-divider" />
          <span className="change-logs-count">{allLogsSorted.length} ENTRIES</span>
        </div>

        {allLogsSorted.length === 0 ? (
          <div className="change-logs-empty">
            NO CHANGE LOGS AVAILABLE
          </div>
        ) : (
          <>
            {pageLogs.map((log, i) => {
              const changes = LOG_FIELDS.filter(f =>
                log.data.previousData?.[f] !== log.data.updatedData?.[f] &&
                log.data.updatedData?.[f] !== undefined
              );
              return (
                <div key={i} className="log-entry">
                  <div className={`log-entry-header${changes.length > 0 ? " has-changes" : ""}`}>
                    <div className="log-entry-dot" />
                    <span className="log-entry-date">
                      {fmtUtc(log.data.timestamp)}
                    </span>
                    <div className="log-entry-spacer" />
                    <span className="log-entry-count">
                      {changes.length} CHANGE{changes.length !== 1 ? "S" : ""}
                    </span>
                  </div>

                  {changes.length === 0 ? null : (
                    <div className="log-entry-changes">
                      {changes.map(field => (
                        <div key={field} className="log-change">
                          <div className="log-change-field">
                            {LOG_LABELS[field]}
                          </div>
                          <div className="log-change-values">
                            <span className="log-change-old">
                              {log.data.previousData?.[field] || "N/A"}
                            </span>
                            <span className="log-change-arrow">→</span>
                            <span className="log-change-new">
                              {log.data.updatedData?.[field] || "N/A"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {totalLogP > 1 && (
              <div className="log-pagination">
                <button className="log-pagination-button"
                  disabled={logPage===1} onClick={() => setLogPage(p=>p-1)}>&lt;</button>
                <span className="log-pagination-label">
                  {logPage} / {totalLogP}
                </span>
                <button className="log-pagination-button"
                  disabled={logPage>=totalLogP} onClick={() => setLogPage(p=>p+1)}>&gt;</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function DetailPage({ unit, allUnits, allLogs, onClose }) {
  const thumbnailMap = useThumbnailMap();
  useEffect(() => { window.scrollTo(0,0); }, []);

  const unitLogs = useMemo(() => {
    const name = normName(unit.texts);
    return allLogs
      .filter(l => normName(l.updatedData?.texts) === name || normName(l.previousData?.texts) === name)
      .map(l => ({ data: l }))
      .sort((a,b) => new Date(b.data.timestamp)-new Date(a.data.timestamp));
  }, [allLogs, unit.texts]);

  const { currentValue, previousValue, valueDiff } = useMemo(() => {
    const cv = unit.value;
    let pv = "N/A", diff = null;
    if (unitLogs.length) {
      const parsedCv = parseChartValue(cv);
      const vc = unitLogs.find(l => l.data.previousData?.values && parseChartValue(l.data.previousData.values) !== parsedCv);
      if (vc) {
        pv = vc.data.previousData.values;
        if (parsedCv !== null) {
          const pvn = parseChartValue(pv);
          if (pvn !== null) diff = parsedCv - pvn;
        }
      } else {
        pv = unitLogs[0].data.previousData?.values || "N/A";
      }
    }
    return { currentValue:cv, previousValue:pv, valueDiff:diff };
  }, [unitLogs, unit.value]);

  const lastUpdate = useMemo(() => {
    const dateStr = utcDay(unit.lastUpdate);
    if (!dateStr) return null;
    const elapsed = Date.parse(utcDay(new Date())) - Date.parse(dateStr);
    return { days: Math.max(0, Math.round(elapsed / 86400000)), dateStr };
  }, [unit.lastUpdate]);

  const { overallRank, overallTotal, rarityRank, rarityTotal } = useMemo(() => {
    const nv = unit.numericValue;
    if (!(nv > 0)) return { overallRank: null, overallTotal: 0, rarityRank: null, rarityTotal: 0 };
    let oAhead = 0, oTotal = 0, rAhead = 0, rTotal = 0;
    for (const u of allUnits) {
      if (!(u.numericValue > 0)) continue;
      oTotal++;
      if (u.numericValue > nv) oAhead++;
      if (u.rarity === unit.rarity) {
        rTotal++;
        if (u.numericValue > nv) rAhead++;
      }
    }
    return { overallRank: oAhead + 1, overallTotal: oTotal, rarityRank: rAhead + 1, rarityTotal: rTotal };
  }, [allUnits, unit]);

  const daysText = lastUpdate
    ? (lastUpdate.days === 0 ? "TODAY" : `${lastUpdate.days} DAY${lastUpdate.days === 1 ? "" : "S"} AGO`)
    : "N/A";

  const statusColor = getStatusConfig(unit.state)?.color || "white";
  const diffAbs       = valueDiff !== null ? Math.abs(valueDiff) : null;
  const isUp           = valueDiff > 0;
  const borderStyles  = getBorderStyle(unit);
  const hasGrad       = typeof unit.grad === "string" && unit.grad.includes("gradient(");
  const wikiUrl       = getUnitWikiUrl(unit);

  const MetricCard = ({ label, value, color, sub }) => (
    <div className="stat-card">
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value" style={color ? { color } : undefined}>{value}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  );

  return (
    <div className="value-list-page">
      <div className="detail-topbar">
        <div className="detail-topbar-inner">
          <BackButton label="BACK TO LIST" onClick={onClose} />
        </div>
      </div>

      <div className="fade-in detail-content">
        <div className="detail-grid">

          <div className="detail-left">
            <div className="detail-image-frame" style={{ ...borderStyles }}>
              <div className="detail-image-inner">
                <img loading="lazy" src={getImageSrc(unit.image, thumbnailMap)} onError={e => handleImageError(e, unit.image)} alt={unit.texts}
                  className="detail-image" />
              </div>
            </div>

            <div>
              <h1 className={`detail-title${hasGrad ? " has-grad" : ""}`}
                style={hasGrad
                  ? { background: unit.grad }
                  : { color: unit.grad }}>
                {unit.texts}
              </h1>
            </div>

            <div className="added-date-box">
              <span className="existences-label">ADDED DATE</span>
              <span className="added-date-value">{fmtUtc(unit.addedDate)}</span>
            </div>

            {wikiUrl && (
              <a href={wikiUrl} target="_blank" rel="noopener noreferrer" className="wiki-data-link">
                DATA
              </a>
            )}
          </div>

          <div className="detail-right">
            <div className="stat-card-grid">
              <MetricCard label="CURRENT VALUE"  value={currentValue} />
              <MetricCard label="PREVIOUS VALUE" value={previousValue} />
              <MetricCard label="DEMAND"         value={unit.demand||"N/A"} />
              <MetricCard label="STATUS"         value={unit.state||"N/A"} color={statusColor} />
            </div>

            {diffAbs !== null && (
              <div className={`value-change-box ${isUp ? "is-up" : "is-down"}`}>
                <img src={`/icons/${isUp ? "up" : "down"}.png`} alt="" className="value-change-icon" />
                <div>
                  <div className="value-change-label">VALUE CHANGE</div>
                  <div className={`value-change-percent ${isUp ? "is-up" : "is-down"}`}>
                    {isUp?"+":"-"}{fmtNum(diffAbs)}
                  </div>
                </div>
                <div className="value-change-previous">
                  <div className="value-change-label">FROM</div>
                  <div className="value-change-range">{previousValue} → {currentValue}</div>
                </div>
              </div>
            )}

            <div className="stat-card-grid stat-card-grid--triple">
              <MetricCard label="DAYS SINCE UPDATE" value={daysText}
                sub={lastUpdate ? `LAST UPDATE: ${lastUpdate.dateStr}` : "NO UPDATE DATE"} />
              <MetricCard label="OVERALL VALUE RANK"
                value={overallRank ? `#${overallRank}` : "N/A"}
                sub={overallRank ? `OF ${overallTotal} UNITS` : "NO NUMERIC VALUE"} />
              <MetricCard label="RARITY VALUE RANK"
                value={rarityRank ? `#${rarityRank}` : "N/A"}
                sub={rarityRank ? `OF ${rarityTotal} ${rarityLabel(unit.rarity)}` : "NO NUMERIC VALUE"} />
            </div>
          </div>
        </div>

        <ChangeChart unitLogs={unitLogs} />

      </div>
    </div>
  );
}

export default function App() {
  const thumbnailMap = useWikiImages();
  const [allUnits,    setAllUnits]    = useState([]);
  const [allLogs,     setAllLogs]     = useState([]);
  const [filters,     setFilters]     = useState(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSugg,    setShowSugg]    = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [rarities,    setRarities]    = useState([]);
  const searchRef = useRef(null);

  const applyUnitSelection = useCallback((unit) => {
    setSelectedUnit(unit);
    window.scrollTo(0, 0);
  }, []);

  const handleUrlClear = useCallback(() => setSelectedUnit(null), []);

  const { open: openUnit, close: closeUnit } = useUrlEntity({
    entities: allUnits,
    resolve: buildUnitId,
    aliases: buildUnitAliases,
    onSelect: applyUnitSelection,
    onClear: handleUrlClear,
    basePath: "/list",
  });

  useEffect(() => {
    const d = readLocalStorage(PREF_KEY, null);
    if (!d || !d.save) return;
    setFilters({
      sort:d.sort||"default", rarity:new Set(d.rarity||[]),
      status:new Set(d.status||[]),
      demand:"", onlyUnits:!!d.onlyUnits,
      recent:!!d.recent, lastAdded:!!d.lastAdded, saveFilters:true,
    });
  }, []);

  useEffect(() => {
    if (filters.saveFilters) {
      localStorage.setItem(PREF_KEY, JSON.stringify({
        sort:filters.sort, rarity:[...filters.rarity],
        status:[...filters.status], onlyUnits:filters.onlyUnits,
        recent:filters.recent, lastAdded:filters.lastAdded, save:true,
      }));
    } else {
      localStorage.removeItem(PREF_KEY);
    }
  }, [filters]);

  useEffect(() => {
    fetch(API_URL).then(r=>r.json()).then(data => {
      const list = Array.isArray(data) ? data : Object.values(data);
      const raritySet = new Set();
      const units = list.map(d => {
        const rarity = (d.rarity || "").toUpperCase();
        if (rarity) raritySet.add(rarityFilterKey(rarity));
        if (!getRarityConfig(rarity)) console.warn("[ValueList] Rarity sin config en RARITIES_CONFIG:", JSON.stringify(rarity), "→ unidad:", d.texts);
        return {
          unitKey: d.unitKey,
          texts: d.texts,
          image: d.image,
          value: d.values,
          demand: d.demands,
          state: d.status,
          rarity,
          secondaryRarity: null,
          addedDate: d.added_date,
          lastUpdate: d.edited_date,
          addedTs: parseDate(d.added_date)?.getTime() ?? null,
          editedTs: parseDate(d.edited_date)?.getTime() ?? null,
          numericValue: parseValueForSort(d.values),
          numericDemand: parseDemandForSort(d.demands),
          grad: getRarityConfig(rarity)?.gradient || FALLBACK_GRAD,
          specialBorder: null,
        };
      });
      setRarities([...raritySet].sort((a,b)=>rarityOrder(a)-rarityOrder(b)));
      setAllUnits(units);
      setLoading(false);
    }).catch(e => { console.error(e); setLoading(false); });
  }, []);

  useEffect(() => {
    fetch(LOGS_URL).then(r=>r.json()).then(data => setAllLogs(Array.isArray(data) ? data : [])).catch(e => console.error(e));
  }, []);

  const latestDates = useMemo(() => getLatestUnitDates(allUnits), [allUnits]);

  const filteredUnits = useMemo(() => {
    const q = searchQuery.toUpperCase();
    const demandFilter = parseFloat(filters.demand);
    let res = allUnits.filter(u => {
      if (!u.texts.toUpperCase().includes(q))                                         return false;
      if (filters.rarity.size  && !filters.rarity.has(rarityFilterKey(u.rarity)))        return false;
      if (filters.status.size  && (!u.state||!filters.status.has(STATUS_LOOKUP[normalizeStatusKey(u.state)]))) return false;
      if (filters.demand!==""  && !isNaN(demandFilter) && u.numericDemand!==demandFilter) return false;
      if (filters.onlyUnits && isBasic(u.rarity)) return false;
      if (filters.recent || filters.lastAdded) {
        const tags = getUnitTags(u, latestDates);
        if (filters.recent && !tags.isLastListUpdate) return false;
        if (filters.lastAdded && !tags.isNewUnit) return false;
      }
      return true;
    });
    const byName = (a, b) => a.texts.toLowerCase().localeCompare(b.texts.toLowerCase());
    if (filters.sort==="value_desc") res.sort((a,b)=>{
      const za = a.numericValue===0, zb = b.numericValue===0;
      if (za && !zb) return 1;
      if (!za && zb) return -1;
      return b.numericValue-a.numericValue || byName(a,b);
    });
    else if (filters.sort==="demand_desc") res.sort((a,b)=>{
      const za = a.numericValue===0, zb = b.numericValue===0;
      if (za && !zb) return 1;
      if (!za && zb) return -1;
      return b.numericDemand-a.numericDemand;
    });
    else if (filters.sort==="alpha_asc") res.sort(byName);
    else if (filters.sort==="update_desc") res.sort((a,b)=>{
      if (a.editedTs===null && b.editedTs===null) return byName(a,b);
      if (a.editedTs===null) return 1;
      if (b.editedTs===null) return -1;
      return b.editedTs-a.editedTs || byName(a,b);
    });
    else res.sort((a,b)=>rarityOrder(a.rarity)-rarityOrder(b.rarity)||(b.addedTs??0)-(a.addedTs??0));
    return res;
  }, [allUnits, searchQuery, filters, latestDates]);

  useEffect(() => { setCurrentPage(1); }, [filteredUnits]);

  useEffect(() => {
    if (searchQuery.length > 1) {
      const m = filteredUnits.filter(u=>u.texts.toUpperCase().includes(searchQuery.toUpperCase())).slice(0,8);
      setSuggestions(m); setShowSugg(m.length>0);
    } else { setSuggestions([]); setShowSugg(false); }
  }, [searchQuery, filteredUnits]);

  const trendMap = useMemo(() => buildTrendMap(allLogs), [allLogs]);
  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  const totalPages = Math.ceil(filteredUnits.length/ITEMS_PER_PAGE);
  const pageItems  = filteredUnits.slice((currentPage-1)*ITEMS_PER_PAGE, currentPage*ITEMS_PER_PAGE);
  const changePage = (p) => { setCurrentPage(p); window.scrollTo(0,0); };

  const handleOpen = openUnit;
  const handleClose = closeUnit;

  if (loading) return <LoadingScreen text="LOADING VALUE LIST..." />;

  if (selectedUnit) {
    return (
      <ThumbnailMapProvider value={thumbnailMap}>
        <DetailPage
          unit={selectedUnit}
          allUnits={allUnits}
          allLogs={allLogs}
          onClose={handleClose}
        />
      </ThumbnailMapProvider>
    );
  }

  return (
    <ThumbnailMapProvider value={thumbnailMap}>
      <div className="value-list-page">
        <div className="search-bar">
          <div className="search-field" ref={searchRef}>
            <input type="text" autoComplete="off" placeholder="SEARCH UNIT..."
              value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}
              onFocus={()=>suggestions.length>0&&setShowSugg(true)}
              onBlur={()=>setTimeout(()=>setShowSugg(false),150)}
              className="search-input" />
            {showSugg && (
              <div className="search-results">
                {suggestions.map((m,i) => (
                  <div key={i} onMouseDown={()=>{setSearchQuery(m.texts);setShowSugg(false);}}
                    className="search-result" style={{ background: m.grad }}>
                    {m.texts}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button onClick={()=>setShowFilters(true)}
            className="search-filters-button">
            FILTERS
            {activeFilterCount > 0 && (
              <span className="filters-count" aria-label={`${activeFilterCount} active filters`}>{activeFilterCount}</span>
            )}
            <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24">
              <path d="M3 6h18v2H3V6zm3 7h12v2H6v-2zm3 7h6v2H9v-2z"/>
            </svg>
          </button>
        </div>

        <FilterModal show={showFilters} onClose={()=>setShowFilters(false)}
          rarities={rarities} statuses={ALL_STATUSES}
          filters={filters} setFilters={setFilters} />

        <Pagination currentPage={currentPage} totalPages={totalPages} onChange={changePage} />

        <div className="unit-list">
          {pageItems.map((item, i) => {
            const { isNewUnit, isLastListUpdate } = getUnitTags(item, latestDates);
            return (
            <UnitCard
              key={`${item.unitKey}-${i}`}
              item={item}
              onOpen={handleOpen}
              isNewUnit={isNewUnit}
              isLastListUpdate={isLastListUpdate}
              trend={isLastListUpdate ? trendMap[item.texts] : undefined}
            />
            );
          })}
        </div>

        <Pagination currentPage={currentPage} totalPages={totalPages} onChange={changePage} />
      </div>
    </ThumbnailMapProvider>
  );
}