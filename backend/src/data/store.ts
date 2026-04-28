import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import Supercluster from "supercluster";
import type { Store, Bbox, Filters } from "./types";
import { lookupCentroid } from "../utils/stateCentroids";

/**
 * In-memory store for the retail dataset.
 *
 * Trade-off: with ~150k rows the dataset comfortably fits in memory and lets us
 * answer viewport queries in <50 ms without spinning up Postgres+PostGIS.
 *
 * We maintain:
 *   - the raw `Store[]` for filtering and Tier-3 lookups
 *   - one Supercluster index over the *unfiltered* dataset for the common
 *     "no filters" case (built once on boot)
 *   - a tiny LRU of Supercluster indexes built lazily for filter combinations
 */

type Cluster =
  | { type: "cluster"; id: number; lat: number; lng: number; pointCount: number }
  | { type: "point";   id: string; lat: number; lng: number; brand: string; status: string; state: string; city: string };

const MAX_FILTERED_INDEXES = 8; // simple LRU cap

class StoreRepo {
  private stores: Store[] = [];
  private baseIndex: Supercluster<Store> | null = null;
  private filteredIndexes = new Map<string, Supercluster<Store>>();
  private filterAccessOrder: string[] = [];
  private stateCounts: Map<string, number> = new Map();
  private brands: Set<string> = new Set();
  private statuses: Set<string> = new Set();
  private statesPresent: Set<string> = new Set();

  load(csvPath: string): void {
    const absolute = path.resolve(csvPath);
    if (!fs.existsSync(absolute)) {
      console.warn(`[data] CSV not found at ${absolute} — starting with empty dataset`);
      this.stores = [];
      this.buildBaseIndex();
      return;
    }
    const t0 = Date.now();
    const raw = fs.readFileSync(absolute, "utf8");
    const rows = parse(raw, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Record<string, string>[];

    const stores: Store[] = [];
    for (const r of rows) {
      const lat = Number(r.latitude);
      const lng = Number(r.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      // The provided dataset uses `brand_name`; the assignment also mentions `brand_initial`.
      // Accept whichever is present.
      const brand = (r.brand_name ?? r.brand_initial ?? "").trim();
      const state = (r.state ?? "").trim().toLowerCase();
      const status = (r.status ?? "").trim();

      stores.push({
        id: r.id ?? `${lat},${lng}`,
        brand,
        lat,
        lng,
        status,
        state,
        city: (r.city ?? "").trim(),
      });

      this.brands.add(brand);
      this.statuses.add(status);
      this.statesPresent.add(state);
      this.stateCounts.set(state, (this.stateCounts.get(state) ?? 0) + 1);
    }

    this.stores = stores;
    this.buildBaseIndex();
    console.log(
      `[data] loaded ${stores.length} stores from ${absolute} in ${Date.now() - t0} ms`,
    );
  }

  private buildBaseIndex(): void {
    const t0 = Date.now();
    const index = new Supercluster<Store>({
      radius: 60,
      maxZoom: 16,
      minZoom: 0,
      minPoints: 2,
    });
    const features = this.stores.map((s) => ({
      type: "Feature" as const,
      properties: s,
      geometry: { type: "Point" as const, coordinates: [s.lng, s.lat] },
    }));
    index.load(features);
    this.baseIndex = index;
    console.log(`[data] base supercluster index built in ${Date.now() - t0} ms`);
  }

  private filterKey(f: Filters): string {
    return `s=${f.state ?? ""}|b=${f.brand ?? ""}|st=${f.status ?? ""}`;
  }

  private matches(s: Store, f: Filters): boolean {
    if (f.state && s.state !== f.state.toLowerCase()) return false;
    if (f.brand && s.brand !== f.brand) return false;
    if (f.status && s.status !== f.status) return false;
    return true;
  }

  private getIndex(f: Filters): Supercluster<Store> {
    if (!f.state && !f.brand && !f.status) {
      return this.baseIndex!;
    }
    const key = this.filterKey(f);
    const existing = this.filteredIndexes.get(key);
    if (existing) {
      // touch LRU
      this.filterAccessOrder = this.filterAccessOrder.filter((k) => k !== key);
      this.filterAccessOrder.push(key);
      return existing;
    }
    const index = new Supercluster<Store>({
      radius: 60,
      maxZoom: 16,
      minZoom: 0,
      minPoints: 2,
    });
    const features = this.stores
      .filter((s) => this.matches(s, f))
      .map((s) => ({
        type: "Feature" as const,
        properties: s,
        geometry: { type: "Point" as const, coordinates: [s.lng, s.lat] },
      }));
    index.load(features);
    this.filteredIndexes.set(key, index);
    this.filterAccessOrder.push(key);
    while (this.filterAccessOrder.length > MAX_FILTERED_INDEXES) {
      const oldest = this.filterAccessOrder.shift()!;
      this.filteredIndexes.delete(oldest);
    }
    return index;
  }

  // --- Tier 1: state-level aggregation -------------------------------------

  getStateAggregations(f: Filters): Array<{
    state: string;
    name: string;
    abbr: string;
    lat: number;
    lng: number;
    count: number;
  }> {
    const out: Array<{ state: string; name: string; abbr: string; lat: number; lng: number; count: number }> = [];

    if (!f.state && !f.brand && !f.status) {
      // fast path — precomputed counts
      for (const [state, count] of this.stateCounts) {
        const c = lookupCentroid(state);
        if (!c) continue;
        out.push({ state, name: c.name, abbr: c.abbr, lat: c.lat, lng: c.lng, count });
      }
      return out.sort((a, b) => b.count - a.count);
    }

    const counts = new Map<string, number>();
    for (const s of this.stores) {
      if (!this.matches(s, f)) continue;
      counts.set(s.state, (counts.get(s.state) ?? 0) + 1);
    }
    for (const [state, count] of counts) {
      const c = lookupCentroid(state);
      if (!c) continue;
      out.push({ state, name: c.name, abbr: c.abbr, lat: c.lat, lng: c.lng, count });
    }
    return out.sort((a, b) => b.count - a.count);
  }

  // --- Tier 2: clusters ----------------------------------------------------

  getClusters(bbox: Bbox, zoom: number, f: Filters): Cluster[] {
    const idx = this.getIndex(f);
    const z = Math.max(0, Math.min(16, Math.floor(zoom)));
    const features = idx.getClusters(
      [bbox.minLng, bbox.minLat, bbox.maxLng, bbox.maxLat],
      z,
    );
    return features.map((feat) => {
      const [lng, lat] = feat.geometry.coordinates;
      const props = feat.properties as Record<string, unknown>;
      if (props.cluster) {
        return {
          type: "cluster",
          id: props.cluster_id as number,
          lat,
          lng,
          pointCount: props.point_count as number,
        };
      }
      const s = props as unknown as Store;
      return {
        type: "point",
        id: s.id,
        lat,
        lng,
        brand: s.brand,
        status: s.status,
        state: s.state,
        city: s.city,
      };
    });
  }

  // --- Tier 3: individual stores within bbox ------------------------------

  getStoresInBbox(bbox: Bbox, f: Filters, limit = 2000): { stores: Store[]; truncated: boolean } {
    const out: Store[] = [];
    let truncated = false;
    for (const s of this.stores) {
      if (s.lng < bbox.minLng || s.lng > bbox.maxLng) continue;
      if (s.lat < bbox.minLat || s.lat > bbox.maxLat) continue;
      if (!this.matches(s, f)) continue;
      if (out.length >= limit) {
        truncated = true;
        break;
      }
      out.push(s);
    }
    return { stores: out, truncated };
  }

  // --- Tier-2 cluster expansion -------------------------------------------

  expandCluster(clusterId: number, f: Filters): { lat: number; lng: number } | null {
    const idx = this.getIndex(f);
    try {
      const expansionZoom = idx.getClusterExpansionZoom(clusterId);
      const leaves = idx.getLeaves(clusterId, 1);
      if (leaves.length === 0) return null;
      const [lng, lat] = leaves[0].geometry.coordinates;
      return { lat, lng, ...{ expansionZoom } } as any;
    } catch {
      return null;
    }
  }

  // --- meta ----------------------------------------------------------------

  getFilterOptions(): { brands: string[]; statuses: string[]; states: Array<{ key: string; name: string; abbr: string }> } {
    const states = Array.from(this.statesPresent)
      .map((k) => {
        const c = lookupCentroid(k);
        return c ? { key: k, name: c.name, abbr: c.abbr } : { key: k, name: k, abbr: "" };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      brands: Array.from(this.brands).filter(Boolean).sort(),
      statuses: Array.from(this.statuses).filter(Boolean).sort(),
      states,
    };
  }

  size(): number {
    return this.stores.length;
  }
}

export const repo = new StoreRepo();
export type { Cluster };
