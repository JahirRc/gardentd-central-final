import { useState, useEffect, useRef, useMemo, useCallback, memo, createContext, useContext } from "react";
import { RARITIES_CONFIG } from "../../utils/constants";
import { useWikiImages } from "../../hooks/useWikiImages";
import { ThumbnailMapProvider } from "../../contexts/ThumbnailMapContext";
import { getImageSrc, handleImageError } from "../../utils/images";
import {
  parseValueNumeric,
  isSpecialTradeValue,
  hasPlusTradeValue,
  calculateTradeSide,
  formatTradeSideTotal,
  evaluateTradeResult,
  formatValue,
  LOOKING_FOR_ITEMS,
  formatTradeText,
  parseTradeText,
  readLocalStorage,
  writeLocalStorage,
  copyOfferLink,
  readOfferFromUrl,
  clearOfferFromUrl,
  useScreenshot,
  latestDateGroup,
  toLocalDay,
  filterByCategory,
  RECENT_CATEGORIES,
} from "../../utils/value";
import { getStateColor, getRarityBorderCSS } from "../../utils/rarity";

const G_SCRIPT_URL = "/gardentd_units.json";
const GARDEN_TD_LOGS_URL = "/gardentd_logs.json";
const ThumbnailMapContext = createContext({});

const SURFACE_DARK = "#0d131c";

const MAIN_RARITIES = ["leaderboard", "exclusive", "godly", "legendary", "low-rarity-valuable", "item"];
const TAB_IDS = ["all", "leaderboard", "exclusive", "godly", "legendary", "low-rarity-valuable", "item", "lookingfor"];
const FIXED_TAB_ORDER = { all: -1, lookingfor: 1000 };
const TAB_ORDER = [...TAB_IDS].sort((a, b) => {
  const oa = FIXED_TAB_ORDER[a] ?? RARITIES_CONFIG[a]?.order ?? 500;
  const ob = FIXED_TAB_ORDER[b] ?? RARITIES_CONFIG[b]?.order ?? 500;
  return oa - ob;
});

const tabLabel = (tab) => tab === "lookingfor" ? "Looking For" : tab.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
const firstDatePart = (dateStr) => (dateStr ? String(dateStr).split(/[T ]/)[0] : null);

const borderStyle = (unit) => ({ background: getRarityBorderCSS(unit, false, SURFACE_DARK) });

const describeValue = (raw) => (!raw ? "N/A" : String(raw));

const UnitCard = memo(function UnitCard({ unit, onClick, listMode = false }) {
  const thumbnailMap = useContext(ThumbnailMapContext);
  const [showDemandText, setShowDemandText] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!listMode || unit.isLookingFor || typeof ResizeObserver === "undefined") return;
    const el = cardRef.current;
    if (!el) return;
    const observer = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect?.width || 0;
      setShowDemandText(width >= 100);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [listMode, unit.isLookingFor]);

  if (unit.isLookingFor) {
    return (
      <div onClick={onClick} className={`looking-for-card lf-${unit.lfType}`}>
        <div>{unit.text}</div>
      </div>
    );
  }

  return (
    <div onClick={onClick} className="unit-card-wrapper">
      <div ref={cardRef} className="unit-card" title={unit.name} data-rarity={unit.rarity} style={borderStyle(unit)}>
        <img loading="lazy" src={getImageSrc(unit.image, thumbnailMap) || undefined} onError={e => handleImageError(e, unit.image)} alt={unit.name} className="unit-card-image" />
        {listMode && unit.quantity > 1 && <div className="unit-quantity">{formatValue(unit.quantity)}</div>}
        {listMode && (
          <div className="tooltip-bar">
            <span className="tooltip-state-dot" style={{ backgroundColor: getStateColor(unit.state) }} />
            {showDemandText && <span className="tooltip-demand-text">{unit.demand}</span>}
          </div>
        )}
      </div>
    </div>
  );
});

const ModalUnitCard = memo(function ModalUnitCard({ unit, onSelect, hidden = false }) {
  const thumbnailMap = useContext(ThumbnailMapContext);
  return (
    <div onClick={() => onSelect(unit)} className={`modal-unit-card${hidden ? " is-hidden" : ""}`} style={borderStyle(unit)}>
      <img loading="lazy" decoding="async" src={getImageSrc(unit.image, thumbnailMap) || undefined} onError={e => handleImageError(e, unit.image)} alt={unit.name} className="modal-unit-image" />
    </div>
  );
});

function ToolbarIcon({ name, copied = false }) {
  if (copied) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="#2ecc71" />
      </svg>
    );
  }
  return <img src={`/icons/${name}.png`} alt="" className="toolbar-icon" />;
}

function InfoCard({ label, children }) {
  return (
    <div className="info-card">
      <h4 className="info-card-label">{label}</h4>
      {children}
    </div>
  );
}

function TradeSide({ sideId, label, units, total, onAdd, onRemove, titleGradient }) {
  return (
    <div id={sideId} className="trade-side">
      <div className="trade-panel">
        <div className="trade-title" style={{ background: titleGradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{label}</div>
        <div onClick={onAdd} className="add-unit-button"><img src="/icons/plus.png" alt="Add unit" className="add-unit-icon" /></div>
      </div>
      <div className="trade-unit-grid">
        {units.map(unit => <UnitCard key={unit.unitId} unit={unit} listMode onClick={() => onRemove(unit.unitId)} />)}
      </div>
      <div className="trade-total">
        <div className="trade-total-content"><span>{total}</span></div>
      </div>
    </div>
  );
}

const rarityOrder = (unit) => RARITIES_CONFIG[unit.rarity]?.order ?? Infinity;
const byRarityOrder = (a, b) => rarityOrder(a) - rarityOrder(b);
const addedAtKey = (unit) => unit.addedAt || "9999";
const byOrder = (a, b) => byRarityOrder(a, b) || addedAtKey(a).localeCompare(addedAtKey(b));
const latestSorted = (units, field) => {
  const group = latestDateGroup(units, field);
  return { ...group, units: [...group.units].sort(byOrder) };
};

const pairByBase = (units) => {
  const groups = new Map();
  units.forEach(u => {
    const key = u.rarity + ":" + u.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(u);
  });
  return [...groups.entries()];
};

function RecentGrid({ units }) {
  return (
    <div className="recent-grid">
      {pairByBase(units).map(([key, group]) => (
        <div key={key} className="recent-pair">
          {group.map(u => <div key={u.id} className="recent-tile"><UnitCard unit={u} listMode /></div>)}
        </div>
      ))}
    </div>
  );
}

function RecentBlock({ title, date, units }) {
  return (
    <div className="recent-block">
      <div className="recent-block-header">
        <h3 className="recent-block-title">{title}</h3>
        <span className="recent-block-date">{date}</span>
      </div>
      {units.length === 0 && <p className="recent-empty">Nothing in this category.</p>}
      {units.length > 0 && <RecentGrid units={units} />}
    </div>
  );
}

function RecentSection({ unitsData, logsData }) {
  const [tab, setTab] = useState("units");

  const allUnits = useMemo(() => Object.values(unitsData).flat(), [unitsData]);

  const updatedUnits = useMemo(() => {
    const latestByName = new Map();
    for (const log of logsData) {
      const name = String(log?.updatedData?.texts ?? log?.previousData?.texts ?? "").trim().toLowerCase();
      const day = toLocalDay(log?.timestamp);
      if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(day || "")) continue;
      const prev = latestByName.get(name);
      if (!prev || day > prev) latestByName.set(name, day);
    }

    return allUnits.map(u => {
      const byName = latestByName.get(String(u.name || "").trim().toLowerCase());
      return { ...u, lastUpdate: byName || u.lastUpdate || null };
    });
  }, [allUnits, logsData]);

  const updated = useMemo(() => latestSorted(updatedUnits, "lastUpdate"), [updatedUnits]);
  const added = useMemo(() => latestSorted(allUnits, "addedDate"), [allUnits]);

  if (!allUnits.length) return null;

  return (
    <section className="recent-sections">
      <div className="recent-tabs">
        {RECENT_CATEGORIES.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`recent-tab${tab === key ? " is-active" : ""}`}>{label}</button>
        ))}
      </div>
      <RecentBlock title="Recently Updated" date={updated.date} units={filterByCategory(updated.units, tab)} />
      <RecentBlock title="Recently Added" date={added.date} units={filterByCategory(added.units, tab)} />
    </section>
  );
}

export default function Calculator() {
  const thumbnailMap = useWikiImages();
  const [unitsData, setUnitsData] = useState({});
  const [logsData, setLogsData] = useState([]);
  const [leftUnits, setLeftUnits] = useState([]);
  const [rightUnits, setRightUnits] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [qtyModalOpen, setQtyModalOpen] = useState(false);
  const [currentSide, setCurrentSide] = useState("left");
  const [currentUnit, setCurrentUnit] = useState(null);
  const [initialLoadSelectOpen, setInitialLoadSelectOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const savedSettings = readLocalStorage("fnaftd2_settings", {});
  const [initialLoadPreset, setInitialLoadPreset] = useState(() => savedSettings.initialLoadPreset || "");
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [presets, setPresets] = useState(() => readLocalStorage("fnaftd2_presets", {}));
  const [presetModalMode, setPresetModalMode] = useState(null);
  const [presetNameInput, setPresetNameInput] = useState("");
  const [pasteTradeText, setPasteTradeText] = useState("");
  const [presetActionMsg, setPresetActionMsg] = useState("");
  const didInitialLoadRef = useRef(false);
  const [copiedFlash, setCopiedFlash] = useState(null);
  const [linkCopiedFlash, setLinkCopiedFlash] = useState(false);
  const searchRef = useRef(null);
  const screenshot = useScreenshot();

  useEffect(() => {
    async function fetchData() {
      try {
        const [unitsRes, logsRes] = await Promise.all([
          fetch(G_SCRIPT_URL),
          fetch(GARDEN_TD_LOGS_URL).catch(() => null),
        ]);
        const data = await unitsRes.json();
        const list = Array.isArray(data) ? data : Object.values(data);

        const ud = {};
        for (const item of list) {
          const rarity = (item.rarity || "").toLowerCase();
          if (!rarity) continue;

          const key = item.unitKey || item.texts || "";
          const name = item.texts || key;

          const entry = {
            id: key,
            name,
            rarity,
            image: item.image,
            demand: item.demands,
            value: item.values,
            state: item.status,
            lastUpdate: toLocalDay(item.edited_date),
            addedDate: firstDatePart(item.added_date),
            addedAt: item.added_date || null,
          };

          if (!ud[rarity]) ud[rarity] = [];
          ud[rarity].push(entry);
        }

        setUnitsData(ud);

        if (logsRes && logsRes.ok) {
          const rawLogs = await logsRes.json();
          setLogsData(Array.isArray(rawLogs) ? rawLogs : []);
        }
      } catch (e) {
        console.error(e);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    writeLocalStorage("fnaftd2_settings", { initialLoadPreset });
    writeLocalStorage("fnaftd2_presets", presets);
  }, [initialLoadPreset, presets]);

  useEffect(() => {
    if (didInitialLoadRef.current || Object.keys(unitsData).length === 0) return;
    didInitialLoadRef.current = true;
    const sharedOffer = readOfferFromUrl(getKnownIds());
    if (sharedOffer) {
      applyPreset(sharedOffer);
      clearOfferFromUrl();
      return;
    }
    if (initialLoadPreset && presets[initialLoadPreset]) applyPreset(presets[initialLoadPreset]);
  }, [unitsData, initialLoadPreset, presets]);

  function copyTradeText(mode) {
    navigator.clipboard.writeText(formatTradeText(leftUnits, rightUnits, mode)).catch((err) => console.error("Failed to copy:", err));
    setCopiedFlash(mode);
    setTimeout(() => setCopiedFlash(null), 1500);
  }

  function getKnownIds() {
    return Object.values(unitsData).flat().map(u => u.id);
  }

  async function copyOffer() {
    const ok = await copyOfferLink(toMinimalSide(leftUnits), toMinimalSide(rightUnits));
    if (!ok) return;
    setLinkCopiedFlash(true);
    setTimeout(() => setLinkCopiedFlash(false), 1500);
  }

  function computeEntryFromUnit(unit, qty) {
    return {
      unitId: unit.id,
      id: unit.id,
      name: unit.name,
      value: unit.value,
      numericValue: parseValueNumeric(unit.value),
      numericDemand: parseFloat(unit.demand) || 0,
      isSpecial: isSpecialTradeValue(unit.value),
      isPlus: hasPlusTradeValue(unit.value),
      quantity: qty,
      rarity: unit.rarity,
      state: unit.state,
      demand: unit.demand,
      image: unit.image,
    };
  }

  function toMinimalSide(units) {
    return units.map(u => {
      if (u.isLookingFor) return { lf: true, id: u.id, lfType: u.lfType, text: u.text };
      return { id: u.id, qty: u.quantity };
    });
  }

  function fromMinimalSide(list) {
    if (!Array.isArray(list)) return [];
    const flat = Object.values(unitsData).flat();
    return list.map(item => {
      if (item.lf) {
        const lfDef = LOOKING_FOR_ITEMS.find(it => it.id === item.id);
        if (!lfDef) return null;
        return { unitId: item.id, id: item.id, isLookingFor: true, lfType: lfDef.type, text: lfDef.text, name: lfDef.text };
      }
      const unit = flat.find(u => u.id === item.id);
      if (!unit) return null;
      return computeEntryFromUnit(unit, item.qty || 1);
    }).filter(Boolean);
  }

  function applyPreset(preset) {
    setLeftUnits(fromMinimalSide(preset.left));
    setRightUnits(fromMinimalSide(preset.right));
  }

  function savePreset(name) {
    const trimmed = (name || "").trim();
    if (!trimmed) return;
    setPresets(prev => ({ ...prev, [trimmed]: { left: toMinimalSide(leftUnits), right: toMinimalSide(rightUnits) } }));
    setPresetNameInput("");
    setPresetActionMsg(`Preset "${trimmed}" saved.`);
    setTimeout(() => setPresetActionMsg(""), 2000);
    setPresetModalMode(null);
  }

  function loadPreset(name) {
    const p = presets[name];
    if (!p) return;
    applyPreset(p);
    setPresetModalMode(null);
  }

  function deletePreset(name) {
    setPresets(prev => { const next = { ...prev }; delete next[name]; return next; });
    if (initialLoadPreset === name) setInitialLoadPreset("");
  }

  function loadFromPastedText() {
    const parsed = parseTradeText(pasteTradeText, { units: Object.values(unitsData).flat(), makeEntry: computeEntryFromUnit });
    if (!parsed) { alert("Could not parse the pasted text. Make sure it has the correct format."); return; }
    setLeftUnits(parsed.leftUnits);
    setRightUnits(parsed.rightUnits);
    setPasteTradeText("");
    setPresetModalMode(null);
  }

  function openModal(side) { setCurrentSide(side); setModalOpen(true); setActiveTab("all"); setSearchQuery(""); }

  const openQtyModal = useCallback((unit) => {
    setCurrentUnit(unit); setQuantity(1);
    setQtyModalOpen(true); setModalOpen(false);
  }, []);

  function confirmQuantity() {
    if (!quantity || quantity <= 0) { alert("Please enter a valid quantity."); return; }
    const unit = currentUnit;
    const entry = computeEntryFromUnit(unit, quantity);
    const setter = currentSide === "left" ? setLeftUnits : setRightUnits;
    setter(prev => {
      const existing = prev.find(u => u.unitId === entry.unitId);
      if (existing) return prev.map(u => u.unitId === entry.unitId ? { ...u, quantity: u.quantity + quantity } : u);
      return [...prev, entry];
    });
    setQtyModalOpen(false); setModalOpen(false); setSearchQuery("");
  }

  function addLookingFor(item) {
    const setter = currentSide === "left" ? setLeftUnits : setRightUnits;
    setter(prev => prev.find(u => u.isLookingFor && u.id === item.id) ? prev : [...prev, { unitId: item.id, id: item.id, isLookingFor: true, lfType: item.type, text: item.text, name: item.text }]);
    setModalOpen(false); setSearchQuery("");
  }

  function removeUnit(side, unitId) {
    const setter = side === "left" ? setLeftUnits : setRightUnits;
    setter(prev => prev.filter(u => u.unitId !== unitId));
  }

  const unitsByTab = useMemo(() => {
    const result = {};
    for (const tab of TAB_ORDER) {
      if (tab === "lookingfor") continue;
      const seenIds = new Set();
      const list = [];
      const rarities = tab === "all" ? MAIN_RARITIES : [tab];
      rarities.forEach(r => (unitsData[r] || []).forEach(u => {
        if (!seenIds.has(u.id)) { seenIds.add(u.id); list.push(u); }
      }));
      result[tab] = list;
    }
    return result;
  }, [unitsData]);

  const searchLower = searchQuery.trim().toLowerCase();
  const unitMatchesSearch = unit => !searchLower || unit.name.toLowerCase().includes(searchLower);

  const left = useMemo(() => calculateTradeSide(leftUnits), [leftUnits]);
  const right = useMemo(() => calculateTradeSide(rightUnits), [rightUnits]);
  const result = useMemo(() => evaluateTradeResult(leftUnits, rightUnits), [leftUnits, rightUnits]);

  const closeUnitModal = () => { setModalOpen(false); setSearchQuery(""); };

  return (
    <ThumbnailMapProvider value={thumbnailMap}>
      <ThumbnailMapContext.Provider value={thumbnailMap}>
        <div className="calculator-page">
          <div className="calc-toolbar">
            <button onClick={() => setSettingsModalOpen(true)} title="Settings" className="calc-button toolbar-button">
              <ToolbarIcon name="config" />
            </button>
            <button onClick={() => copyTradeText("text")} title="Copy trade text" className="calc-button toolbar-button">
              <ToolbarIcon name="copy" copied={copiedFlash === "text"} />
            </button>
            <button style={{ display: "none" }} onClick={() => copyTradeText("discord")} title="Copy trade text for Discord" className="calc-button toolbar-button">
              <ToolbarIcon name="chat" copied={copiedFlash === "discord"} />
            </button>
            <button onClick={copyOffer} title="Copy offer link" disabled={leftUnits.length === 0 && rightUnits.length === 0} className="calc-button toolbar-button">
              <ToolbarIcon name="copy_offer" copied={linkCopiedFlash} />
            </button>
            <div className="screenshot-wrapper">
              <button onClick={() => screenshot.setMenuOpen(v => !v)} title="Take screenshot" disabled={screenshot.busy} className={`calc-button toolbar-button${screenshot.menuOpen ? " is-active" : ""}`}>
                <ToolbarIcon name="screenshoot" />
              </button>
              {screenshot.menuOpen && (
                <>
                  <div onClick={() => screenshot.setMenuOpen(false)} className="screenshot-backdrop" />
                  <div className="calc-menu">
                    <button onClick={() => screenshot.take("left")} className="calc-button menu-item">Trading</button>
                    <button onClick={() => screenshot.take("right")} className="calc-button menu-item">Looking For</button>
                    <button onClick={() => screenshot.take("both")} className="calc-button menu-item">Both + Result</button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div ref={screenshot.bothSidesRef}>
            <div className="trade-sides">
              <TradeSide sideId="left" label="Trading" units={leftUnits} total={formatTradeSideTotal(left)} onAdd={() => openModal("left")} onRemove={id => removeUnit("left", id)} titleGradient="linear-gradient(135deg, #ff0000, #d70a4e)" />
              <TradeSide sideId="right" label="Looking For" units={rightUnits} total={formatTradeSideTotal(right)} onAdd={() => openModal("right")} onRemove={id => removeUnit("right", id)} titleGradient="linear-gradient(135deg, #4a86e8, #8024f5)" />
            </div>
            <div className={`trade-result is-${result.tone}`}>{result.text}</div>
          </div>

          <RecentSection unitsData={unitsData} logsData={logsData} />

          <div className={`modal-outer${modalOpen ? " is-open" : ""}`} onClick={closeUnitModal}>
            <div className="modal-inner" onClick={e => e.stopPropagation()}>
              <div className="modal-search-bar">
                <input ref={searchRef} type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                <span className="modal-close-btn" onClick={closeUnitModal}>×</span>
              </div>
              <div className="modal-body">
                <div className="modal-tabs">
                  {TAB_ORDER.map(tab => {
                    const isActive = activeTab === tab;
                    const grad = tab === "lookingfor" ? undefined
                      : tab === "all" ? `linear-gradient(${SURFACE_DARK},${SURFACE_DARK}) padding-box, linear-gradient(90deg, #a0a0a0, #a0a0a0) border-box`
                      : `linear-gradient(${SURFACE_DARK},${SURFACE_DARK}) padding-box, ${RARITIES_CONFIG[tab]?.gradient} border-box`;
                    return <div key={tab} className={`modal-tab${isActive ? " is-active" : ""}${tab === "lookingfor" ? " is-looking-for" : ""}`} onClick={() => setActiveTab(tab)} style={grad ? { background: grad } : undefined}>{tabLabel(tab)}</div>;
                  })}
                </div>
                <div className={`modal-units-grid${activeTab !== "lookingfor" ? " is-hidden" : ""}`}>
                  {LOOKING_FOR_ITEMS.map(item => (
                    <div key={item.id} onClick={() => addLookingFor(item)} className={`looking-for-option lf-${item.type}`}><div>{item.text}</div></div>
                  ))}
                </div>
                {modalOpen && activeTab !== "lookingfor" && (
                  <div className="modal-units-grid">
                    {(unitsByTab[activeTab] || []).map(unit => <ModalUnitCard key={unit.id + unit.rarity} unit={unit} onSelect={openQtyModal} hidden={!unitMatchesSearch(unit)} />)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {presetModalMode && (
            <div className="calc-overlay" onClick={() => setPresetModalMode(null)}>
              <div className="calc-dialog preset-dialog" onClick={e => e.stopPropagation()}>
                <div className="dialog-header">
                  <h2 className="dialog-title">{presetModalMode === "save" ? "SAVE PRESET" : "LOAD CONFIGURATION"}</h2>
                  <span onClick={() => setPresetModalMode(null)} className="dialog-close">×</span>
                </div>
                {presetModalMode === "save" && (
                  <div className="preset-save-form">
                    <span className="preset-label">Preset name:</span>
                    <input type="text" value={presetNameInput} onChange={e => setPresetNameInput(e.target.value)} placeholder="E.g. My favorite trade" className="calc-input" />
                    <button onClick={() => savePreset(presetNameInput)} className="calc-button is-active full-width-button">Save</button>
                  </div>
                )}
                {presetModalMode === "load" && (
                  <div className="preset-load-section">
                    <div className="preset-list">
                      <span className="preset-label">Select a saved preset:</span>
                      {Object.keys(presets).length === 0 && <span className="preset-empty">No presets saved yet.</span>}
                      {Object.keys(presets).map(name => (
                        <div key={name} className="preset-row">
                          <span className="preset-row-name">{name}</span>
                          <button onClick={() => loadPreset(name)} className="calc-button is-active compact-button">Load</button>
                          <button onClick={() => deletePreset(name)} className="calc-button compact-button danger-button">Delete</button>
                        </div>
                      ))}
                    </div>
                    <div className="preset-paste-section">
                      <span className="preset-label">Or paste the trade text:</span>
                      <textarea value={pasteTradeText} onChange={e => setPasteTradeText(e.target.value)} placeholder={"Trading:\nx1 Name\n\nLooking for:\nx1 Name\n\n(or Discord emoji text)"} className="calc-input preset-paste-textarea" />
                      <button onClick={loadFromPastedText} className="calc-button is-active full-width-button">Load from text</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {presetActionMsg && <div className="calc-toast">{presetActionMsg}</div>}

          {settingsModalOpen && (
            <div className="calc-overlay" onClick={() => setSettingsModalOpen(false)}>
              <div className="calc-dialog" onClick={e => e.stopPropagation()}>
                <div className="dialog-header">
                  <h2 className="dialog-title">SETTINGS</h2>
                  <span onClick={() => setSettingsModalOpen(false)} className="dialog-close">×</span>
                </div>
                <div className="preset-save-form">
                  <div className="settings-actions">
                    <button onClick={() => { setSettingsModalOpen(false); setPresetModalMode("save"); setPresetNameInput(""); }} className="calc-button flex-button">Save Preset</button>
                    <button onClick={() => { setSettingsModalOpen(false); setPresetModalMode("load"); setPasteTradeText(""); }} className="calc-button flex-button">Load Preset</button>
                  </div>
                  <div className="initial-load-box">
                    <span className="settings-row-label">INITIAL LOAD</span>
                    <div>
                      <div onClick={() => setInitialLoadSelectOpen(o => !o)} className={`initial-load-trigger${initialLoadSelectOpen ? " is-open" : ""}`}>
                        <h5 className="select-option-title">{initialLoadPreset || "EMPTY"}</h5>
                        <span className="select-arrow">▼</span>
                      </div>
                      {initialLoadSelectOpen && (
                        <div className="initial-load-menu">
                          <div onClick={() => { setInitialLoadPreset(""); setInitialLoadSelectOpen(false); }} className={`select-option${initialLoadPreset === "" ? " is-selected" : ""}`}>
                            <h5 className="select-option-title">EMPTY</h5>
                          </div>
                          {Object.keys(presets).map(name => (
                            <div key={name} onClick={() => { setInitialLoadPreset(name); setInitialLoadSelectOpen(false); }} className={`select-option${initialLoadPreset === name ? " is-selected" : ""}`}>
                              <h5 className="select-option-title">{name}</h5>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {qtyModalOpen && currentUnit && (
            <div className="calc-overlay" onClick={() => setQtyModalOpen(false)}>
              <div className="calc-dialog" onClick={e => e.stopPropagation()}>
                <div className="dialog-header">
                  <h2 className="dialog-title">{currentUnit.name}</h2>
                  <span onClick={() => setQtyModalOpen(false)} className="dialog-close">×</span>
                </div>
                <div className="qty-info-grid">
                  <InfoCard label="Value"><p className="qty-info-value">{describeValue(currentUnit.value)}</p></InfoCard>
                  <InfoCard label="Demand"><p className="qty-info-value">{currentUnit.demand}</p></InfoCard>
                  <InfoCard label="Status">
                    <p className="qty-info-state">
                      <span className="qty-state-dot" style={{ background: getStateColor(currentUnit.state) }} />
                      {currentUnit.state}
                    </p>
                  </InfoCard>
                </div>
                <div>
                  <h4 className="qty-section-title">Quantity</h4>
                  <input type="number" min="1" value={quantity} onChange={e => setQuantity(parseInt(e.target.value, 10))} className="calc-input" />
                </div>
                <button onClick={confirmQuantity} className="add-unit-confirm">Add Unit</button>
              </div>
            </div>
          )}
        </div>
      </ThumbnailMapContext.Provider>
    </ThumbnailMapProvider>
  );
}