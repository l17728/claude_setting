import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ReferencePanel from '../ReferencePanel.vue'
import type { ConfigFile } from '../../composables/useConfig'

describe('ReferencePanel.vue', () => {
  const mockConfig: ConfigFile = {
    name: 'reference.json',
    path: '/path/to/reference.json',
    content: {
      theme: 'light',
      fontSize: 16,
      nested: {
        key: 'value',
      },
    },
  }

  const mountComponent = (props = {}) => {
    return mount(ReferencePanel, {
      props: {
        config: mockConfig,
        ...props,
      },
    })
  }

  beforeEach(() => {
    // Clear any state
  })

  describe('Rendering', () => {
    it('shows config name', () => {
      const wrapper = mountComponent()

      expect(wrapper.text()).toContain('reference.json')
    })

    it('shows formatted JSON', () => {
      const wrapper = mountComponent()

      const pre = wrapper.find('pre')
      expect(pre.text()).toContain('"theme": "light"')
      expect(pre.text()).toContain('"fontSize": 16')
    })

    it('formats JSON with proper indentation', () => {
      const wrapper = mountComponent()

      const pre = wrapper.find('pre')
      const content = pre.text()

      // Should have proper indentation (2 spaces)
      expect(content).toContain('  "theme"')
      expect(content).toContain('  "nested"')
      expect(content).toContain('    "key"')
    })

    it('shows panel title', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('h3').text()).toContain('参考配置')
    })
  })

  describe('Actions', () => {
    it('close button emits close event', async () => {
      const wrapper = mountComponent()

      await wrapper.find('.btn-close').trigger('click')

      expect(wrapper.emitted('close')).toBeTruthy()
      expect(wrapper.emitted('close')).toHaveLength(1)
    })
  })

  describe('Computed properties', () => {
    it('updates formatted content when config changes', async () => {
      const wrapper = mountComponent()

      const newConfig: ConfigFile = {
        name: 'new-ref.json',
        path: '/path/new-ref.json',
        content: { updated: true },
      }

      await wrapper.setProps({ config: newConfig })

      expect(wrapper.find('pre').text()).toContain('"updated": true')
    })

    it('handles empty content', () => {
      const wrapper = mountComponent({
        config: {
          name: 'empty.json',
          path: '/path/empty.json',
          content: {},
        },
      })

      expect(wrapper.find('pre').text()).toBe('{}')
    })

    it('handles complex nested content', () => {
      const complexConfig: ConfigFile = {
        name: 'complex.json',
        path: '/path/complex.json',
        content: {
          level1: {
            level2: {
              level3: 'deep',
            },
            array: [1, 2, 3],
          },
        },
      }

      const wrapper = mountComponent({ config: complexConfig })

      const pre = wrapper.find('pre')
      expect(pre.text()).toContain('"level1"')
      expect(pre.text()).toContain('"level2"')
      expect(pre.text()).toContain('"level3"')
      expect(pre.text()).toContain('"array"')
    })
  })

  describe('Styling', () => {
    it('has correct structure', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('.reference-panel').exists()).toBe(true)
      expect(wrapper.find('.panel-header').exists()).toBe(true)
      expect(wrapper.find('.panel-info').exists()).toBe(true)
      expect(wrapper.find('.panel-content').exists()).toBe(true)
    })

    it('file name has accent color class', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('.file-name').exists()).toBe(true)
    })
  })
})