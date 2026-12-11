import React from 'react';

export default function SearchFilterBar({
  query,
  onQueryChange,
  categories,
  selectedCategory,
  onSelectCategory,
  onlyFavorites,
  onToggleOnlyFavorites
}) {
  return (
    <search aria-label="Filter games catalogue">
      <div className="filter-bar">
        <div className="search-box">
          <label htmlFor="portal-search" className="skip-link" style={{ position: 'static', background: 'transparent', color: 'var(--text-muted)', padding: 0 }}>
            Search games:
          </label>
          <input
            id="portal-search"
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search by title, genre, or mechanic..."
            autoComplete="off"
          />
        </div>

        <div className="cat-pills" role="group" aria-label="Categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className="pill-btn"
              aria-pressed={selectedCategory === cat}
              onClick={() => onSelectCategory(cat)}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            className="pill-btn"
            aria-pressed={onlyFavorites}
            onClick={onToggleOnlyFavorites}
          >
            ♥ Favourites
          </button>
        </div>
      </div>
    </search>
  );
}
