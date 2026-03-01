import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Use vi.hoisted to define the mock before the mock call is hoisted
const mockInvoke = vi.hoisted(() => vi.fn())

vi.mock('@tauri-apps/api/core', () => ({
  invoke: mockInvoke,
}))

// Import after mocking
import {
  loadConfigs,
  saveConfig,
  createConfig,
  deleteConfig,
  getCurrentDirectory,
  selectClaudeDirectory,
} from '../useConfig'
import type { ConfigFile } from '../useConfig'

describe('useConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  describe('loadConfigs', () => {
    it('should return ConfigFile array on success', async () => {
      const mockConfigs: ConfigFile[] = [
        { name: 'settings.json', path: '/path/settings.json', content: { key: 'value' } },
      ]
      mockInvoke.mockResolvedValueOnce(mockConfigs)

      const result = await loadConfigs()

      expect(mockInvoke).toHaveBeenCalledWith('load_configs')
      expect(result).toEqual(mockConfigs)
    })

    it('should propagate errors', async () => {
      const error = new Error('Failed to load')
      mockInvoke.mockRejectedValueOnce(error)

      await expect(loadConfigs()).rejects.toThrow('Failed to load')
    })
  })

  describe('saveConfig', () => {
    it('should call invoke with correct params', async () => {
      const path = '/path/config.json'
      const content = { key: 'value' }
      mockInvoke.mockResolvedValueOnce(undefined)

      await saveConfig(path, content)

      expect(mockInvoke).toHaveBeenCalledWith('save_config', { path, content })
    })

    it('should propagate errors', async () => {
      const error = new Error('Save failed')
      mockInvoke.mockRejectedValueOnce(error)

      await expect(saveConfig('/path', {})).rejects.toThrow('Save failed')
    })
  })

  describe('createConfig', () => {
    it('should return new ConfigFile', async () => {
      const newConfig: ConfigFile = {
        name: 'new.json',
        path: '/path/new.json',
        content: {},
      }
      mockInvoke.mockResolvedValueOnce(newConfig)

      const result = await createConfig('new', {})

      expect(mockInvoke).toHaveBeenCalledWith('create_config', { name: 'new', content: {} })
      expect(result).toEqual(newConfig)
    })

    it('should handle duplicate error', async () => {
      mockInvoke.mockRejectedValueOnce(new Error('File already exists'))

      await expect(createConfig('existing', {})).rejects.toThrow('File already exists')
    })
  })

  describe('deleteConfig', () => {
    it('should call invoke with path', async () => {
      mockInvoke.mockResolvedValueOnce(undefined)

      await deleteConfig('/path/to/delete.json')

      expect(mockInvoke).toHaveBeenCalledWith('delete_config', { path: '/path/to/delete.json' })
    })

    it('should propagate errors', async () => {
      mockInvoke.mockRejectedValueOnce(new Error('Delete failed'))

      await expect(deleteConfig('/path')).rejects.toThrow('Delete failed')
    })
  })

  describe('getCurrentDirectory', () => {
    it('should return current directory string', async () => {
      mockInvoke.mockResolvedValueOnce('/home/user/.claude')

      const result = await getCurrentDirectory()

      expect(mockInvoke).toHaveBeenCalledWith('get_current_directory')
      expect(result).toBe('/home/user/.claude')
    })
  })

  describe('selectClaudeDirectory', () => {
    it('should return selected directory', async () => {
      mockInvoke.mockResolvedValueOnce('/selected/path')

      const result = await selectClaudeDirectory()

      expect(mockInvoke).toHaveBeenCalledWith('select_claude_directory')
      expect(result).toBe('/selected/path')
    })
  })
})