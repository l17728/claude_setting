import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import ConfigList from '../ConfigList.vue'
import type { ConfigFile } from '../../composables/useConfig'

// Mock window.confirm
const mockConfirm = vi.fn()
window.confirm = mockConfirm

describe('ConfigList.vue', () => {
  const mockConfigs: ConfigFile[] = [
    { name: 'settings.json', path: '/path/settings.json', content: { key: 'value' } },
    { name: 'settings.dev.json', path: '/path/settings.dev.json', content: { dev: true } },
  ]

  const mountComponent = (props = {}) => {
    return mount(ConfigList, {
      props: {
        configs: [],
        current: null,
        isLoading: false,
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Rendering', () => {
    it('shows loading state', () => {
      const wrapper = mountComponent({ isLoading: true })

      expect(wrapper.find('.loading').exists()).toBe(true)
      expect(wrapper.text()).toContain('加载中')
    })

    it('shows empty state', () => {
      const wrapper = mountComponent({ configs: [], isLoading: false })

      expect(wrapper.find('.empty').exists()).toBe(true)
      expect(wrapper.text()).toContain('未找到配置文件')
    })

    it('renders list of configs', () => {
      const wrapper = mountComponent({ configs: mockConfigs })

      const items = wrapper.findAll('.file-item')
      expect(items).toHaveLength(2)
      expect(items[0].text()).toContain('settings.json')
      expect(items[1].text()).toContain('settings.dev.json')
    })

    it('highlights current config', () => {
      const wrapper = mountComponent({
        configs: mockConfigs,
        current: mockConfigs[0],
      })

      const items = wrapper.findAll('.file-item')
      expect(items[0].classes()).toContain('active')
      expect(items[1].classes()).not.toContain('active')
    })
  })

  describe('Interactions', () => {
    it('select emits correct event', async () => {
      const wrapper = mountComponent({ configs: mockConfigs })

      await wrapper.findAll('.file-item')[0].trigger('click')

      expect(wrapper.emitted('select')).toBeTruthy()
      expect(wrapper.emitted('select')![0]).toEqual([mockConfigs[0]])
    })

    it('create form toggles', async () => {
      const wrapper = mountComponent()

      expect(wrapper.find('.create-form').exists()).toBe(false)

      await wrapper.find('.btn-create').trigger('click')

      expect(wrapper.find('.create-form').exists()).toBe(true)
    })

    it('create emits with name', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.btn-create').trigger('click')
      await wrapper.find('input').setValue('new-config')
      await wrapper.find('.btn-confirm').trigger('click')

      expect(wrapper.emitted('create')).toBeTruthy()
      expect(wrapper.emitted('create')![0]).toEqual(['new-config'])
    })

    it('empty name does not emit', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.btn-create').trigger('click')
      await wrapper.find('.btn-confirm').trigger('click')

      expect(wrapper.emitted('create')).toBeFalsy()
    })

    it('whitespace is trimmed', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.btn-create').trigger('click')
      await wrapper.find('input').setValue('  trimmed-name  ')
      await wrapper.find('.btn-confirm').trigger('click')

      expect(wrapper.emitted('create')![0]).toEqual(['trimmed-name'])
    })

    it('delete emits after confirm', async () => {
      mockConfirm.mockReturnValue(true)
      const wrapper = mountComponent({ configs: mockConfigs })

      // Find and click delete button (it's in the file-actions, shown on hover)
      const deleteBtn = wrapper.findAll('.btn-icon.delete')[0]
      await deleteBtn.trigger('click')

      expect(mockConfirm).toHaveBeenCalled()
      expect(wrapper.emitted('delete')).toBeTruthy()
      expect(wrapper.emitted('delete')![0]).toEqual([mockConfigs[0]])
    })

    it('delete does not emit when cancelled', async () => {
      mockConfirm.mockReturnValue(false)
      const wrapper = mountComponent({ configs: mockConfigs })

      const deleteBtn = wrapper.findAll('.btn-icon.delete')[0]
      await deleteBtn.trigger('click')

      expect(wrapper.emitted('delete')).toBeFalsy()
    })

    it('set reference emits correct event', async () => {
      const wrapper = mountComponent({ configs: mockConfigs })

      const refBtn = wrapper.findAll('.btn-icon')[0] // First is reference button
      await refBtn.trigger('click')

      expect(wrapper.emitted('setReference')).toBeTruthy()
      expect(wrapper.emitted('setReference')![0]).toEqual([mockConfigs[0]])
    })

    it('click event does not propagate for action buttons', async () => {
      const wrapper = mountComponent({ configs: mockConfigs })

      // Click delete button should NOT trigger select
      const deleteBtn = wrapper.findAll('.btn-icon.delete')[0]
      await deleteBtn.trigger('click')

      // Select should not be emitted (only delete)
      expect(wrapper.emitted('select')).toBeFalsy()
    })
  })

  describe('Edge Cases', () => {
    it('enter key creates config', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.btn-create').trigger('click')
      await wrapper.find('input').setValue('via-enter')
      await wrapper.find('input').trigger('keyup.enter')

      expect(wrapper.emitted('create')![0]).toEqual(['via-enter'])
    })

    it('cancel button hides form', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.btn-create').trigger('click')
      expect(wrapper.find('.create-form').exists()).toBe(true)

      await wrapper.find('.btn-cancel').trigger('click')
      expect(wrapper.find('.create-form').exists()).toBe(false)
    })
  })
})