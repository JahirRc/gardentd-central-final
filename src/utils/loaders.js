export const toArray = (json) => {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (json && typeof json === "object") {
    return Object.values(json).flat().filter((x) => x && typeof x === "object");
  }
  return [];
};

export const fetchJson = (url, fallback = null) =>
  fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .catch(() => fallback);

export const fetchEntity = (url, fallback = []) =>
  fetchJson(url, fallback).then((json) => json?.data ?? json ?? fallback);

export const fetchArray = (url) => fetchJson(url, []).then(toArray);