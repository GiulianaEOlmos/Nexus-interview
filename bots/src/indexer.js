const TOKENS = ["USDC", "USDT", "ETH", "BTC", "NEX", "DOGE", "HYPE"];

// Generate all token pairs (7x6 = 42 pairs)
const TOKEN_PAIRS = TOKENS.flatMap((inToken) =>
  TOKENS.filter((t) => t !== inToken).map((outToken) => ({ inToken, outToken }))
);

class Indexer {
  constructor(blockchainUrl, pollIntervalMs = 3000) {
    this.blockchainUrl = blockchainUrl;
    this.pollIntervalMs = pollIntervalMs;
    this.isRunning = false;

    // Internal cache
    this.stats = {};   // { TOKEN: { totalAmount: number, txCount: number } }
    this.rates = {};   // { "USDC→USDT": number, ... }
    this.seenBlockIds = new Set(); // Track already-processed blocks
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  async _fetch(path) {
    const response = await fetch(`${this.blockchainUrl}${path}`);
    if (!response.ok) {
      throw new Error(`GET ${path} failed — status ${response.status}`);
    }
    return response.json();
  }

  _processBlocks(blocks) {
    let newBlocks = 0;

    for (const block of blocks) {
      if (this.seenBlockIds.has(block.id)) continue;
      this.seenBlockIds.add(block.id);
      newBlocks++;

      for (const tx of block.transactions) {
        if (tx.Send) {
          const { token, amount } = tx.Send;
          if (!this.stats[token]) this.stats[token] = { totalAmount: 0, txCount: 0, type: "Send" };
          this.stats[token].totalAmount += amount;
          this.stats[token].txCount += 1;
        } else if (tx.Swap) {
          const { in_token, amount } = tx.Swap;
          if (!this.stats[in_token]) this.stats[in_token] = { totalAmount: 0, txCount: 0, type: "Swap" };
          this.stats[in_token].totalAmount += amount;
          this.stats[in_token].txCount += 1;
        }
      }
    }

    if (newBlocks > 0) {
      console.log(`[Indexer] Processed ${newBlocks} new block(s). Total blocks seen: ${this.seenBlockIds.size}`);
    }
  }

  async _pollBlocks() {
    try {
      const blocks = await this._fetch("/blocks");
      this._processBlocks(blocks);
    } catch (err) {
      console.error(`[Indexer] Error polling blocks: ${err.message}`);
    }
  }

  async _pollRates() {
    const results = await Promise.allSettled(
      TOKEN_PAIRS.map(({ inToken, outToken }) =>
        this._fetch(`/rate?in=${inToken}&out=${outToken}&amount=1`)
          .then((data) => {
            this.rates[`${inToken}→${outToken}`] = data.amount_out;
          })
      )
    );

    const errors = results.filter((r) => r.status === "rejected").length;
    if (errors > 0) {
      console.error(`[Indexer] ${errors} rate pair(s) failed to fetch.`);
    } else {
      console.log(`[Indexer] Rates updated for ${TOKEN_PAIRS.length} token pairs.`);
    }
  }

  async _poll() {
    await Promise.all([this._pollBlocks(), this._pollRates()]);
  }

  // ─── Public methods ───────────────────────────────────────────────────────

  /**
   * Starts the indexer polling loop.
   */
  async start() {
    console.log(`[Indexer] Starting — polling every ${this.pollIntervalMs / 1000}s...`);
    this.isRunning = true;

    while (this.isRunning) {
      await this._poll();
      if (this.isRunning) {
        await new Promise((resolve) => setTimeout(resolve, this.pollIntervalMs));
      }
    }

    console.log("[Indexer] Stopped.");
  }

  /**
   * Stops the indexer polling loop.
   */
  stop() {
    console.log("[Indexer] Stop signal received.");
    this.isRunning = false;
  }

  /**
   * Returns the current stats cache.
   */
  getStats() {
    return this.stats;
  }

  /**
   * Returns the current rates cache.
   */
  getRates() {
    return this.rates;
  }
}

module.exports = { Indexer };