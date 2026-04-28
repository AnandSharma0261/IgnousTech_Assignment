import { AdvancedMarker } from "@vis.gl/react-google-maps";
import type { ClusterPoint, Store } from "../api/types";

interface Props {
  clusters: ClusterPoint[];
  onClusterClick: (c: { lat: number; lng: number; pointCount: number }) => void;
  onPointClick: (p: Store) => void;
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

export default function ClusterMarkers({ clusters, onClusterClick, onPointClick }: Props) {
  return (
    <>
      {clusters.map((c) => {
        if (c.type === "cluster") {
          // Size scales with point count for visual hierarchy
          const size = Math.min(56, 24 + Math.log10(c.pointCount + 1) * 12);
          return (
            <AdvancedMarker
              key={`c-${c.id}`}
              position={{ lat: c.lat, lng: c.lng }}
              onClick={() => onClusterClick({ lat: c.lat, lng: c.lng, pointCount: c.pointCount })}
            >
              <div
                className="cluster-bubble"
                style={{ minWidth: size, minHeight: size, fontSize: c.pointCount >= 1000 ? 13 : 12 }}
              >
                {formatCount(c.pointCount)}
              </div>
            </AdvancedMarker>
          );
        }
        // unclustered point at this zoom
        return (
          <AdvancedMarker
            key={`p-${c.id}`}
            position={{ lat: c.lat, lng: c.lng }}
            onClick={() =>
              onPointClick({
                id: c.id, brand: c.brand, lat: c.lat, lng: c.lng,
                status: c.status, state: c.state, city: c.city,
              })
            }
          >
            <div className="store-marker">{c.brand.slice(0, 3)}</div>
          </AdvancedMarker>
        );
      })}
    </>
  );
}
