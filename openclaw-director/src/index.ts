import { readFile } from "node:fs/promises";
import { loadConfig } from "./config.js";
import { JsonlLogger } from "./logger.js";
import { collectCampaignStats } from "./stats/collector.js";
import { evaluateRules } from "./rules/engine.js";
import { RuleSet } from "./rules/types.js";
import { executeActions } from "./actions/executor.js";
import { sendTelegramMessage } from "./telemetry/telegram.js";
import { YandexDirectClient } from "./yandex/client.js";

const configPath = process.env.CONFIG_PATH ?? "./config/sample.config.json";
const rulesPath = process.env.RULES_PATH ?? "./config/sample.rules.json";

async function loadRules(path: string): Promise<RuleSet> {
  const raw = await readFile(path, "utf-8");
  const parsed = JSON.parse(raw) as RuleSet;
  return parsed;
}

async function main() {
  const config = await loadConfig(configPath);
  const rules = await loadRules(rulesPath);
  const logger = new JsonlLogger(config.logFile);

  await logger.info("Director started", {
    dryRun: config.dryRun,
    accounts: config.accounts.map((account) => account.name),
  });

  let totalApplied = 0;
  let totalCandidates = 0;

  for (const account of config.accounts) {
    const client = new YandexDirectClient(
      {
        name: account.name,
        login: account.login,
        accessToken: account.accessToken,
      },
      config.yandex,
    );

    await logger.info("Collecting stats", {
      account: account.name,
      range: config.dateRange,
    });

    const stats = await collectCampaignStats(client, config.dateRange);
    const filteredStats = stats.filter((stat) =>
      account.allowlistCampaignIds.includes(stat.campaignId),
    );

    await logger.info("Stats collected", {
      account: account.name,
      campaigns: filteredStats.length,
    });

    const matches = evaluateRules(rules.rules, filteredStats);
    totalCandidates += matches.length;

    const { applied, skipped } = await executeActions(
      client,
      matches,
      {
        dryRun: config.dryRun,
        maxActions: Math.max(0, config.maxActionsPerRun - totalApplied),
      },
      logger,
    );

    totalApplied += applied.length;

    await logger.info("Execution summary", {
      account: account.name,
      applied: applied.length,
      skipped: skipped.length,
    });
  }

  const summary = `Yandex Director finished. DryRun=${config.dryRun}. Candidates=${totalCandidates}. Applied=${totalApplied}.`;
  await logger.info("Run completed", {
    summary,
  });

  try {
    await sendTelegramMessage(config.telegram, summary);
  } catch (error) {
    await logger.warn("Failed to send Telegram notification", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
