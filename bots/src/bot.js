class BlockchainBot {
  constructor(accountId, baseUrl) {
    this.accountId = accountId;
    this.baseUrl = baseUrl;
  }

  // ─── Private helper ───────────────────────────────────────────────────────

  async _post(endpoint, body) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(
        `POST ${endpoint} failed — status ${response.status}: ${await response.text()}`
      );
    }

    const text = await response.text();
    return text ? JSON.parse(text) : { success: true };
  }

  async _get(endpoint, params = {}) {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.append(key, value);
    });

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(
        `GET ${endpoint} failed — status ${response.status}: ${await response.text()}`
      );
    }

    return response.json();
  }

  // ─── Public methods ───────────────────────────────────────────────────────

  /**
   * Sends tokens from this bot's account to another account.
   * @param {number} to - Receiver account ID
   * @param {string} token - Token symbol (e.g. "NEX", "USDC")
   * @param {number} amount - Amount to send
   */
  async send(to, token, amount) {
    console.log(`[Bot ${this.accountId}] Sending ${amount} ${token} to account ${to}...`);
    return this._post("/transaction", {
      Send: {
        from: this.accountId,
        to,
        token,
        amount,
      },
    });
  }

  /**
   * Swaps one token for another using the AMM.
   * @param {string} inToken - Token to trade (e.g. "USDC")
   * @param {string} outToken - Token to receive (e.g. "USDT")
   * @param {number} amount - Amount of inToken to swap
   */
  async swap(inToken, outToken, amount) {
    console.log(`[Bot ${this.accountId}] Swapping ${amount} ${inToken} for ${outToken}...`);
    return this._post("/transaction", {
      Swap: {
        account: this.accountId,
        in_token: inToken,
        out_token: outToken,
        amount,
      },
    });
  }

  /**
   * Gets an exchange rate quote before swapping.
   * @param {string} inToken - Token to trade
   * @param {string} outToken - Token to receive
   * @param {number} [amount=1.0] - Amount to quote (optional)
   */
  async getRate(inToken, outToken, amount) {
    console.log(`[Bot ${this.accountId}] Getting rate for ${inToken} → ${outToken}...`);
    return this._get("/rate", { in: inToken, out: outToken, amount });
  }

  /**
   * Fetches recent blocks from the blockchain.
   * @param {number} [n] - Number of recent blocks to fetch (optional, defaults to all)
   */
  async getBlocks(n) {
    console.log(`[Bot ${this.accountId}] Fetching ${n ?? "all"} recent blocks...`);
    return this._get("/blocks", { n });
  }
}

module.exports = { BlockchainBot };