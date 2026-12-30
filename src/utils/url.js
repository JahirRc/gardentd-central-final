export const toSlug = (name) => {
  if (!name) return "";
  return String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

export const toUrlSlug = (name) => {
  if (!name) return "";
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");
};

export const simpleSlug = (name) => {
  if (!name) return "";
  return name.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, "-");
};

export const formatPresentLinkId = (name) => toUrlSlug(name);

export const buildItemLinkId = (item, tabKey) => {
  if (!item?.name) return "";
  let slug = toSlug(item.name);
  if (tabKey === "chips" && item.rarity) {
    slug += `-${toSlug(item.rarity.toString())}`;
  }
  return slug;
};

export const buildCosmeticLinkId = (entity, tabKey) => {
  const slug = toSlug(entity?.name);
  return slug && tabKey === "skins" ? `${slug}-skin` : slug;
};
export const buildEnemyLinkId = (entity) => toSlug(entity?.name);

const nameOf = (entity) => entity?.name ?? entity?.item?.name;

const defaultAliases = (e) => [simpleSlug(nameOf(e)), toUrlSlug(nameOf(e))];

export const findBySlug = (
  list,
  slug,
  getId = (e) => toSlug(nameOf(e)),
  getAliases = defaultAliases
) => {
  if (!slug || !Array.isArray(list)) return null;
  const s = slug.toLowerCase();
  return list.find((e) => getId(e) === s) || list.find((e) => getAliases(e).includes(s)) || null;
};

export const readLegacyQuery = (search) => {
  if (!search) return null;
  try {
    if (search.startsWith("?=")) return decodeURIComponent(search.substring(2)) || null;
    const params = new URLSearchParams(search);
    return params.get("id") || params.get("p") || null;
  } catch {
    return null;
  }
};

export const getIdFromURL = () => {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("id") || null;
};

export const pushIdToURL = (id) => {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  id ? url.searchParams.set("id", id) : url.searchParams.delete("id");
  window.history.pushState({}, "", url.toString());
};

export const getQueryEntity = (prefix = "?=") => {
  if (typeof window === "undefined") return null;
  const search = window.location.search;
  if (!search.startsWith(prefix)) return null;
  try {
    return decodeURIComponent(search.substring(prefix.length));
  } catch {
    return null;
  }
};

export const pushQueryEntity = (value, prefix = "?=") => {
  if (typeof window === "undefined") return;
  if (!value) {
    window.history.pushState({}, "", window.location.pathname);
    return;
  }
  const encoded = String(value)
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  const newUrl = `${window.location.pathname}${prefix}${encoded}`;
  window.history.pushState({ path: newUrl }, "", newUrl);
};