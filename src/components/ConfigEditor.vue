<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ConfigFile } from '../composables/useConfig'

const props = defineProps<{
  config: ConfigFile
  reference: ConfigFile | null
}>()

const emit = defineEmits<{
  save: [config: ConfigFile, content: Record<string, unknown>]
  copyFromReference: []
}>()

const editedContent = ref<string>('')
const parseError = ref<string | null>(null)
const isEditing = ref(false)

watch(() => props.config, (newConfig) => {
  editedContent.value = JSON.stringify(newConfig.content, null, 2)
  parseError.value = null
}, { immediate: true })

const handleInput = () => {
  isEditing.value = true
  try {
    JSON.parse(editedContent.value)
    parseError.value = null
  } catch (e) {
    parseError.value = `JSON 格式错误: ${e}`
  }
}

const handleSave = () => {
  if (parseError.value) return

  try {
    const content = JSON.parse(editedContent.value)
    emit('save', props.config, content)
    isEditing.value = false
  } catch (e) {
    parseError.value = `解析失败: ${e}`
  }
}

const handleCancel = () => {
  editedContent.value = JSON.stringify(props.config.content, null, 2)
  parseError.value = null
  isEditing.value = false
}

const handleCopyFromReference = () => {
  emit('copyFromReference')
  isEditing.value = true
}
</script>

<template>
  <div class="config-editor">
    <div class="editor-header">
      <h2>{{ config.name }}</h2>
      <div class="editor-actions">
        <button
          v-if="reference"
          class="btn-copy-ref"
          @click="handleCopyFromReference"
          title="从参考配置复制内容"
        >
          📋 从参考复制
        </button>
        <button
          v-if="isEditing"
          class="btn-cancel"
          @click="handleCancel"
        >
          取消
        </button>
        <button
          class="btn-save"
          :disabled="!!parseError"
          @click="handleSave"
        >
          保存
        </button>
      </div>
    </div>

    <div class="editor-info">
      <span class="file-path">{{ config.path }}</span>
      <span v-if="isEditing" class="editing-badge">编辑中</span>
    </div>

    <div v-if="parseError" class="parse-error">
      {{ parseError }}
    </div>

    <div class="editor-content">
      <textarea
        v-model="editedContent"
        class="json-textarea"
        spellcheck="false"
        @input="handleInput"
      />
    </div>
  </div>
</template>

<style scoped>
.config-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-primary);
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

.editor-header h2 {
  font-size: 1.1rem;
  font-weight: 600;
}

.editor-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-copy-ref {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
}

.btn-copy-ref:hover {
  background: var(--border);
}

.btn-save, .btn-cancel {
  padding: 0.4rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
}

.btn-save {
  background: var(--accent);
  color: var(--bg-primary);
}

.btn-save:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-save:hover:not(:disabled) {
  background: var(--accent-hover);
}

.btn-cancel {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.editor-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--bg-secondary);
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.editing-badge {
  background: var(--accent);
  color: var(--bg-primary);
  padding: 0.1rem 0.4rem;
  border-radius: 3px;
  font-size: 0.75rem;
}

.parse-error {
  padding: 0.5rem 1rem;
  background: rgba(243, 139, 168, 0.1);
  color: var(--error);
  font-size: 0.85rem;
}

.editor-content {
  flex: 1;
  overflow: hidden;
  padding: 0.5rem;
}

.json-textarea {
  width: 100%;
  height: 100%;
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 1rem;
  font-family: 'Fira Code', 'Monaco', 'Consolas', monospace;
  font-size: 0.9rem;
  line-height: 1.5;
  resize: none;
}

.json-textarea:focus {
  outline: none;
  border-color: var(--accent);
}
</style>