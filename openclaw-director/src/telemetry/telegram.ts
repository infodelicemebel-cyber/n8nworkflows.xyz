export interface TelegramConfig {
  botToken: string;
  chatId: string;
}

export async function sendTelegramMessage(
  config: TelegramConfig,
  text: string,
): Promise<void> {
  if (!config.botToken || !config.chatId) {
    return;
  }

  const response = await fetch(
    `https://api.telegram.org/bot${config.botToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: config.chatId, text }),
    },
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Telegram API error (${response.status}): ${body || response.statusText}`,
    );
  }
}
