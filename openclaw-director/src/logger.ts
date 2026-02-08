import { mkdir, appendFile } from "node:fs/promises";
import { dirname } from "node:path";

export type LogLevel = "info" | "warn" | "error";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: Record<string, unknown>;
}

export class JsonlLogger {
  constructor(private readonly filePath: string) {}

  async log(level: LogLevel, message: string, data?: Record<string, unknown>) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };
    await mkdir(dirname(this.filePath), { recursive: true });
    await appendFile(this.filePath, `${JSON.stringify(entry)}\n`, "utf-8");
  }

  info(message: string, data?: Record<string, unknown>) {
    return this.log("info", message, data);
  }

  warn(message: string, data?: Record<string, unknown>) {
    return this.log("warn", message, data);
  }

  error(message: string, data?: Record<string, unknown>) {
    return this.log("error", message, data);
  }
}
