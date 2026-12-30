import { RARITIES_CONFIG, SHINY_GRAD, STATUS_CONFIG } from "./constants";

const normRarity = (rarity) => (rarity || "").toString().trim().toLowerCase();

export const getRarityConfig = (rarity) => RARITIES_CONFIG[normRarity(rarity)] || null;

export const rarityGradient = (rarity, fallback = "#222") =>
  getRarityConfig(rarity)?.gradient || fallback;

export const rarityColor = (rarity, fallback = "#888") =>
  getRarityConfig(rarity)?.color || fallback;

export const rarityOrder = (rarity) => getRarityConfig(rarity)?.order ?? 99;
export const byRarityOrder = (a, b) => rarityOrder(a) - rarityOrder(b);

export const getBorderGradient = (name, rarity) =>
  (name || "").toLowerCase().includes("shiny") ? SHINY_GRAD : rarityGradient(rarity);

export const groupByRarity = (items, getRarity) => {
  const buckets = new Map();
  (items || []).forEach((item) => {
    const rarity = normRarity(getRarity(item)) || "unknown";
    if (!buckets.has(rarity)) buckets.set(rarity, []);
    buckets.get(rarity).push(item);
  });
  return [...buckets.entries()].sort(([a], [b]) => rarityOrder(a) - rarityOrder(b));
};

export const getStateColor = (state) => {
  const key = typeof state === "string" ? state : state?.name ?? state?.color;
  return STATUS_CONFIG[key]?.color || "#a0a0a0";
};

export const getRarityBorderCSS = (unit, isShiny, bg = "#000000") => {
  if (unit.specialBorder) return unit.specialBorder;
  const rarity = unit.secondaryRarity || unit.rarity;
  const gradient = isShiny ? SHINY_GRAD : rarityGradient(rarity, "linear-gradient(#888,#888)");
  return `linear-gradient(${bg}, ${bg}) padding-box, ${gradient} border-box`;
};