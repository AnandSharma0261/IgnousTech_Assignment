export interface StateAggregation {
  state: string;
  name: string;
  abbr: string;
  lat: number;
  lng: number;
  count: number;
}

export type ClusterPoint =
  | { type: "cluster"; id: number; lat: number; lng: number; pointCount: number }
  | { type: "point";   id: string; lat: number; lng: number; brand: string; status: string; state: string; city: string };

export interface Store {
  id: string;
  brand: string;
  lat: number;
  lng: number;
  status: string;
  state: string;
  city: string;
}

export interface Filters {
  state?: string;
  brand?: string;
  status?: string;
}

export interface FilterOptions {
  brands: string[];
  statuses: string[];
  states: Array<{ key: string; name: string; abbr: string }>;
}

export interface Bbox {
  minLng: number; minLat: number; maxLng: number; maxLat: number;
}
