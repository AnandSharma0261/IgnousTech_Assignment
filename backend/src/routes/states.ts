import { Router } from "express";
import { repo } from "../data/store";
import { parseFilters } from "../utils/parseQuery";

const router = Router();

/**
 * Tier 1 — country view.
 * Returns one record per US state (centroid + total store count) honouring
 * the active filters. Bbox is intentionally ignored: at zoom <= 4 the user
 * expects to see all 50 bubbles regardless of pan position.
 */
router.get("/", (req, res) => {
  const filters = parseFilters(req);
  const data = repo.getStateAggregations(filters);
  res.json({ tier: 1, count: data.length, data });
});

export default router;
