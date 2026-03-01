/**
 * Structured Logging Utility for Frontend
 *
 * Provides consistent logging with timestamps, levels, and component context.
 * In development, logs to console. In production, could be extended to send to backend.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  timestamp: string
  level: LogLevel
  component: string
  message: string
  data?: Record<string, unknown>
}

// Configure minimum log level based on environment
const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

// Default to 'info' in production, 'debug' in development
const MIN_LOG_LEVEL: LogLevel =
  import.meta.env.PROD ? 'info' : 'debug'

/**
 * Format a log entry for console output
 */
function formatLogEntry(entry: LogEntry): string {
  const levelColors = {
    debug: '\x1b[36m', // cyan
    info: '\x1b[32m',  // green
    warn: '\x1b[33m',  // yellow
    error: '\x1b[31m', // red
  }
  const reset = '\x1b[0m'
  const levelTag = `[${entry.level.toUpperCase().padEnd(5)}]`
  const timestamp = entry.timestamp
  const component = entry.component ? `[${entry.component}]` : ''

  // In browser, we can't use ANSI colors directly
  // Instead, we'll use console methods that provide coloring
  return `${timestamp} ${levelTag}${component} ${entry.message}`
}

/**
 * Log a message with structured format
 */
function log(
  level: LogLevel,
  component: string,
  message: string,
  data?: Record<string, unknown>
): void {
  // Check if this log level should be output
  if (LOG_LEVELS[level] < LOG_LEVELS[MIN_LOG_LEVEL]) {
    return
  }

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    component,
    message,
    data,
  }

  const formattedMessage = formatLogEntry(entry)

  // Use appropriate console method based on level
  switch (level) {
    case 'debug':
      console.debug(formattedMessage, data || '')
      break
    case 'info':
      console.info(formattedMessage, data || '')
      break
    case 'warn':
      console.warn(formattedMessage, data || '')
      break
    case 'error':
      console.error(formattedMessage, data || '')
      break
  }
}

/**
 * Create a logger for a specific component
 */
export function createLogger(component: string) {
  return {
    debug: (message: string, data?: Record<string, unknown>) =>
      log('debug', component, message, data),
    info: (message: string, data?: Record<string, unknown>) =>
      log('info', component, message, data),
    warn: (message: string, data?: Record<string, unknown>) =>
      log('warn', component, message, data),
    error: (message: string, data?: Record<string, unknown>) =>
      log('error', component, message, data),
  }
}

// Default logger for general use
export const logger = {
  debug: (message: string, data?: Record<string, unknown>) =>
    log('debug', 'App', message, data),
  info: (message: string, data?: Record<string, unknown>) =>
    log('info', 'App', message, data),
  warn: (message: string, data?: Record<string, unknown>) =>
    log('warn', 'App', message, data),
  error: (message: string, data?: Record<string, unknown>) =>
    log('error', 'App', message, data),
}

// Export a singleton for convenience
export default logger