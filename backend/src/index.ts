import "dotenv/config";
import express from "express";
import cors from "cors";

import { repo } from "./data/store";
import statesRoute from "./routes/states";
import clustersRoute from "./routes/clusters";
import storesRoute from "./routes/stores";
import filtersRoute from "./routes/filters";

const PORT = Number(process.env.PORT) || 4000;
const DATA_PATH = process.env.DATA_PATH || "./data/stores.csv";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

repo.load(DATA_PATH);

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, stores: repo.size() });
});

app.use("/api/states", statesRoute);
app.use("/api/clusters", clustersRoute);
app.use("/api/stores", storesRoute);
app.use("/api/filters", filtersRoute);

app.use((_req, res) => res.status(404).json({ error: "not found" }));

app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}  (CORS: ${CORS_ORIGIN})`);
});
