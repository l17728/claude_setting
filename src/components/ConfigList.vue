<script setup lang="ts">
import { ref } from 'vue'
import type { ConfigFile } from '../composables/useConfig'

const props = defineProps<{
  configs: ConfigFile[]
  current: ConfigFile | null
  isLoading: boolean
}>()

const emit = defineEmits<{
  select: [config: ConfigFile]
  create: [name: string]
  delete: [config: ConfigFile]
  setReference: [config: ConfigFile]
}>()

const newConfigName = ref('')
const showCreateForm = ref(false)

const handleCreate = () => {
  if (newConfigName.value.trim()) {
    emit('create', newConfigName.value.trim())
    newConfigName.value = ''
    showCreateForm.value = false
  }
}

const handleSelect = (config: ConfigFile) => {
  emit('select', config)
}

const handleSetReference = (config: ConfigFile, event: Event) => {
  event.stopPropagation()
  emit('setReference', config)
}

const handleDelete = (config: ConfigFile, event: Event) => {
  event.stopPropagation()
  if (confirm(`确定要删除 ${config.name} 吗?`)) {
    emit('delete', config)
  }
}
</script>

<template>
  <div class="config-list">
    <div class="list-header">
      <h2>配置文件</h2>
      <button class="btn-create" @click="showCreateForm = !showCreateForm">
        + 新建
      </button>
    </div>

    <div v-if="showCreateForm" class="create-form">
      <input
        v-model="newConfigName"
        type="text"
        placeholder="配置名称 (如: settings.dev)"
        @keyup.enter="handleCreate"
      />
      <div class="form-actions">
        <button class="btn-confirm" @click="handleCreate">创建</button>
        <button class="btn-cancel" @click="showCreateForm = false">取消</button>
      </div>
    </div>

    <div v-if="isLoading" class="loading">
      加载中...
    </div>

    <ul v-else class="file-list">
      <li
        v-for="config in configs"
        :key="config.path"
        :class="['file-item', { active: current?.path === config.path }]"
        @click="handleSelect(config)"
      >
        <span class="file-name">{{ config.name }}</span>
        <div class="file-actions">
          <button class="btn-icon" title="设为参考" @click="handleSetReference(config, $event)">
            📋
          </button>
          <button class="btn-icon delete" title="删除" @click="handleDelete(config, $event)">
            🗑️
          </button>
        </div>
      </li>
    </ul>

    <p v-if="!isLoading && configs.length === 0" class="empty">
      未找到配置文件
    </p>
  </div>
</template>

<style scoped>
.config-list {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

.list-header h2 {
  font-size: 1rem;
  font-weight: 600;
}

.btn-create {
  background: var(--accent);
  color: var(--bg-primary);
  border: none;
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
}

.btn-create:hover {
  background: var(--accent-hover);
}

.create-form {
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

.create-form input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.form-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-confirm, .btn-cancel {
  flex: 1;
  padding: 0.4rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-confirm {
  background: var(--accent);
  color: var(--bg-primary);
}

.btn-cancel {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.loading, .empty {
  padding: 1rem;
  text-align: center;
  color: var(--text-secondary);
}

.file-list {
  list-style: none;
  overflow-y: auto;
  flex: 1;
}

.file-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
}

.file-item:hover {
  background: var(--bg-tertiary);
}

.file-item.active {
  background: var(--bg-tertiary);
  border-left: 3px solid var(--accent);
}

.file-name {
  font-size: 0.9rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-actions {
  display: flex;
  gap: 0.25rem;
  opacity: 0;
}

.file-item:hover .file-actions {
  opacity: 1;
}

.btn-icon {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 0.9rem;
  padding: 0.2rem;
}

.btn-icon.delete:hover {
  filter: brightness(1.2);
}
</style>