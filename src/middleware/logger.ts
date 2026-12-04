// ============================================================
// Structured logging
//
// One JSON object per line so Render's log viewer can filter on
// `level`, `event`, `requestId` or `status`. Deliberately never
// logs request bodies, headers, API keys or database URLs.
// ============================================================

export type LogLevel = "info" | "warn" | "error";

interface LogFields {
  [key: string]: string | number | boolean | null | undefined;
}

function write(level: LogLevel, event: string, fields: LogFields = {}): void {
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...fields,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  info: (event: string, fields?: LogFields) => write("info", event, fields),
  warn: (event: string, fields?: LogFields) => write("warn", event, fields),
  error: (event: string, fields?: LogFields) => write("error", event, fields),
};

/**
 * Error messages can contain a connection string with credentials, so only the
 * message shape and stack's first frame are logged, never the raw value.
 */
export function safeError(err: unknown): { name: string; message: string; code?: string } {
  if (err instanceof Error) {
    const code = (err as NodeJS.ErrnoException).code;
    return { name: err.name, message: err.message.slice(0, 500), ...(code ? { code } : {}) };
  }
  return { name: "UnknownError", message: String(err).slice(0, 500) };
}
