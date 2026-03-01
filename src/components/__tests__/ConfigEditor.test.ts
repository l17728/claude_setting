import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ConfigEditor from '../ConfigEditor.vue'
import type { ConfigFile } from '../../composables/useConfig'

describe('ConfigEditor.vue', () => {
  const mockConfig: ConfigFile = {
    name: 'settings.json',
    path: '/path/to/settings.json',
    content: { theme: 'dark', fontSize: 14 },
  }

  const mockReference: ConfigFile = {
    name: 'reference.json',
    path: '/path/to/reference.json',
    content: { theme: 'light', fontSize: 16 },
  }

  const mountComponent = (props = {}) => {
    return mount(ConfigEditor, {
      props: {
        config: mockConfig,
        reference: null,
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Rendering', () => {
    it('shows config name and path', () => {
      const wrapper = mountComponent()

      expect(wrapper.text()).toContain('settings.json')
      expect(wrapper.text()).toContain('/path/to/settings.json')
    })

    it('shows formatted JSON', () => {
      const wrapper = mountComponent()

      const textarea = wrapper.find('.json-textarea')
      expect(textarea.element.value).toContain('"theme": "dark"')
      expect(textarea.element.value).toContain('"fontSize": 14')
    })

    it('shows reference copy button when reference is provided', () => {
      const wrapper = mountComponent({ reference: mockReference })

      expect(wrapper.find('.btn-copy-ref').exists()).toBe(true)
    })

    it('hides reference copy button when no reference', () => {
      const wrapper = mountComponent({ reference: null })

      expect(wrapper.find('.btn-copy-ref').exists()).toBe(false)
    })
  })

  describe('Validation', () => {
    it('detects invalid JSON', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('not valid json')

      expect(wrapper.find('.parse-error').exists()).toBe(true)
      expect(wrapper.text()).toContain('JSON 格式错误')
    })

    it('shows error message', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('{ broken }')

      expect(wrapper.find('.parse-error').exists()).toBe(true)
    })

    it('disables save on error', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('invalid')

      const saveBtn = wrapper.find('.btn-save')
      expect(saveBtn.element.hasAttribute('disabled')).toBe(true)
    })

    it('enables save when valid', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('{"valid": true}')

      const saveBtn = wrapper.find('.btn-save')
      expect(saveBtn.element.hasAttribute('disabled')).toBe(false)
    })

    it('clears error when JSON becomes valid', async () => {
      const wrapper = mountComponent()

      // First make it invalid
      await wrapper.find('.json-textarea').setValue('invalid')
      expect(wrapper.find('.parse-error').exists()).toBe(true)

      // Then fix it
      await wrapper.find('.json-textarea').setValue('{"valid": true}')
      expect(wrapper.find('.parse-error').exists()).toBe(false)
    })
  })

  describe('Actions', () => {
    it('save emits valid content', async () => {
      const wrapper = mountComponent()
      const newContent = '{"updated": true}'

      await wrapper.find('.json-textarea').setValue(newContent)
      await wrapper.find('.btn-save').trigger('click')

      expect(wrapper.emitted('save')).toBeTruthy()
      const [config, content] = wrapper.emitted('save')![0]
      expect(config).toEqual(mockConfig)
      expect(content).toEqual({ updated: true })
    })

    it('save does not emit on error', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('invalid')
      await wrapper.find('.btn-save').trigger('click')

      expect(wrapper.emitted('save')).toBeFalsy()
    })

    it('cancel resets content', async () => {
      const wrapper = mountComponent()

      // Edit content
      await wrapper.find('.json-textarea').setValue('{"changed": true}')

      // Click cancel
      await wrapper.find('.btn-cancel').trigger('click')

      // Content should be reset
      expect(wrapper.find('.json-textarea').element.value).toContain('"theme": "dark"')
    })

    it('cancel clears error', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('invalid')
      expect(wrapper.find('.parse-error').exists()).toBe(true)

      await wrapper.find('.btn-cancel').trigger('click')
      expect(wrapper.find('.parse-error').exists()).toBe(false)
    })

    it('copy from reference works', async () => {
      const wrapper = mountComponent({ reference: mockReference })

      await wrapper.find('.btn-copy-ref').trigger('click')

      expect(wrapper.emitted('copyFromReference')).toBeTruthy()
    })

    it('shows editing badge when editing', async () => {
      const wrapper = mountComponent()

      // Initially not editing
      expect(wrapper.find('.editing-badge').exists()).toBe(false)

      // Start editing
      await wrapper.find('.json-textarea').trigger('input')

      expect(wrapper.find('.editing-badge').exists()).toBe(true)
    })

    it('hides editing badge after save', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('{"test": true}')
      await wrapper.find('.btn-save').trigger('click')

      expect(wrapper.find('.editing-badge').exists()).toBe(false)
    })
  })

  describe('Watch for config changes', () => {
    it('resets content when config prop changes', async () => {
      const wrapper = mountComponent()

      // Edit content
      await wrapper.find('.json-textarea').setValue('{"changed": true}')

      // Change config prop
      const newConfig: ConfigFile = {
        name: 'new.json',
        path: '/path/new.json',
        content: { newKey: 'newValue' },
      }
      await wrapper.setProps({ config: newConfig })

      // Content should be updated
      expect(wrapper.find('.json-textarea').element.value).toContain('"newKey": "newValue"')
    })

    it('clears error when config changes', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.json-textarea').setValue('invalid')
      expect(wrapper.find('.parse-error').exists()).toBe(true)

      const newConfig: ConfigFile = {
        name: 'new.json',
        path: '/path/new.json',
        content: {},
      }
      await wrapper.setProps({ config: newConfig })

      expect(wrapper.find('.parse-error').exists()).toBe(false)
    })
  })
})