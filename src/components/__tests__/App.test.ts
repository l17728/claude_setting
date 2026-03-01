import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import App from '../../App.vue'
import ConfigList from '../../components/ConfigList.vue'
import ConfigEditor from '../../components/ConfigEditor.vue'
import ReferencePanel from '../../components/ReferencePanel.vue'

// Use vi.hoisted to define the mock before the mock call is hoisted
const mockInvoke = vi.hoisted(() => vi.fn())

vi.mock('@tauri-apps/api/core', () => ({
  invoke: mockInvoke,
}))

// Mock window.confirm
const mockConfirm = vi.fn()
window.confirm = mockConfirm

describe('App.vue', () => {
  const mockConfigs = [
    { name: 'settings.json', path: '/path/settings.json', content: { key: 'value' } },
    { name: 'settings.dev.json', path: '/path/settings.dev.json', content: { dev: true } },
  ]

  const mountApp = async () => {
    const wrapper = mount(App, {
      global: {
        components: {
          ConfigList,
          ConfigEditor,
          ReferencePanel,
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockInvoke.mockReset()
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  describe('Load on mount', () => {
    it('calls loadConfigs on mount', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      await mountApp()

      expect(mockInvoke).toHaveBeenCalledWith('load_configs')
    })

    it('shows error on failure', async () => {
      mockInvoke.mockRejectedValueOnce(new Error('Failed to load'))
      const wrapper = await mountApp()

      expect(wrapper.find('.error').exists()).toBe(true)
      expect(wrapper.text()).toContain('加载配置失败')
    })
  })

  describe('CRUD operations', () => {
    it('create adds to list', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs) // Initial load

      const newConfig = {
        name: 'new.json',
        path: '/path/new.json',
        content: {},
      }
      mockInvoke.mockResolvedValueOnce(newConfig) // Create

      const wrapper = await mountApp()

      // Simulate create event from ConfigList
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('create', 'new')
      await flushPromises()

      expect(mockInvoke).toHaveBeenCalledWith('create_config', {
        name: 'new',
        content: {},
      })
    })

    it('save updates content', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      mockInvoke.mockResolvedValueOnce(undefined) // Save

      const wrapper = await mountApp()

      // Select a config first via ConfigList
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('select', mockConfigs[0])
      await flushPromises()

      // Now ConfigEditor should be visible
      const configEditor = wrapper.findComponent(ConfigEditor)
      const newContent = { updated: true }
      await configEditor.vm.$emit('save', mockConfigs[0], newContent)
      await flushPromises()

      expect(mockInvoke).toHaveBeenCalledWith('save_config', {
        path: mockConfigs[0].path,
        content: newContent,
      })
    })

    it('delete removes from list', async () => {
      mockConfirm.mockReturnValue(true)
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      mockInvoke.mockResolvedValueOnce(undefined) // Delete

      const wrapper = await mountApp()

      const configToDelete = mockConfigs[0]
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('delete', configToDelete)
      await flushPromises()

      expect(mockInvoke).toHaveBeenCalledWith('delete_config', {
        path: configToDelete.path,
      })
    })
  })

  describe('Reference panel', () => {
    it('opens when set', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      // Set reference via ConfigList
      const refConfig = mockConfigs[0]
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('setReference', refConfig)
      await flushPromises()

      expect(wrapper.vm.referenceConfig).toEqual(refConfig)
      // ReferencePanel should be visible
      expect(wrapper.findComponent(ReferencePanel).exists()).toBe(true)
    })

    it('closes on close event', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      // Set reference via ConfigList
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('setReference', mockConfigs[0])
      await flushPromises()

      // Now close it via ReferencePanel
      const refPanel = wrapper.findComponent(ReferencePanel)
      await refPanel.vm.$emit('close')
      await flushPromises()

      expect(wrapper.vm.referenceConfig).toBeNull()
    })

    it('copy updates editor', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      // Select current config
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('select', mockConfigs[0])
      await flushPromises()

      // Set reference
      await configList.vm.$emit('setReference', mockConfigs[1])
      await flushPromises()

      // Simulate copy from reference via ConfigEditor
      const configEditor = wrapper.findComponent(ConfigEditor)
      await configEditor.vm.$emit('copyFromReference')
      await flushPromises()

      expect(wrapper.vm.currentConfig.content).toEqual(mockConfigs[1].content)
    })
  })

  describe('Error handling', () => {
    it('shows error message on create failure', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      mockInvoke.mockRejectedValueOnce(new Error('Create failed'))

      const wrapper = await mountApp()

      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('create', 'test')
      await flushPromises()

      expect(wrapper.find('.error').exists()).toBe(true)
      expect(wrapper.text()).toContain('创建失败')
    })

    it('shows error message on save failure', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      mockInvoke.mockRejectedValueOnce(new Error('Save failed'))

      const wrapper = await mountApp()

      // Select a config first
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('select', mockConfigs[0])
      await flushPromises()

      // Try to save
      const configEditor = wrapper.findComponent(ConfigEditor)
      await configEditor.vm.$emit('save', mockConfigs[0], {})
      await flushPromises()

      expect(wrapper.find('.error').exists()).toBe(true)
      expect(wrapper.text()).toContain('保存失败')
    })

    it('shows error message on delete failure', async () => {
      mockConfirm.mockReturnValue(true)
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      mockInvoke.mockRejectedValueOnce(new Error('Delete failed'))

      const wrapper = await mountApp()

      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('delete', mockConfigs[0])
      await flushPromises()

      expect(wrapper.find('.error').exists()).toBe(true)
      expect(wrapper.text()).toContain('删除失败')
    })

    it('clears error after successful operation', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      mockInvoke.mockRejectedValueOnce(new Error('Failed'))
      mockInvoke.mockResolvedValueOnce({ name: 'new', path: '/new', content: {} })

      const wrapper = await mountApp()

      // Cause an error
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('create', 'test')
      await flushPromises()
      expect(wrapper.find('.error').exists()).toBe(true)

      // Successful operation
      await configList.vm.$emit('create', 'test2')
      await flushPromises()

      expect(wrapper.find('.error').exists()).toBe(false)
    })
  })

  describe('UI State', () => {
    it('shows placeholder when no config selected', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      expect(wrapper.vm.currentConfig).toBeNull()
      expect(wrapper.find('.placeholder').exists()).toBe(true)
    })

    it('shows editor when config is selected', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      // Select a config
      const configList = wrapper.findComponent(ConfigList)
      await configList.vm.$emit('select', mockConfigs[0])
      await flushPromises()

      expect(wrapper.vm.currentConfig).toEqual(mockConfigs[0])
      // ConfigEditor should be visible
      expect(wrapper.findComponent(ConfigEditor).exists()).toBe(true)
    })

    it('reference panel is hidden when no reference set', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      expect(wrapper.vm.referenceConfig).toBeNull()
      // ReferencePanel should not exist in the DOM
      expect(wrapper.findComponent(ReferencePanel).exists()).toBe(false)
    })

    it('loading state is managed correctly', async () => {
      mockInvoke.mockResolvedValueOnce(mockConfigs)
      const wrapper = await mountApp()

      // After mount, loading should be false
      expect(wrapper.vm.isLoading).toBe(false)
    })
  })
})