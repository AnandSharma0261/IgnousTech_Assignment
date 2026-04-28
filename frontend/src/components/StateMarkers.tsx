import { AdvancedMarker } from "@vis.gl/react-google-maps";
import type { StateAggregation } from "../api/types";

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

interface Props {
  states: StateAggregation[];
  onSelect: (s: StateAggregation) => void;
}

export default function StateMarkers({ states, onSelect }: Props) {
  return (
    <>
      {states.map((s) => (
        <AdvancedMarker
          key={s.state}
          position={{ lat: s.lat, lng: s.lng }}
          onClick={() => onSelect(s)}
        >
          <div className="state-bubble" title={`${s.name}: ${s.count.toLocaleString()} stores`}>
            <div className="abbr">{s.abbr}</div>
            <div className="count">{formatCount(s.count)}</div>
          </div>
        </AdvancedMarker>
      ))}
    </>
  );
}
