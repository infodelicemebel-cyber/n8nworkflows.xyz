# OpenClaw Yandex Direct AI-Директолог

## Архитектура

**Поток данных**
1. **Config Loader** загружает конфиги (`sample.config.json`, `sample.rules.json`) и подставляет env-переменные.
2. **Yandex API Client** собирает статистику по allowlist-кампаниям.
3. **Rule Engine** оценивает правила и формирует список действий.
4. **Action Executor** применяет действия (или делает dry-run) с лимитом изменений за запуск.
5. **Telemetry** отправляет JSONL-логи и уведомления в Telegram.

**Слои**
- `src/yandex` — адаптер к API Яндекс.Директа.
- `src/stats` — сбор статистики (impressions, clicks, cost, ctr, avgCpc, conversions).
- `src/rules` — rule-engine и типы правил.
- `src/actions` — выполнение действий (pause/resume/ставки).
- `src/telemetry` — уведомления и оповещения.
- `src/logger.ts` — JSONL логирование.

## Структура проекта
```
openclaw-director/
  config/
    openclaw.yaml
    sample.config.json
    sample.rules.json
  src/
    actions/
      executor.ts
    rules/
      engine.ts
      types.ts
    stats/
      collector.ts
    telemetry/
      telegram.ts
    yandex/
      client.ts
    config.ts
    index.ts
    logger.ts
  package.json
  tsconfig.json
  README.md
```

## Конфигурация

### `config/sample.config.json`
- `dryRun`: режим dry-run (true/false).
- `maxActionsPerRun`: лимит изменений за запуск.
- `logFile`: путь для JSONL-логов.
- `dateRange`: период для статистики.
- `telegram`: `botToken`, `chatId`.
- `yandex`: base URL и rate limit.
- `accounts`: массив аккаунтов, `allowlistCampaignIds` ограничивает кампании.

### `config/sample.rules.json`
Пример правил:
- `pause_campaign` — пауза кампании.
- `resume_campaign` — возобновление.
- `set_bid` — установка ставки.

## Запуск локально
```bash
npm install
npm run build
CONFIG_PATH=./config/sample.config.json RULES_PATH=./config/sample.rules.json npm run start
```

## Запуск через OpenClaw
```bash
npm install
npm run build
openclaw run ./config/openclaw.yaml
```

## Примечания
- Для dry-run не выполняются реальные изменения в API.
- Лимит действий применяется на весь запуск, даже при мультиаккаунте.
- Логи пишутся в JSONL и пригодны для дальнейшего парсинга/мониторинга.
