import { readFile } from "node:fs/promises";
import { z } from "zod";

const dateRangeSchema = z.object({
  from: z.string(),
  to: z.string(),
});

const accountSchema = z.object({
  name: z.string(),
  login: z.string(),
  accessToken: z.string(),
  allowlistCampaignIds: z.array(z.string()),
});

const configSchema = z.object({
  dryRun: z.boolean(),
  maxActionsPerRun: z.number().int().positive(),
  logFile: z.string(),
  dateRange: dateRangeSchema,
  telegram: z.object({
    botToken: z.string(),
    chatId: z.string(),
  }),
  yandex: z.object({
    apiBaseUrl: z.string(),
    statsEndpoint: z.string(),
    rateLimitPerSecond: z.number().int().positive(),
  }),
  accounts: z.array(accountSchema),
});

export type AppConfig = z.infer<typeof configSchema>;

const envVarPattern = /\$\{([A-Z0-9_]+)\}/g;

function resolveEnvPlaceholders(value: string): string {
  return value.replace(envVarPattern, (_, envName) => process.env[envName] ?? "");
}

function resolveConfig(value: unknown): unknown {
  if (typeof value === "string") {
    return resolveEnvPlaceholders(value);
  }
  if (Array.isArray(value)) {
    return value.map(resolveConfig);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [key, resolveConfig(val)]),
    );
  }
  return value;
}

export async function loadConfig(path: string): Promise<AppConfig> {
  const raw = await readFile(path, "utf-8");
  const parsed = JSON.parse(raw) as unknown;
  const resolved = resolveConfig(parsed);
  return configSchema.parse(resolved);
}
