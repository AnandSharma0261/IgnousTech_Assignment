import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Map,
  InfoWindow,
  useMap,
  type MapCameraChangedEvent,
} from "@vis.gl/react-google-maps";
import type { Bbox, Filters, StateAggregation, Store } from "../api/types";
import { useDebounce } from "../hooks/useDebounce";
import { useViewportData } from "../hooks/useViewportData";
import StateMarkers from "./StateMarkers";
import ClusterMarkers from "./ClusterMarkers";
import StoreMarkers from "./StoreMarkers";
import FilterSidebar from "./FilterSidebar";
import LoadingBar from "./LoadingBar";

const MAP_ID = "RETAIL_MAP";
const INITIAL = { center: { lat: 39.5, lng: -98.35 }, zoom: 4 };

export default function MapView({ filters, onFiltersChange }: { filters: Filters; onFiltersChange: (f: Filters) => void }) {
  const [bbox, setBbox] = useState<Bbox | null>(null);
  const [zoom, setZoom] = useState<number>(INITIAL.zoom);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  // Debounce viewport changes — avoid one fetch per pixel during a pan
  const debouncedBbox = useDebounce(bbox, 250);
  const debouncedZoom = useDebounce(zoom, 250);

  const data = useViewportData(debouncedBbox, debouncedZoom, filters);

  const handleCameraChanged = useCallback((ev: MapCameraChangedEvent) => {
    const b = ev.detail.bounds;
    if (b) {
      setBbox({
        minLng: b.west,
        minLat: b.south,
        maxLng: b.east,
        maxLat: b.north,
      });
    }
    setZoom(ev.detail.zoom);
  }, []);

  const visibleCount = useMemo(() => {
    if (data.tier === 1) return data.states.reduce((acc, s) => acc + s.count, 0);
    if (data.tier === 2)
      return data.clusters.reduce(
        (acc, c) => acc + (c.type === "cluster" ? c.pointCount : 1),
        0,
      );
    return data.stores.length;
  }, [data]);

  return (
    <>
      <LoadingBar active={data.loading} />
      <Map
        mapId={MAP_ID}
        defaultCenter={INITIAL.center}
        defaultZoom={INITIAL.zoom}
        gestureHandling="greedy"
        disableDefaultUI={false}
        onCameraChanged={handleCameraChanged}
        clickableIcons={false}
      >
        <MapContents
          data={data}
          onStateSelect={(s) => {}}
          onPointSelect={setSelectedStore}
        />

        {selectedStore && (
          <InfoWindow
            position={{ lat: selectedStore.lat, lng: selectedStore.lng }}
            onCloseClick={() => setSelectedStore(null)}
          >
            <div className="info-card">
              <h4>{selectedStore.brand || "Unknown brand"}</h4>
              <div className="row">
                {selectedStore.city ? capitalize(selectedStore.city) + ", " : ""}
                {capitalize(selectedStore.state)}
              </div>
              <div className="row">
                {selectedStore.lat.toFixed(4)}, {selectedStore.lng.toFixed(4)}
              </div>
              <span
                className={`badge ${selectedStore.status.toLowerCase() === "active" ? "active" : ""}`}
              >
                {selectedStore.status}
              </span>
            </div>
          </InfoWindow>
        )}
      </Map>

      {data.tier === 3 && data.truncated && (
        <div className="truncated-banner">Many stores in view — zoom in to see all of them</div>
      )}

      <FilterSidebar
        filters={filters}
        onChange={onFiltersChange}
        loading={data.loading}
        visibleCount={visibleCount}
        tier={data.tier}
      />
    </>
  );
}

/**
 * Map contents are split into a child component so they can call useMap()
 * to drive the camera in response to marker clicks (zoom-into-cluster /
 * zoom-into-state behaviours).
 */
function MapContents({
  data,
  onStateSelect: _onStateSelect,
  onPointSelect,
}: {
  data: ReturnType<typeof useViewportData>;
  onStateSelect: (s: StateAggregation) => void;
  onPointSelect: (s: Store) => void;
}) {
  const map = useMap();

  const flyTo = useCallback(
    (lat: number, lng: number, targetZoom: number) => {
      if (!map) return;
      map.panTo({ lat, lng });
      map.setZoom(targetZoom);
    },
    [map],
  );

  // close info windows when tier changes
  useEffect(() => {}, [data.tier]);

  if (data.tier === 1) {
    return (
      <StateMarkers
        states={data.states}
        onSelect={(s) => flyTo(s.lat, s.lng, 6)}
      />
    );
  }

  if (data.tier === 2) {
    return (
      <ClusterMarkers
        clusters={data.clusters}
        onClusterClick={(c) => {
          // Zoom in two levels and recentre on the cluster — Supercluster
          // returns the appropriate sub-clusters at the new zoom.
          const current = map?.getZoom() ?? 5;
          flyTo(c.lat, c.lng, Math.min(16, current + 2));
        }}
        onPointClick={onPointSelect}
      />
    );
  }

  return <StoreMarkers stores={data.stores} onSelect={onPointSelect} />;
}

function capitalize(s: string): string {
  if (!s) return "";
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}
