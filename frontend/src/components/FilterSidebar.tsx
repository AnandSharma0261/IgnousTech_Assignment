import { useEffect, useState } from "react";
import { fetchFilterOptions } from "../api/client";
import type { FilterOptions, Filters } from "../api/types";

interface Props {
  filters: Filters;
  onChange: (next: Filters) => void;
  loading: boolean;
  visibleCount: number;
  tier: number;
}

export default function FilterSidebar({ filters, onChange, loading, visibleCount, tier }: Props) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<FilterOptions | null>(null);

  useEffect(() => {
    fetchFilterOptions().then(setOpts).catch(() => setOpts(null));
  }, []);

  if (!open) {
    return (
      <button className="filter-toggle" onClick={() => setOpen(true)} aria-label="Show filters">
        FILTER
      </button>
    );
  }

  return (
    <aside className="sidebar">
      <button className="close" onClick={() => setOpen(false)} aria-label="Hide filters">×</button>
      <h3>Filters</h3>

      <label htmlFor="f-state">State</label>
      <select
        id="f-state"
        value={filters.state ?? ""}
        onChange={(e) => onChange({ ...filters, state: e.target.value || undefined })}
      >
        <option value="">All states</option>
        {opts?.states.map((s) => (
          <option key={s.key} value={s.key}>{s.name}</option>
        ))}
      </select>

      <label htmlFor="f-brand">Brand</label>
      <select
        id="f-brand"
        value={filters.brand ?? ""}
        onChange={(e) => onChange({ ...filters, brand: e.target.value || undefined })}
      >
        <option value="">All brands</option>
        {opts?.brands.map((b) => (
          <option key={b} value={b}>{b}</option>
        ))}
      </select>

      <label htmlFor="f-status">Status</label>
      <select
        id="f-status"
        value={filters.status ?? ""}
        onChange={(e) => onChange({ ...filters, status: e.target.value || undefined })}
      >
        <option value="">All statuses</option>
        {opts?.statuses.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <button className="reset" onClick={() => onChange({})}>Reset filters</button>

      <div className="stats">
        <div>Tier: {tier === 1 ? "Country" : tier === 2 ? "Cluster" : "Stores"}</div>
        <div>Visible: {visibleCount.toLocaleString()}</div>
        <div>Status: {loading ? "fetching…" : "idle"}</div>
      </div>
    </aside>
  );
}
