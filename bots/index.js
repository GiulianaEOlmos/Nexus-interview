const { BlockchainBot } = require("./src/bot");
const { Orchestrator } = require("./src/orchestrator");

const BASE_URL = "https://improved-trout-7gjrw556qw7cxgg9-3000.app.github.dev";
const NUM_BOTS = 5;
const ROUND_DELAY_MS = 3000;

async function main() {
  const orchestrator = new Orchestrator();

  // Create bots and register them into the orchestrator
  for (let i = 0; i < NUM_BOTS; i++) {
    const bot = new BlockchainBot(i, BASE_URL);
    orchestrator.addBot(bot);
  }

  // Stop all bots immediately when Ctrl+C is pressed
  process.on("SIGINT", () => orchestrator.stop());

  // Run bots in a continuous loop with a fixed delay between rounds
  await orchestrator.runLoop(ROUND_DELAY_MS);
}

main().catch(console.error);