type Level = "info" | "warn" | "error" | "debug";

function emit(level: Level, scope: string, msg: string, extra?: Record<string, unknown>) {
  const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${scope}] ${msg}`;
  if (extra) console.log(line, extra);
  else console.log(line);
}

export function createLogger(scope: string) {
  return {
    info: (msg: string, extra?: Record<string, unknown>) => emit("info", scope, msg, extra),
    warn: (msg: string, extra?: Record<string, unknown>) => emit("warn", scope, msg, extra),
    error: (msg: string, extra?: Record<string, unknown>) => emit("error", scope, msg, extra),
    debug: (msg: string, extra?: Record<string, unknown>) => emit("debug", scope, msg, extra),
  };
}

export type Logger = ReturnType<typeof createLogger>;
