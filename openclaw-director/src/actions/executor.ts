import { RuleMatch } from "../rules/types.js";
import { JsonlLogger } from "../logger.js";
import { YandexDirectClient } from "../yandex/client.js";

export interface ExecutionResult {
  applied: RuleMatch[];
  skipped: RuleMatch[];
}

export async function executeActions(
  client: YandexDirectClient,
  matches: RuleMatch[],
  options: { dryRun: boolean; maxActions: number },
  logger: JsonlLogger,
): Promise<ExecutionResult> {
  const applied: RuleMatch[] = [];
  const skipped: RuleMatch[] = [];

  for (const match of matches) {
    if (applied.length >= options.maxActions) {
      skipped.push(match);
      continue;
    }

    if (options.dryRun) {
      await logger.info("Dry-run action", {
        ruleId: match.ruleId,
        campaignId: match.campaignId,
        action: match.action,
      });
      applied.push(match);
      continue;
    }

    try {
      switch (match.action.type) {
        case "pause_campaign":
          await client.pauseCampaign(match.campaignId);
          break;
        case "resume_campaign":
          await client.resumeCampaign(match.campaignId);
          break;
        case "set_bid":
          await client.setBid(match.campaignId, match.action.value);
          break;
        default:
          throw new Error(`Unsupported action: ${JSON.stringify(match.action)}`);
      }
      await logger.info("Applied action", {
        ruleId: match.ruleId,
        campaignId: match.campaignId,
        action: match.action,
      });
      applied.push(match);
    } catch (error) {
      await logger.error("Failed to apply action", {
        ruleId: match.ruleId,
        campaignId: match.campaignId,
        action: match.action,
        error: error instanceof Error ? error.message : String(error),
      });
      skipped.push(match);
    }
  }

  return { applied, skipped };
}
