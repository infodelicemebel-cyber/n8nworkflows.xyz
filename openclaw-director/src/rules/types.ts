export type Metric =
  | "impressions"
  | "clicks"
  | "cost"
  | "ctr"
  | "avgCpc"
  | "conversions";

export type Operator = ">" | ">=" | "<" | "<=" | "==" | "!=";

export interface RuleCondition {
  metric: Metric;
  operator: Operator;
  value: number;
}

export type RuleAction =
  | { type: "pause_campaign" }
  | { type: "resume_campaign" }
  | { type: "set_bid"; value: number };

export interface RuleDefinition {
  id: string;
  enabled: boolean;
  description?: string;
  conditions: RuleCondition[];
  action: RuleAction;
}

export interface RuleSet {
  rules: RuleDefinition[];
}

export interface CampaignStats {
  campaignId: string;
  impressions: number;
  clicks: number;
  cost: number;
  ctr: number;
  avgCpc: number;
  conversions: number;
}

export interface RuleMatch {
  ruleId: string;
  campaignId: string;
  action: RuleAction;
  stats: CampaignStats;
}
