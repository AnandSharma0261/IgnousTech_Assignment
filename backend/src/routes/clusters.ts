import { Router } from "express";
import { repo } from "../data/store";
import { parseBbox, parseFilters, parseZoom } from "../utils/parseQuery";

const router = Router();

/**
 * Tier 2 — supercluster output for the requested viewport at the requested zoom.
 * Returns a mix of cluster bubbles and unclustered points (when a point has
 * no neighbours within the cluster radius at this zoom).
 */
router.get("/", (req, res) => {
  const bbox = parseBbox(req);
  if (!bbox) {
    return res.status(400).json({ error: "minLng, minLat, maxLng, maxLat are required" });
  }
  const zoom = parseZoom(req, 5);
  const filters = parseFilters(req);
  const data = repo.getClusters(bbox, zoom, filters);
  res.json({ tier: 2, zoom, count: data.length, data });
});

export default router;
