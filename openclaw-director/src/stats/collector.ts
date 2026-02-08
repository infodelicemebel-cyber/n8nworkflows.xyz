import { CampaignStats } from "../rules/types.js";
import { DateRange, YandexDirectClient } from "../yandex/client.js";

export async function collectCampaignStats(
  client: YandexDirectClient,
  range: DateRange,
): Promise<CampaignStats[]> {
  return client.fetchCampaignStats(range);
}
