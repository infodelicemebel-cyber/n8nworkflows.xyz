import { setTimeout as delay } from "node:timers/promises";
import { CampaignStats } from "../rules/types.js";

export interface YandexClientConfig {
  apiBaseUrl: string;
  statsEndpoint: string;
  rateLimitPerSecond: number;
}

export interface YandexAccount {
  name: string;
  login: string;
  accessToken: string;
}

export interface DateRange {
  from: string;
  to: string;
}

export class YandexDirectClient {
  private readonly minDelayMs: number;

  constructor(
    private readonly account: YandexAccount,
    private readonly config: YandexClientConfig,
  ) {
    this.minDelayMs = Math.ceil(1000 / config.rateLimitPerSecond);
  }

  private async request<T>(url: string, body: unknown): Promise<T> {
    await delay(this.minDelayMs);
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.account.accessToken}`,
        "Client-Login": this.account.login,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `Yandex Direct API error (${response.status}): ${text || response.statusText}`,
      );
    }

    return (await response.json()) as T;
  }

  async fetchCampaignStats(range: DateRange): Promise<CampaignStats[]> {
    const payload = {
      params: {
        SelectionCriteria: {
          DateFrom: range.from,
          DateTo: range.to,
        },
        FieldNames: [
          "CampaignId",
          "Impressions",
          "Clicks",
          "Cost",
          "Ctr",
          "AvgCpc",
          "Conversions",
        ],
      },
    };

    const data = await this.request<{ data?: Array<Record<string, string>> }>(
      this.config.statsEndpoint,
      payload,
    );

    const rows = data.data ?? [];
    return rows.map((row) => ({
      campaignId: row.CampaignId,
      impressions: Number(row.Impressions ?? 0),
      clicks: Number(row.Clicks ?? 0),
      cost: Number(row.Cost ?? 0),
      ctr: Number(row.Ctr ?? 0),
      avgCpc: Number(row.AvgCpc ?? 0),
      conversions: Number(row.Conversions ?? 0),
    }));
  }

  async pauseCampaign(campaignId: string): Promise<void> {
    await this.request(`${this.config.apiBaseUrl}/campaigns`, {
      method: "update",
      params: {
        Campaigns: [{ Id: Number(campaignId), State: "OFF" }],
      },
    });
  }

  async resumeCampaign(campaignId: string): Promise<void> {
    await this.request(`${this.config.apiBaseUrl}/campaigns`, {
      method: "update",
      params: {
        Campaigns: [{ Id: Number(campaignId), State: "ON" }],
      },
    });
  }

  async setBid(campaignId: string, bid: number): Promise<void> {
    await this.request(`${this.config.apiBaseUrl}/bids`, {
      method: "set",
      params: {
        Bids: [
          {
            CampaignId: Number(campaignId),
            Bid: bid,
          },
        ],
      },
    });
  }
}
