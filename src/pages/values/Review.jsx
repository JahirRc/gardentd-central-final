import { memo, useState, useEffect, useMemo, useRef, useCallback } from "react";
import LoadingScreen from "../../components/common/LoadingScreen";
import { ThumbnailMapProvider, useThumbnailMap } from "../../contexts/ThumbnailMapContext";
import { useWikiImages } from "../../hooks/useWikiImages";
import { getImageSrc, handleImageError } from "../../utils/images";
import { fmtDate } from "../../utils/format";
import { REVIEW_YEARS, REVIEW_TABS, RANK_COLORS, filterLogsByYear, buildMarketData, 
  buildReviewReports, buildReviewUnits, findReviewUnit, getUnitBorder, getStatusColor, 
  getYearColor, formatRarity, formatAxisValue, formatShortDate, buildYAxis,
} from "../../utils/review";

const LOGS_URL = "/gardentd_logs.json";
const UNITS_URL = "/gardentd_units.json";
const ROWS_PAGE = 40;

const ADJUSTMENT_YEAR = 2026;
const ADJUSTMENT_SLUG = "after-adjustment";

const reviewPath = (year, afterAdjustment) =>
  `/${year}-review${year === ADJUSTMENT_YEAR && afterAdjustment ? `/${ADJUSTMENT_SLUG}` : ""}`;

const parseReviewPath = (pathname) => {
  const m = /^\/(\d{4})-review(?:\/([a-z-]+))?\/?$/i.exec(pathname || "");
  if (!m) return null;
  const year = Number(m[1]);
  if (!REVIEW_YEARS.includes(year)) return null;
  const afterAdjustment = year === ADJUSTMENT_YEAR && (m[2] || "").toLowerCase() === ADJUSTMENT_SLUG;
  return { year, afterAdjustment };
};

const getInitialReview = () => {
  const fromUrl = typeof window !== "undefined" ? parseReviewPath(window.location.pathname) : null;
  if (fromUrl) return fromUrl;
  const current = new Date().getFullYear();
  return {
    year: REVIEW_YEARS.includes(current) ? current : REVIEW_YEARS[REVIEW_YEARS.length - 1],
    afterAdjustment: false,
  };
};

const CHART_COLORS = {
  accent: "#2ecc71",
  up: "#2ecc71",
  down: "#e74c3c",
  flat: "#468cd3",
};

const rarityTextStyle = (color) => {
  const c = color || "#fff";
  return c.includes("gradient(")
    ? { background: c, backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }
    : { color: c, WebkitTextFillColor: c };
};

const UnitAvatar = memo(function UnitAvatar({ unit, name, size = "md" }) {
  const thumbnailMap = useThumbnailMap();
  if (!unit) {
    return <div className={`review-avatar review-avatar--${size} is-unknown`}><span>?</span></div>;
  }
  return (
    <div className={`review-avatar review-avatar--${size}`} style={getUnitBorder(unit)}>
      <img
        loading="lazy"
        src={getImageSrc(unit.image, thumbnailMap)}
        onError={(e) => handleImageError(e, unit.image)}
        alt={name}
      />
    </div>
  );
});

const UnitName = memo(function UnitName({ unit, name, className = "" }) {
  return (
    <span className={`review-unit-name ${className}`.trim()}
      style={unit ? rarityTextStyle(unit.color) : undefined}>
      {name}
    </span>
  );
});

function useElementWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setWidth(Math.round(el.getBoundingClientRect().width));
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

function ReviewChart({ points }) {
  const wrapRef = useRef(null);
  const width = useElementWidth(wrapRef);
  const [hover, setHover] = useState(null);

  const W = Math.max(280, width || 600);
  const isMobile = W <= 600;
  const H = isMobile ? 240 : 280;
  const PAD = { top: 26, right: 18, bottom: 34, left: isMobile ? 42 : 52 };

  useEffect(() => { setHover(null); }, [points]);

  const plot = useMemo(() => {
    if (!points.length) return null;
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    const xs = points.map((p) => p.x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const spanX = maxX - minX;

    const { yMin, yMax, ticks: yTicks } = buildYAxis(points.map((p) => p.y));

    const toX = (x) => (spanX ? PAD.left + ((x - minX) / spanX) * innerW : PAD.left + innerW / 2);
    const toY = (y) => PAD.top + innerH - ((y - yMin) / (yMax - yMin || 1)) * innerH;

    const pts = points.map((p) => ({ ...p, px: toX(p.x), py: toY(p.y) }));

    const xCount = spanX ? (isMobile ? 4 : 7) : 1;
    const xTicks = Array.from({ length: xCount }, (_, i) => {
      const t = xCount === 1 ? minX : minX + (spanX * i) / (xCount - 1);
      return { x: toX(t), label: formatShortDate(t) };
    });

    const baseY = PAD.top + innerH;
    const area = pts.length > 1
      ? `M ${pts[0].px},${baseY} ${pts.map((p) => `L ${p.px},${p.py}`).join(" ")} L ${pts[pts.length - 1].px},${baseY} Z`
      : "";

    return { pts, yTicks, xTicks, area, toY, innerH };
  }, [points, W, H, isMobile]);

  const handleMove = (e) => {
    if (!plot) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    let best = plot.pts[0];
    let bestDist = Infinity;
    plot.pts.forEach((p) => {
      const d = Math.abs(p.px - mx);
      if (d < bestDist) { bestDist = d; best = p; }
    });
    setHover(best);
  };

  const colorFor = (p, prev) => {
    if (!prev) return CHART_COLORS.accent;
    return p.y > prev.y ? CHART_COLORS.up : p.y < prev.y ? CHART_COLORS.down : CHART_COLORS.flat;
  };

  const showLabels = plot && !isMobile && plot.pts.length <= 12;

  return (
    <div className="review-chart-wrap" ref={wrapRef}>
      {!plot ? (
        <div className="review-chart-empty">NO VALUE DATA FOR THIS UNIT</div>
      ) : (
        <>
          <svg
            className="review-chart-svg"
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            onPointerMove={handleMove}
            onPointerDown={handleMove}
            onPointerLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id="review-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.accent} stopOpacity="0.3" />
                <stop offset="100%" stopColor={CHART_COLORS.accent} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {plot.yTicks.map((v, i) => (
              <g key={`y-${v}`}>
                <line x1={PAD.left} x2={W - PAD.right} y1={plot.toY(v)} y2={plot.toY(v)}
                  stroke={i === 0 ? "#2a3e50" : "#243545"} strokeWidth="1" />
                <text x={PAD.left - 8} y={plot.toY(v) + 4} textAnchor="end"
                  fill="#9aa8b4" fontSize="10">{formatAxisValue(v)}</text>
              </g>
            ))}

            {plot.xTicks.map((t, i) => (
              <text key={`x-${i}`} x={t.x} y={H - 12}
                textAnchor={plot.xTicks.length === 1 ? "middle" : i === 0 ? "start" : i === plot.xTicks.length - 1 ? "end" : "middle"}
                fill="#9aa8b4" fontSize="10">{t.label}</text>
            ))}

            {plot.area && <path d={plot.area} fill="url(#review-area-grad)" />}

            {plot.pts.map((p, i) => {
              if (i === 0) return null;
              const prev = plot.pts[i - 1];
              return (
                <line key={`s-${i}`} x1={prev.px} y1={prev.py} x2={p.px} y2={p.py}
                  stroke={colorFor(p, prev)} strokeWidth="2.5" strokeLinecap="round" />
              );
            })}

            {plot.pts.map((p, i) => {
              const col = colorFor(p, plot.pts[i - 1]);
              const isLast = i === plot.pts.length - 1;
              return (
                <g key={`p-${i}`}>
                  {isLast && <circle cx={p.px} cy={p.py} r="9" fill={col} opacity="0.15" />}
                  <circle cx={p.px} cy={p.py} r={isLast ? 5 : isMobile ? 3.5 : 3}
                    fill={isLast ? col : "#0a0a0a"} stroke={col} strokeWidth="2" />
                  {showLabels && (
                    <text x={p.px} y={p.py - 10} textAnchor="middle" fill="#ecf0f1" fontSize="10">{p.label}</text>
                  )}
                </g>
              );
            })}

            {hover && (
              <>
                <line x1={hover.px} x2={hover.px} y1={PAD.top} y2={PAD.top + plot.innerH}
                  stroke={CHART_COLORS.accent} strokeWidth="1" strokeDasharray="3,4" opacity="0.5" />
                <circle cx={hover.px} cy={hover.py} r="5" fill={CHART_COLORS.accent} />
              </>
            )}
          </svg>

          {hover && (
            <div
              className="review-chart-tooltip"
              style={{ left: Math.min(Math.max(hover.px, 80), W - 80), top: hover.py }}
            >
              <div className="review-chart-tooltip-date">{fmtDate(new Date(hover.x))}</div>
              <div>VAL: {hover.label}</div>
              <div>STATUS: <span style={{ color: getStatusColor(hover.status) }}>{hover.status}</span></div>
              <div>DEMAND: {hover.demand}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function InsightPanel({ tab, reports, units, query, onQuery }) {
  const [limit, setLimit] = useState(ROWS_PAGE);
  const sorted = useMemo(() => [...reports].sort(tab.sort), [reports, tab]);
  const tops = useMemo(
    () => sorted.slice(0, 4).map((r) => ({ r, unit: findReviewUnit(units, r.name) })),
    [sorted, units]
  );
  const allRows = useMemo(() => {
    const q = query.trim().toUpperCase();
    return sorted
      .slice(4)
      .map((r, i) => ({ r, rank: i + 5 }))
      .filter(({ r }) => !q || r.name.toUpperCase().includes(q));
  }, [sorted, query]);
  const rows = useMemo(
    () => allRows.slice(0, limit).map((row) => ({ ...row, unit: findReviewUnit(units, row.r.name) })),
    [allRows, limit, units]
  );

  return (
    <div className="review-insight">
      <div className="review-insight-title">{tab.title}</div>
      <div className="review-insight-desc">{tab.desc}</div>

      <div className="review-top-four">
        {tops.map(({ r, unit }, idx) => {
          return (
            <div
              key={r.name}
              className={`review-top-item${unit ? " has-rarity-border" : ""}`}
              style={{
                "--rank-color": RANK_COLORS[idx],
                ...(unit ? { "--card-border": getUnitBorder(unit).background } : null),
              }}
            >
              <UnitAvatar unit={unit} name={r.name} size="md" />
              <div className="review-top-body">
                <span className="review-rank-label">RANK #{idx + 1}</span>
                <UnitName unit={unit} name={r.name} />
                <span className="review-path-label">{tab.topPath(r)}</span>
              </div>
              <span className={`review-top-value ${tab.tone(r)}`}>{tab.value(r)}</span>
            </div>
          );
        })}
      </div>

      {sorted.length > 4 && (
        <>
          <input
            type="text"
            className="review-search-input"
            placeholder="SEARCH UNIT..."
            autoComplete="off"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
          <div className="review-table-wrap">
            <table className="review-table">
              <thead>
                <tr><th>#</th><th>UNIT</th><th>HISTORY</th><th>{tab.col}</th></tr>
              </thead>
              <tbody>
                {rows.map(({ r, rank, unit }) => {
                  return (
                    <tr key={r.name}>
                      <td data-label="RANK" className="review-rank-cell">{rank}</td>
                      <td data-label="UNIT">
                        <div className="review-unit-cell">
                          <UnitAvatar unit={unit} name={r.name} size="sm" />
                          <UnitName unit={unit} name={r.name} />
                        </div>
                      </td>
                      <td data-label="HISTORY">{tab.rowPath(r)}</td>
                      <td data-label={tab.col} className={tab.tone(r)}>{tab.value(r)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {allRows.length > rows.length && (
            <button
              type="button"
              className="review-tab review-more"
              onClick={() => setLimit(Infinity)}
            >
              SHOW EVERYTHING ({allRows.length - rows.length} MORE)
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function Review() {
  const thumbnailMap = useWikiImages();
  const [logs, setLogs] = useState(null);
  const [units, setUnits] = useState({});
  const [failed, setFailed] = useState(false);
  const [initial] = useState(getInitialReview);
  const [year, setYear] = useState(initial.year);
  const [tabId, setTabId] = useState(REVIEW_TABS[0].id);
  const [unit, setUnit] = useState("");
  const [queries, setQueries] = useState({});
  const [afterAdjustment, setAfterAdjustment] = useState(initial.afterAdjustment);

  const [settled, setSettled] = useState(false);
  const loaded = logs !== null;
  useEffect(() => {
    if (!loaded) return undefined;
    const t = setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(t);
  }, [loaded]);

  const goTo = useCallback((nextYear, nextAdjustment) => {
    const adj = nextYear === ADJUSTMENT_YEAR && nextAdjustment;
    setYear(nextYear);
    setAfterAdjustment(adj);
    const path = reviewPath(nextYear, adj);
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
  }, []);

  useEffect(() => {
    const canonical = reviewPath(initial.year, initial.afterAdjustment);
    if (window.location.pathname !== canonical && !parseReviewPath(window.location.pathname)) {
      window.history.replaceState(null, "", canonical);
    }
    const onPop = () => {
      const parsed = parseReviewPath(window.location.pathname);
      if (!parsed) return;
      setYear(parsed.year);
      setAfterAdjustment(parsed.afterAdjustment);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [initial]);

  useEffect(() => {
    let cancelled = false;
    const logsReq = fetch(LOGS_URL)
      .then((r) => r.json())
      .then((data) => ({ data: Array.isArray(data) ? data : [], failed: false }))
      .catch((e) => { console.error(e); return { data: [], failed: true }; });
    const unitsReq = fetch(UNITS_URL)
      .then((r) => r.json())
      .then(buildReviewUnits)
      .catch((e) => { console.error(e); return {}; });
    Promise.all([logsReq, unitsReq]).then(([l, u]) => {
      if (cancelled) return;
      setUnits(u);
      setFailed(l.failed);
      setLogs(l.data);
    });
    return () => { cancelled = true; };
  }, []);

  const yearLogs = useMemo(
    () => filterLogsByYear(logs, year, { afterAdjustment }),
    [logs, year, afterAdjustment]
  );
  const market = useMemo(() => buildMarketData(yearLogs), [yearLogs]);
  const reports = useMemo(() => buildReviewReports(market), [market]);
  const unitNames = useMemo(() => Object.keys(market).sort(), [market]);

  const activeUnit = unitNames.includes(unit) ? unit : unitNames[0];
  const activeInfo = activeUnit ? findReviewUnit(units, activeUnit) : null;
  const activeReport = useMemo(() => reports.find((r) => r.name === activeUnit) || null, [reports, activeUnit]);
  const history = activeUnit ? market[activeUnit] : null;
  const chartPoints = useMemo(() => (history || []).filter((h) => h.y > 0), [history]);
  const last = history ? history[history.length - 1] : null;

  const tab = REVIEW_TABS.find((t) => t.id === tabId) || REVIEW_TABS[0];
  const inProgress = year === new Date().getFullYear();

  if (logs === null) return <LoadingScreen text="LOADING LOGS..." />;

  const stats = last ? [
    ["ACTUAL STATUS", last.status, getStatusColor(last.status)],
    ["ACTUAL DEMAND", last.demand, "#468cd3"],
    ["ACTUAL VALUE", last.label, "#2ecc71"],
    ["TOTAL LOGS", history.length, "#9b59b6"],
  ] : [];

  return (
    <ThumbnailMapProvider value={thumbnailMap}>
      <div className={`review-page${settled ? " is-settled" : ""}`}>
        <div className="review-years" role="group" aria-label="Review year">
          {REVIEW_YEARS.map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={y === year}
              className={`review-year-btn${y === year ? " is-active" : ""}`}
              style={{ "--accent": getYearColor(y) }}
              onClick={() => goTo(y, false)}
            >
              {y} REVIEW
            </button>
          ))}
        </div>

        {year === 2026 && (
          <div
            className="review-tab-menu review-range-toggle"
            role="group"
            aria-label="2026 review range"
            style={{ marginBottom: 16 }}
          >
            <button
              type="button"
              aria-pressed={!afterAdjustment}
              className={`review-tab${!afterAdjustment ? " is-active" : ""}`}
              style={{ "--accent": "#f39c12" }}
              onClick={() => goTo(year, false)}
            >
              FROM START
            </button>
            <button
              type="button"
              aria-pressed={afterAdjustment}
              className={`review-tab${afterAdjustment ? " is-active" : ""}`}
              style={{ "--accent": "#f39c12" }}
              onClick={() => goTo(year, true)}
            >
              AFTER GENERAL ADJUSTMENT
            </button>
          </div>
        )}

        {inProgress && <div className="review-year-note">YEAR IN PROGRESS · DATA UPDATES AS NEW LOGS ARRIVE</div>}

        {failed && <div className="review-empty">COULD NOT LOAD THE LOGS. TRY AGAIN LATER.</div>}

        {!failed && yearLogs.length === 0 && (
          <div className="review-empty">
            <div className="review-empty-title">
              NO DATA FOR {year}{year === 2026 && afterAdjustment ? " AFTER ADJUSTMENT" : ""}
            </div>
            <div className="review-empty-text">
              {year === 2026 && afterAdjustment
                ? "No log entries were found after the general value adjustment."
                : "No log entries were found for this year."}
            </div>
          </div>
        )}

        {yearLogs.length > 0 && (
          <div className="review-app">
            <div
              className="review-section review-spotlight"
              style={activeInfo ? { "--card-border": getUnitBorder(activeInfo).background } : undefined}
            >
              <select
                className="review-select"
                value={activeUnit || ""}
                onChange={(e) => setUnit(e.target.value)}
                aria-label="Unit"
              >
                {unitNames.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>

              <div className="review-spotlight-head">
                <UnitAvatar unit={activeInfo} name={activeUnit} size="lg" />
                <div className="review-spotlight-info">
                  <UnitName unit={activeInfo} name={activeUnit} className="review-spotlight-name" />
                  {activeInfo && (
                    <span
                      className="review-rarity-chip"
                      style={{ ...getUnitBorder(activeInfo, "#0f1720"), borderColor: "transparent" }}
                    >
                      <span className="review-rarity-text" style={rarityTextStyle(activeInfo.color)}>
                        {formatRarity(activeInfo.rarity)}
                      </span>
                    </span>
                  )}
                  {activeReport && (
                    <div className="review-chips">
                      <span className={`review-chip ${activeReport.change >= 0 ? "up" : "down"}`}>
                        {activeReport.change >= 0 ? "▲" : "▼"} {Math.abs(activeReport.change).toFixed(1)}%
                      </span>
                      <span className="review-chip review-chip--path">{activeReport.start} ➔ {activeReport.end}</span>
                    </div>
                  )}
                </div>
              </div>

              <ReviewChart points={chartPoints} />

              {last && (
                <div className="review-quick-stats">
                  {stats.map(([label, value, color]) => (
                    <div key={label} className="review-stat-box" style={{ "--stat-color": color }}>
                      <div className="review-stat-label">{label}</div>
                      <div className="review-stat-val">{value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="review-tab-menu" role="tablist">
              {REVIEW_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={t.id === tab.id}
                  className={`review-tab${t.id === tab.id ? " is-active" : ""}`}
                  style={{ "--accent": t.accent }}
                  onClick={() => setTabId(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="review-section review-section--insight" style={{ "--accent": tab.accent }}>
              <InsightPanel
                key={tab.id}
                tab={tab}
                reports={reports}
                units={units}
                query={queries[tab.id] || ""}
                onQuery={(v) => setQueries((q) => ({ ...q, [tab.id]: v }))}
              />
            </div>
          </div>
        )}
      </div>
    </ThumbnailMapProvider>
  );
}