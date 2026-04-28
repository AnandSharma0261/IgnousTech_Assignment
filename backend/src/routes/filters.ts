import { Router } from "express";
import { repo } from "../data/store";

const router = Router();

/**
 * Returns distinct values for the filter sidebar (brands, statuses, states).
 * Cheap to compute — done at load time and served from memory.
 */
router.get("/", (_req, res) => {
  res.json(repo.getFilterOptions());
});

export default router;
