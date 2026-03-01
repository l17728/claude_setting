<script setup lang="ts">
import { ref, onMounted } from 'vue'
import ConfigList from './components/ConfigList.vue'
import ConfigEditor from './components/ConfigEditor.vue'
import ReferencePanel from './components/ReferencePanel.vue'
import { loadConfigs, saveConfig, createConfig, deleteConfig } from './composables/useConfig'
import { createLogger } from './utils/logger'

const log = createLogger('App')

export interface ConfigFile {
  name: string
  path: string
  content: Record<string, unknown>
}

const configFiles = ref<ConfigFile[]>([])
const currentConfig = ref<ConfigFile | null>(null)
const referenceConfig = ref<ConfigFile | null>(null)
const isLoading = ref(false)
const error = ref<string | null>(null)

const selectConfig = (config: ConfigFile) => {
  log.debug('Selecting config', { name: config.name, path: config.path })
  currentConfig.value = config
}

const setReference = (config: ConfigFile) => {
  log.info('Setting reference config', { name: config.name })
  referenceConfig.value = config
}

const handleSave = async (config: ConfigFile, newContent: Record<string, unknown>) => {
  log.info('Saving config', { path: config.path })
  try {
    await saveConfig(config.path, newContent)
    config.content = newContent
    error.value = null
    log.info('Config saved successfully', { path: config.path })
  } catch (e) {
    const errorMsg = `保存失败: ${e}`
    log.error('Failed to save config', { path: config.path, error: String(e) })
    error.value = errorMsg
  }
}

const handleCreate = async (name: string, baseContent?: Record<string, unknown>) => {
  log.info('Creating config', { name })
  try {
    const newConfig = await createConfig(name, baseContent || {})
    configFiles.value.push(newConfig)
    currentConfig.value = newConfig
    error.value = null
    log.info('Config created successfully', { name: newConfig.name, path: newConfig.path })
  } catch (e) {
    const errorMsg = `创建失败: ${e}`
    log.error('Failed to create config', { name, error: String(e) })
    error.value = errorMsg
  }
}

const handleDelete = async (config: ConfigFile) => {
  log.info('Deleting config', { name: config.name, path: config.path })
  try {
    await deleteConfig(config.path)
    configFiles.value = configFiles.value.filter(c => c.path !== config.path)
    if (currentConfig.value?.path === config.path) {
      currentConfig.value = null
    }
    error.value = null
    log.info('Config deleted successfully', { path: config.path })
  } catch (e) {
    const errorMsg = `删除失败: ${e}`
    log.error('Failed to delete config', { path: config.path, error: String(e) })
    error.value = errorMsg
  }
}

const handleCopyFromReference = () => {
  if (currentConfig.value && referenceConfig.value) {
    log.info('Copying content from reference', {
      from: referenceConfig.value.name,
      to: currentConfig.value.name
    })
    currentConfig.value.content = JSON.parse(JSON.stringify(referenceConfig.value.content))
  }
}

onMounted(async () => {
  log.info('App mounted, loading configs')
  isLoading.value = true
  try {
    configFiles.value = await loadConfigs()
    log.info('Configs loaded', { count: configFiles.value.length })
  } catch (e) {
    const errorMsg = `加载配置失败: ${e}`
    log.error('Failed to load configs', { error: String(e) })
    error.value = errorMsg
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <div class="app-container">
    <header class="app-header">
      <h1>Claude Config Manager</h1>
      <p class="error" v-if="error">{{ error }}</p>
    </header>

    <main class="app-main">
      <aside class="sidebar">
        <ConfigList
          :configs="configFiles"
          :current="currentConfig"
          :is-loading="isLoading"
          @select="selectConfig"
          @create="handleCreate"
          @delete="handleDelete"
          @set-reference="setReference"
        />
      </aside>

      <section class="editor-section">
        <ConfigEditor
          v-if="currentConfig"
          :config="currentConfig"
          :reference="referenceConfig"
          @save="handleSave"
          @copy-from-reference="handleCopyFromReference"
        />
        <div v-else class="placeholder">
          <p>请从左侧选择一个配置文件</p>
        </div>
      </section>

      <aside class="reference-panel" v-if="referenceConfig">
        <ReferencePanel
          :config="referenceConfig"
          @close="referenceConfig = null"
        />
      </aside>
    </main>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --bg-primary: #1e1e2e;
  --bg-secondary: #2a2a3e;
  --bg-tertiary: #363650;
  --text-primary: #cdd6f4;
  --text-secondary: #a6adc8;
  --accent: #89b4fa;
  --accent-hover: #b4befe;
  --border: #45475a;
  --error: #f38ba8;
  --success: #a6e3a1;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.app-header {
  padding: 1rem 1.5rem;
  background-color: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.app-header h1 {
  font-size: 1.5rem;
  font-weight: 600;
}

.error {
  color: var(--error);
  margin-top: 0.5rem;
}

.app-main {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 250px;
  background-color: var(--bg-secondary);
  border-right: 1px solid var(--border);
  overflow-y: auto;
}

.editor-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.placeholder {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
}

.reference-panel {
  width: 350px;
  background-color: var(--bg-secondary);
  border-left: 1px solid var(--border);
  overflow-y: auto;
}
</style>