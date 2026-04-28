export interface Store {
  id: string;
  brand: string;          // brand_name in CSV — single/short letter code we treat as the brand identifier
  lat: number;
  lng: number;
  status: string;
  state: string;          // lowercased
  city: string;
}

export interface Bbox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface Filters {
  state?: string;
  brand?: string;
  status?: string;
}
