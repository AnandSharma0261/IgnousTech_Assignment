import { useEffect, useRef, useState } from "react";
import type { Bbox, ClusterPoint, Filters, StateAggregation, Store } from "../api/types";
import { fetchClusters, fetchStates, fetchStores } from "../api/client";

export type Tier = 1 | 2 | 3;

export function tierForZoom(zoom: number): Tier {
  if (zoom <= 4) return 1;
  if (zoom < 12) return 2;
  return 3;
}

export interface ViewportData {
  tier: Tier;
  loading: boolean;
  states: StateAggregation[];
  clusters: ClusterPoint[];
  stores: Store[];
  truncated: boolean;
  error: string | null;
}

interface CacheEntry {
  ts: number;
  payload: unknown;
}

const cache = new Map<string, CacheEntry>();
const CACHE_MAX = 64;
const CACHE_TTL_MS = 60_000;

function cachePut(key: string, payload: unknown): void {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { ts: Date.now(), payload });
}

function cacheGet<T>(key: string): T | null {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() - e.ts > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return e.payload as T;
}

/** Round to a coarse grid so small pans hit the same cache key. */
function roundBbox(b: Bbox, zoom: number): Bbox {
  // Higher zoom → finer grid; ~1/8th of the visible viewport span.
  const step = Math.max(0.05, 360 / Math.pow(2, Math.floor(zoom) + 3));
  const r = (n: number) => Math.round(n / step) * step;
  return { minLng: r(b.minLng), minLat: r(b.minLat), maxLng: r(b.maxLng), maxLat: r(b.maxLat) };
}

function filterKey(f: Filters): string {
  return `s=${f.state ?? ""}|b=${f.brand ?? ""}|st=${f.status ?? ""}`;
}

/**
 * Fetches data appropriate for the current zoom tier and viewport.
 * Implements:
 *   - tier selection
 *   - per-tier client-side cache (rounded bbox + zoom bucket + filter hash)
 *   - request abort on supersession
 *   - debounce (the consumer is expected to pass in already-debounced values)
 */
export function useViewportData(
  bbox: Bbox | null,
  zoom: number,
  filters: Filters,
): ViewportData {
  const [data, setData] = useState<ViewportData>({
    tier: tierForZoom(zoom),
    loading: false,
    states: [],
    clusters: [],
    stores: [],
    truncated: false,
    error: null,
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const tier = tierForZoom(zoom);

    if (tier !== 1 && !bbox) return;

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    const fkey = filterKey(filters);
    const zoomBucket = Math.floor(zoom);

    if (tier === 1) {
      const key = `t1|${fkey}`;
      const cached = cacheGet<StateAggregation[]>(key);
      if (cached) {
        setData((d) => ({ ...d, tier, states: cached, clusters: [], stores: [], truncated: false, loading: false, error: null }));
        return;
      }
      setData((d) => ({ ...d, tier, loading: true, error: null }));
      fetchStates(filters, ac.signal)
        .then((states) => {
          cachePut(key, states);
          setData({ tier, loading: false, states, clusters: [], stores: [], truncated: false, error: null });
        })
        .catch((err) => {
          if (ac.signal.aborted) return;
          setData((d) => ({ ...d, tier, loading: false, error: String(err) }));
        });
      return;
    }

    if (!bbox) return;
    const rb = roundBbox(bbox, zoom);

    if (tier === 2) {
      const key = `t2|${zoomBucket}|${rb.minLng},${rb.minLat},${rb.maxLng},${rb.maxLat}|${fkey}`;
      const cached = cacheGet<ClusterPoint[]>(key);
      if (cached) {
        setData((d) => ({ ...d, tier, clusters: cached, states: [], stores: [], truncated: false, loading: false, error: null }));
        return;
      }
      setData((d) => ({ ...d, tier, loading: true, error: null }));
      fetchClusters(bbox, zoom, filters, ac.signal)
        .then((clusters) => {
          cachePut(key, clusters);
          setData({ tier, loading: false, clusters, states: [], stores: [], truncated: false, error: null });
        })
        .catch((err) => {
          if (ac.signal.aborted) return;
          setData((d) => ({ ...d, tier, loading: false, error: String(err) }));
        });
      return;
    }

    // tier 3
    const key = `t3|${zoomBucket}|${rb.minLng},${rb.minLat},${rb.maxLng},${rb.maxLat}|${fkey}`;
    const cached = cacheGet<{ stores: Store[]; truncated: boolean }>(key);
    if (cached) {
      setData((d) => ({ ...d, tier, stores: cached.stores, truncated: cached.truncated, clusters: [], states: [], loading: false, error: null }));
      return;
    }
    setData((d) => ({ ...d, tier, loading: true, error: null }));
    fetchStores(bbox, filters, ac.signal)
      .then((res) => {
        cachePut(key, res);
        setData({ tier, loading: false, stores: res.stores, truncated: res.truncated, clusters: [], states: [], error: null });
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        setData((d) => ({ ...d, tier, loading: false, error: String(err) }));
      });
    // Note: we intentionally include `bbox` as a dependency. The consumer is expected
    // to debounce + reference-stabilise it before passing it in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bbox?.minLng, bbox?.minLat, bbox?.maxLng, bbox?.maxLat, zoom, filters.state, filters.brand, filters.status]);

  return data;
}
