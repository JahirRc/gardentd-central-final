import React from "react";
import "../../styles/filters.css";

export default function FilterHeader({
  searchValue,
  onSearchChange,
  searchPlaceholder = "SEARCH...",
  filtersOpen,
  onToggleFilters,
  hasFilters = true,
  searchExtra,
  children,
}) {
  return (
    <div className="filter-header">
      <div className="filter-section search-section">
        <input
          className="search-input"
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchExtra}
        {hasFilters && (
          <button
            type="button"
            className={`filters-toggle-btn ${filtersOpen ? "active" : ""}`}
            onClick={onToggleFilters}
            aria-label={filtersOpen ? "Hide filters" : "Show filters"}
            aria-expanded={filtersOpen}
          >
            <svg className="filters-toggle-icon" viewBox="0 0 24 24" fill="none">
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
      {hasFilters && (
        <div className={`filters-collapsible ${filtersOpen ? "open" : ""}`}>
          <div className="filters-collapsible-inner">{children}</div>
        </div>
      )}
    </div>
  );
}