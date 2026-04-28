import type { Bbox, ClusterPoint, FilterOptions, Filters, StateAggregation, Store } from "./types";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function buildQuery(params: Record<string, string | number | undefined>): string {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    usp.set(k, String(v));
  }
  const s = usp.toString();
  return s ? `?${s}` : "";
}

export async function fetchStates(filters: Filters, signal?: AbortSignal): Promise<StateAggregation[]> {
  const url = `${BASE_URL}/api/states${buildQuery({ ...filters })}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`states ${res.status}`);
  const json = await res.json();
  return json.data;
}

export async function fetchClusters(
  bbox: Bbox,
  zoom: number,
  filters: Filters,
  signal?: AbortSignal,
): Promise<ClusterPoint[]> {
  const url = `${BASE_URL}/api/clusters${buildQuery({ ...bbox, zoom, ...filters })}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`clusters ${res.status}`);
  const json = await res.json();
  return json.data;
}

export async function fetchStores(
  bbox: Bbox,
  filters: Filters,
  signal?: AbortSignal,
): Promise<{ stores: Store[]; truncated: boolean }> {
  const url = `${BASE_URL}/api/stores${buildQuery({ ...bbox, ...filters })}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`stores ${res.status}`);
  const json = await res.json();
  return { stores: json.data, truncated: json.truncated };
}

export async function fetchFilterOptions(signal?: AbortSignal): Promise<FilterOptions> {
  const res = await fetch(`${BASE_URL}/api/filters`, { signal });
  if (!res.ok) throw new Error(`filters ${res.status}`);
  return res.json();
}
