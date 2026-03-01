import { invoke } from '@tauri-apps/api/core'
import { createLogger } from '../utils/logger'

const log = createLogger('useConfig')

export interface ConfigFile {
  name: string
  path: string
  content: Record<string, unknown>
}

export async function loadConfigs(): Promise<ConfigFile[]> {
  log.debug('Calling load_configs')
  try {
    const result = await invoke<ConfigFile[]>('load_configs')
    log.debug('load_configs succeeded', { count: result.length })
    return result
  } catch (error) {
    log.error('load_configs failed', { error: String(error) })
    throw error
  }
}

export async function saveConfig(path: string, content: Record<string, unknown>): Promise<void> {
  log.debug('Calling save_config', { path })
  try {
    await invoke('save_config', { path, content })
    log.debug('save_config succeeded', { path })
  } catch (error) {
    log.error('save_config failed', { path, error: String(error) })
    throw error
  }
}

export async function createConfig(name: string, content: Record<string, unknown>): Promise<ConfigFile> {
  log.debug('Calling create_config', { name })
  try {
    const result = await invoke<ConfigFile>('create_config', { name, content })
    log.debug('create_config succeeded', { name: result.name, path: result.path })
    return result
  } catch (error) {
    log.error('create_config failed', { name, error: String(error) })
    throw error
  }
}

export async function deleteConfig(path: string): Promise<void> {
  log.debug('Calling delete_config', { path })
  try {
    await invoke('delete_config', { path })
    log.debug('delete_config succeeded', { path })
  } catch (error) {
    log.error('delete_config failed', { path, error: String(error) })
    throw error
  }
}

export async function selectClaudeDirectory(): Promise<string | null> {
  log.debug('Calling select_claude_directory')
  try {
    const result = await invoke<string | null>('select_claude_directory')
    log.debug('select_claude_directory succeeded', { result })
    return result
  } catch (error) {
    log.error('select_claude_directory failed', { error: String(error) })
    throw error
  }
}

export async function getCurrentDirectory(): Promise<string> {
  log.debug('Calling get_current_directory')
  try {
    const result = await invoke<string>('get_current_directory')
    log.debug('get_current_directory succeeded', { result })
    return result
  } catch (error) {
    log.error('get_current_directory failed', { error: String(error) })
    throw error
  }
}