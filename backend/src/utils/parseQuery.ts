import type { Request } from "express";
import type { Bbox, Filters } from "../data/types";

function num(req: Request, name: string): number | null {
  const v = req.query[name];
  if (typeof v !== "string") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseBbox(req: Request): Bbox | null {
  const minLng = num(req, "minLng");
  const minLat = num(req, "minLat");
  const maxLng = num(req, "maxLng");
  const maxLat = num(req, "maxLat");
  if (minLng === null || minLat === null || maxLng === null || maxLat === null) return null;
  return { minLng, minLat, maxLng, maxLat };
}

export function parseZoom(req: Request, fallback = 4): number {
  const z = num(req, "zoom");
  return z === null ? fallback : z;
}

export function parseFilters(req: Request): Filters {
  const f: Filters = {};
  if (typeof req.query.state === "string" && req.query.state.trim())   f.state = req.query.state.trim().toLowerCase();
  if (typeof req.query.brand === "string" && req.query.brand.trim())   f.brand = req.query.brand.trim();
  if (typeof req.query.status === "string" && req.query.status.trim()) f.status = req.query.status.trim();
  return f;
}
