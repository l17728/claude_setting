/**
 * Tauri API Mock for E2E Testing
 *
 * This file mocks the Tauri invoke API for Playwright E2E tests.
 * It should be injected into the page before tests run.
 */

// Store for mock implementations
const mockHandlers: Map<string, (...args: unknown[]) => Promise<unknown>> = new Map()

// Default mock implementations
const defaultHandlers = {
  'load_configs': async () => [
    { name: 'settings.json', path: '/home/user/.claude/settings.json', content: { theme: 'dark' } },
    { name: 'settings.dev.json', path: '/home/user/.claude/settings.dev.json', content: { theme: 'light', debug: true } },
  ],
  'save_config': async () => undefined,
  'create_config': async ({ name, content }: { name: string; content: unknown }) => ({
    name: name.endsWith('.json') ? name : `${name}.json`,
    path: `/home/user/.claude/${name.endsWith('.json') ? name : `${name}.json`}`,
    content,
  }),
  'delete_config': async () => undefined,
  'get_current_directory': async () => '/home/user/.claude',
  'select_claude_directory': async () => '/home/user/.claude',
  'set_claude_directory': async () => undefined,
  'load_config_by_path': async ({ path }: { path: string }) => ({
    name: path.split('/').pop() || 'config.json',
    path,
    content: {},
  }),
}

// Mock invoke function
async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  console.log(`[Tauri Mock] invoke('${cmd}', ${JSON.stringify(args)})`)

  const handler = mockHandlers.get(cmd) || (defaultHandlers as Record<string, (...args: unknown[]) => Promise<unknown>>)[cmd]

  if (!handler) {
    throw new Error(`Unknown command: ${cmd}`)
  }

  return handler(args) as Promise<T>
}

// Set custom handler for a command
function mockCommand(cmd: string, handler: (...args: unknown[]) => Promise<unknown>) {
  mockHandlers.set(cmd, handler)
}

// Reset all custom handlers
function resetMocks() {
  mockHandlers.clear()
}

// Expose to window for E2E test access
;(window as unknown as Record<string, unknown>).__TAURI__ = {
  invoke,
  mockCommand,
  resetMocks,
}

// Also expose individually for direct access
;(window as unknown as Record<string, unknown>).tauriMock = {
  invoke,
  mockCommand,
  resetMocks,
}

console.log('[Tauri Mock] API mock loaded')