import { Router } from "express";
import { repo } from "../data/store";
import { parseBbox, parseFilters } from "../utils/parseQuery";

const router = Router();

/**
 * Tier 3 — individual stores within bbox.
 * The result set is capped (default 2000) so a stray zoom-out doesn't
 * accidentally pull every store on the map; the response carries a
 * `truncated` flag so the client can show a "zoom in for more" hint.
 */
router.get("/", (req, res) => {
  const bbox = parseBbox(req);
  if (!bbox) {
    return res.status(400).json({ error: "minLng, minLat, maxLng, maxLat are required" });
  }
  const filters = parseFilters(req);
  const limit = Math.min(Number(req.query.limit) || 2000, 5000);
  const { stores, truncated } = repo.getStoresInBbox(bbox, filters, limit);
  res.json({ tier: 3, count: stores.length, truncated, data: stores });
});

export default router;
