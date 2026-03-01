import { vi } from 'vitest'

// Type definitions for mocked invoke
type InvokeHandler<T = unknown> = (cmd: string, args?: Record<string, unknown>) => Promise<T>

// Store for mock implementations
let mockInvokeHandler: InvokeHandler = async () => {
  throw new Error('invoke() called without mock implementation')
}

// Mock implementation of Tauri's invoke function
export const invoke = vi.fn(<T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T> => {
  return mockInvokeHandler(cmd, args) as Promise<T>
})

// Helper to set mock implementation for a specific command
export function mockInvokeCommand<T>(command: string, result: T | Error): void {
  const existingHandler = mockInvokeHandler
  mockInvokeHandler = async (cmd: string, args?: Record<string, unknown>) => {
    if (cmd === command) {
      if (result instanceof Error) {
        throw result
      }
      return result
    }
    return existingHandler(cmd, args)
  }
}

// Helper to set a custom handler for more complex scenarios
export function mockInvokeWithHandler(handler: InvokeHandler): void {
  mockInvokeHandler = handler
}

// Reset all mocks between tests
export function resetTauriMocks(): void {
  vi.clearAllMocks()
  mockInvokeHandler = async () => {
    throw new Error('invoke() called without mock implementation')
  }
}

// Common mock responses for ConfigFile operations
export interface MockConfigFile {
  name: string
  path: string
  content: Record<string, unknown>
}

export const mockConfigFiles: MockConfigFile[] = [
  {
    name: 'settings.json',
    path: '/home/user/.claude/settings.json',
    content: { theme: 'dark', fontSize: 14 },
  },
  {
    name: 'settings.dev.json',
    path: '/home/user/.claude/settings.dev.json',
    content: { theme: 'light', fontSize: 16, debug: true },
  },
]

// Default mock implementations for common commands
export function setupDefaultMocks(): void {
  mockInvokeWithHandler(async (cmd: string, args?: Record<string, unknown>) => {
    switch (cmd) {
      case 'load_configs':
        return mockConfigFiles
      case 'save_config':
        return undefined
      case 'create_config':
        return {
          name: args?.name,
          path: `/home/user/.claude/${args?.name}`,
          content: args?.content || {},
        }
      case 'delete_config':
        return undefined
      case 'get_current_directory':
        return '/home/user/.claude'
      case 'select_claude_directory':
        return '/home/user/.claude'
      case 'set_claude_directory':
        return undefined
      default:
        throw new Error(`Unknown command: ${cmd}`)
    }
  })
}

// Re-export the module
export default { invoke }