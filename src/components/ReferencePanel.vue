<script setup lang="ts">
import { computed } from 'vue'
import type { ConfigFile } from '../composables/useConfig'

const props = defineProps<{
  config: ConfigFile
}>()

const emit = defineEmits<{
  close: []
}>()

const formattedContent = computed(() => {
  return JSON.stringify(props.config.content, null, 2)
})
</script>

<template>
  <div class="reference-panel">
    <div class="panel-header">
      <h3>📋 参考配置</h3>
      <button class="btn-close" @click="emit('close')">✕</button>
    </div>

    <div class="panel-info">
      <span class="file-name">{{ config.name }}</span>
    </div>

    <div class="panel-content">
      <pre>{{ formattedContent }}</pre>
    </div>
  </div>
</template>

<style scoped>
.reference-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

.panel-header h3 {
  font-size: 1rem;
  font-weight: 600;
}

.btn-close {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 1.2rem;
  padding: 0.2rem 0.5rem;
}

.btn-close:hover {
  color: var(--text-primary);
}

.panel-info {
  padding: 0.5rem 1rem;
  background: var(--bg-tertiary);
  font-size: 0.85rem;
}

.file-name {
  color: var(--accent);
}

.panel-content {
  flex: 1;
  overflow: auto;
  padding: 0.5rem;
}

.panel-content pre {
  background: var(--bg-primary);
  padding: 1rem;
  border-radius: 4px;
  font-family: 'Fira Code', 'Monaco', 'Consolas', monospace;
  font-size: 0.85rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
}
</style>