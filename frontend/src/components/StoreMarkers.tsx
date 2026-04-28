import { AdvancedMarker } from "@vis.gl/react-google-maps";
import type { Store } from "../api/types";

interface Props {
  stores: Store[];
  onSelect: (s: Store) => void;
}

/**
 * Tier 3 individual store markers. The assignment ships brand logo PNGs to be
 * looked up by `brand_initial`. Since the dataset uses multi-letter brand codes
 * (DT, MS, etc.) and the asset bundle is a small set of placeholders, we
 * gracefully fall back to a stylised circular badge with the brand code so
 * no marker is ever invisible. If a logo file at /logos/{BRAND}.png is present,
 * it will be used instead.
 */
export default function StoreMarkers({ stores, onSelect }: Props) {
  return (
    <>
      {stores.map((s) => (
        <AdvancedMarker
          key={s.id}
          position={{ lat: s.lat, lng: s.lng }}
          onClick={() => onSelect(s)}
        >
          <BrandBadge brand={s.brand} />
        </AdvancedMarker>
      ))}
    </>
  );
}

function BrandBadge({ brand }: { brand: string }) {
  // Try a logo first, fall back to text badge if image fails to load.
  return (
    <div className="store-marker" title={brand}>
      <img
        src={`/logos/${encodeURIComponent(brand)}.png`}
        alt={brand}
        style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover" }}
        onError={(e) => {
          const img = e.currentTarget as HTMLImageElement;
          img.style.display = "none";
          const parent = img.parentElement;
          if (parent && !parent.dataset.fallback) {
            parent.dataset.fallback = "1";
            parent.textContent = brand.slice(0, 3);
          }
        }}
      />
    </div>
  );
}
