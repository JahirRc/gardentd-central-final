import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { findBySlug, readLegacyQuery, toSlug } from "../utils/url";

const normalize = (value) => String(value ?? "").trim().toLowerCase();

export function useUrlEntity({ entities, resolve, aliases, onSelect, onClear, basePath }) {
  const params = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const slug = params.slug ? normalize(params.slug) : null;

  const resolveRef = useRef(resolve);
  const aliasesRef = useRef(aliases);
  const onSelectRef = useRef(onSelect);
  const onClearRef = useRef(onClear);
  resolveRef.current = resolve;
  aliasesRef.current = aliases;
  onSelectRef.current = onSelect;
  onClearRef.current = onClear;

  useEffect(() => {
    if (slug) return;
    const legacy = readLegacyQuery(search);
    if (legacy) navigate(`${basePath}/${toSlug(legacy)}`, { replace: true });
  }, [slug, search, basePath, navigate]);

  useEffect(() => {
    if (!slug) {
      onClearRef.current && onClearRef.current();
      return;
    }
    if (!entities || entities.length === 0) return;
    const found = findBySlug(
      entities,
      slug,
      (e) => normalize(resolveRef.current(e)),
      aliasesRef.current ? (e) => aliasesRef.current(e).map(normalize) : undefined
    );
    if (found) onSelectRef.current(found);
    else onClearRef.current && onClearRef.current();
  }, [slug, entities]);

  const open = useCallback(
    (entity) => navigate(`${basePath}/${normalize(resolveRef.current(entity))}`),
    [basePath, navigate]
  );

  const close = useCallback(() => navigate(basePath), [basePath, navigate]);

  return { slug, open, close };
}