const TOKENS = ["USDC", "USDT", "ETH", "BTC", "NEX", "DOGE", "HYPE"];

// ─── Random helpers ───────────────────────────────────────────────────────────

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomAmount(min = 1, max = 100) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}

function randomAction(bot, totalAccounts) {
  const action = Math.random() < 0.5 ? "send" : "swap";

  if (action === "send") {
    // Pick a receiver that is not this bot's account
    const otherAccounts = Array.from({ length: totalAccounts }, (_, i) => i).filter(
      (id) => id !== bot.accountId
    );
    const to = randomItem(otherAccounts);
    const token = randomItem(TOKENS);
    const amount = randomAmount();
    return { action, task: () => bot.send(to, token, amount) };
  } else {
    // Pick two different tokens
    const inToken = randomItem(TOKENS);
    const outToken = randomItem(TOKENS.filter((t) => t !== inToken));
    const amount = randomAmount();
    return { action, task: () => bot.swap(inToken, outToken, amount) };
  }
}

// ─── Orchestrator ─────────────────────────────────────────────────────────────

class Orchestrator {
  constructor() {
    this.bots = [];
    this.isRunning = false;
  }

  /**
   * Registers a bot into the orchestrator.
   * @param {BlockchainBot} bot
   */
  addBot(bot) {
    this.bots.push(bot);
    console.log(`[Orchestrator] Bot ${bot.accountId} registered.`);
  }

  /**
   * Assigns a random transaction to each bot and runs them all concurrently.
   * Results and errors are collected per bot — one failure won't crash the rest.
   */
  async runAll() {
    console.log(`\n[Orchestrator] Starting ${this.bots.length} bots concurrently...\n`);

    const tasks = this.bots.map((bot) => {
      const { action, task } = randomAction(bot, this.bots.length);
      return task()
        .then((result) => ({
          botId: bot.accountId,
          action,
          status: "success",
          result,
        }))
        .catch((error) => ({
          botId: bot.accountId,
          action,
          status: "error",
          error: error.message,
        }));
    });

    const results = await Promise.all(tasks);

    console.log("\n[Orchestrator] All bots finished. Summary:\n");
    results.forEach(({ botId, action, status, result, error }) => {
      if (status === "success") {
        console.log(`  ✅ Bot ${botId} [${action}] → success`, result);
      } else {
        console.log(`  ❌ Bot ${botId} [${action}] → error: ${error}`);
      }
    });

    return results;
  }

  /**
   * Stops the bot loop after the current round finishes.
   */
  stop() {
    console.log("\n[Orchestrator] Stop signal received. Shutting down...");
    this.isRunning = false;
  }

  /**
   * Runs bots in a continuous loop with a fixed delay between rounds.
   * @param {number} delayMs - Milliseconds to wait between rounds
   */
  async runLoop(delayMs = 3000) {
    this.isRunning = true;
    let round = 1;

    while (this.isRunning) {
      console.log(`\n[Orchestrator] ─── Round ${round} ───`);
      await this.runAll();

      if (this.isRunning) {
        console.log(`\n[Orchestrator] Waiting ${delayMs / 1000}s before next round...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }

      round++;
    }

    console.log("[Orchestrator] All bots stopped. Goodbye!");
  }
}

module.exports = { Orchestrator };