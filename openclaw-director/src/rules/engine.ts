import { RuleCondition, RuleDefinition, RuleMatch, CampaignStats } from "./types.js";

function evaluateCondition(stats: CampaignStats, condition: RuleCondition): boolean {
  const actual = stats[condition.metric];
  const expected = condition.value;
  switch (condition.operator) {
    case ">":
      return actual > expected;
    case ">=":
      return actual >= expected;
    case "<":
      return actual < expected;
    case "<=":
      return actual <= expected;
    case "==":
      return actual === expected;
    case "!=":
      return actual !== expected;
    default:
      return false;
  }
}

export function evaluateRules(
  rules: RuleDefinition[],
  stats: CampaignStats[],
): RuleMatch[] {
  const matches: RuleMatch[] = [];

  for (const campaign of stats) {
    for (const rule of rules) {
      if (!rule.enabled) {
        continue;
      }
      const isMatch = rule.conditions.every((condition) =>
        evaluateCondition(campaign, condition),
      );
      if (isMatch) {
        matches.push({
          ruleId: rule.id,
          campaignId: campaign.campaignId,
          action: rule.action,
          stats: campaign,
        });
      }
    }
  }

  return matches;
}
