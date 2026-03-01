/**
 * Tauri API Mock for Browser/E2E Testing
 *
 * This module provides mock implementations of Tauri API functions
 * for use in E2E testing with Playwright or regular browser environments.
 */

// Simulated config storage for testing
const configStore = new Map<string, { name: string; path: string; content: unknown }>()
let configIdCounter = 0

// Default config directory
let claudeDirectory = '/home/user/.claude'

// Mock implementations
const mockHandlers: Record<string, (...args: unknown[]) => Promise<unknown>> = {
  'load_configs': async () => {
    const configs = Array.from(configStore.values())
    // Return some default configs if empty
    if (configs.length === 0) {
      return [
        { name: 'settings.json', path: `${claudeDirectory}/settings.json`, content: { theme: 'dark', fontSize: 14 } },
        { name: 'settings.dev.json', path: `${claudeDirectory}/settings.dev.json`, content: { theme: 'light', debug: true } },
      ]
    }
    return configs
  },

  'save_config': async ({ path, content }: { path: string; content: unknown }) => {
    const existing = Array.from(configStore.entries()).find(([_, v]) => v.path === path)
    if (existing) {
      configStore.set(existing[0], { ...existing[1], content })
    }
    return undefined
  },

  'create_config': async ({ name, content }: { name: string; content: unknown }) => {
    const fileName = name.endsWith('.json') ? name : `${name}.json`
    const id = `config-${++configIdCounter}`
    const newConfig = {
      name: fileName,
      path: `${claudeDirectory}/${fileName}`,
      content,
    }
    configStore.set(id, newConfig)
    return newConfig
  },

  'delete_config': async ({ path }: { path: string }) => {
    const entry = Array.from(configStore.entries()).find(([_, v]) => v.path === path)
    if (entry) {
      configStore.delete(entry[0])
    }
    return undefined
  },

  'get_current_directory': async () => claudeDirectory,

  'select_claude_directory': async () => claudeDirectory,

  'set_claude_directory': async ({ directory }: { directory: string }) => {
    claudeDirectory = directory
    return undefined
  },

  'load_config_by_path': async ({ path }: { path: string }) => {
    const entry = Array.from(configStore.entries()).find(([_, v]) => v.path === path)
    if (entry) {
      return entry[1]
    }
    const parts = path.split('/')
    return {
      name: parts[parts.length - 1] || 'config.json',
      path,
      content: {},
    }
  },
}

/**
 * Invoke a Tauri command (mocked)
 */
export async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  console.log(`[Tauri Mock] invoke('${cmd}', ${JSON.stringify(args)})`)

  const handler = mockHandlers[cmd]
  if (!handler) {
    throw new Error(`Unknown command: ${cmd}`)
  }

  return handler(args) as Promise<T>
}

// Export other Tauri API mocks as needed
export { }

// Default export
export default { invoke }