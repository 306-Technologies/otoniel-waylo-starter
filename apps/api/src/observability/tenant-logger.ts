import { logger as reporter } from "@medusajs/framework/logger"
import type { Logger } from "@medusajs/framework/types"
import { logs, SeverityNumber } from "@opentelemetry/api-logs"

type Level = "error" | "warn" | "info" | "http" | "debug"

const SEVERITY: Record<Level, SeverityNumber> = {
  error: SeverityNumber.ERROR,
  warn: SeverityNumber.WARN,
  info: SeverityNumber.INFO,
  http: SeverityNumber.DEBUG,
  debug: SeverityNumber.DEBUG,
}

const otel = logs.getLogger("waylo-commerce")

// Medusa's own logger keeps writing JSON to stdout in production; each record also goes to the OpenTelemetry log
// pipeline, where the resource adds `tenant.id`. Without an OTLP endpoint the global provider is a no-op.
function emit(level: Level, message: string | Error, error?: Error): void {
  const failure = message instanceof Error ? message : error
  otel.emit({
    severityNumber: SEVERITY[level],
    severityText: level.toUpperCase(),
    body: message instanceof Error ? message.message : message,
    attributes: failure
      ? { "exception.type": failure.name, "exception.message": failure.message, "exception.stacktrace": failure.stack ?? "" }
      : {},
  })
}

export const tenantLogger: Logger = {
  panic: (data) => reporter.panic(data),
  shouldLog: (level) => reporter.shouldLog(level),
  setLogLevel: (level) => reporter.setLogLevel(level),
  unsetLogLevel: () => reporter.unsetLogLevel(),
  activity: (message, config) => reporter.activity(message, config),
  progress: (activityId, message) => reporter.progress(activityId, message),
  failure: (activityId, message) => reporter.failure(activityId, message),
  success: (activityId, message) => reporter.success(activityId, message),
  log: (...args) => reporter.log(...args),
  silly: (message) => reporter.silly(message),
  verbose: (message) => reporter.verbose(message),
  error: (messageOrError, error) => {
    emit("error", messageOrError, error)
    reporter.error(messageOrError, error)
  },
  warn: (message) => {
    emit("warn", message)
    reporter.warn(message)
  },
  info: (message) => {
    emit("info", message)
    reporter.info(message)
  },
  http: (message) => {
    emit("http", message)
    reporter.http(message)
  },
  debug: (message) => {
    emit("debug", message)
    reporter.debug(message)
  },
}
