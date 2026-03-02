const express = require("express");
const { Indexer } = require("./src/indexer");

const BLOCKCHAIN_URL = "https://improved-trout-7gjrw556qw7cxgg9-3000.app.github.dev";
const API_PORT = 4000;
const POLL_INTERVAL_MS = 3000;

const app = express();
const indexer = new Indexer(BLOCKCHAIN_URL, POLL_INTERVAL_MS);

// Enable CORS for all origins
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * GET /stats
 * Returns a summary of all transactions seen so far, grouped by token.
 * Example response:
 * {
 *   "NEX": { "totalAmount": 150.5, "txCount": 3, "type": "Send" },
 *   "USDC": { "totalAmount": 40.0, "txCount": 2, "type": "Swap" }
 * }
 */
app.get("/stats", (req, res) => {
  const stats = indexer.getStats();
  res.json({
    totalTokensSeen: Object.keys(stats).length,
    updatedAt: new Date().toISOString(),
    data: stats,
  });
});

/**
 * GET /rates
 * Returns the latest exchange rates for all 42 token pairs.
 * Example response:
 * {
 *   "NEX→ETH": 0.909,
 *   "USDC→USDT": 0.998,
 *   ...
 * }
 */
app.get("/rates", (req, res) => {
  const rates = indexer.getRates();
  res.json({
    totalPairs: Object.keys(rates).length,
    updatedAt: new Date().toISOString(),
    data: rates,
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(API_PORT, () => {
  console.log(`[Server] Indexer API running at http://localhost:${API_PORT}`);
  console.log(`[Server] Available endpoints:`);
  console.log(`         GET http://localhost:${API_PORT}/stats`);
  console.log(`         GET http://localhost:${API_PORT}/rates`);

  // Start the indexer polling loop in the background
  indexer.start().catch(console.error);
});

// Graceful shutdown on Ctrl+C
process.on("SIGINT", () => {
  indexer.stop();
  process.exit(0);
});