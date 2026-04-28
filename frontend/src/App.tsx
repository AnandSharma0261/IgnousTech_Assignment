import { useState } from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import MapView from "./components/MapView";
import type { Filters } from "./api/types";

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export default function App() {
  const [filters, setFilters] = useState<Filters>({});

  if (!API_KEY) {
    return (
      <div style={{ padding: 24 }}>
        <h2>Missing Google Maps API key</h2>
        <p>
          Set <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>frontend/.env</code> and restart{" "}
          <code>npm run dev</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="map-container">
        <APIProvider apiKey={API_KEY}>
          <MapView filters={filters} onFiltersChange={setFilters} />
        </APIProvider>
      </div>
    </div>
  );
}
