import { Page, Locator } from '@playwright/test'

/**
 * Page Object Model for the Config Manager app
 */
export class ConfigManagerPage {
  readonly page: Page
  readonly sidebar: Locator
  readonly editorSection: Locator
  readonly referencePanel: Locator
  readonly createButton: Locator
  readonly configList: Locator

  constructor(page: Page) {
    this.page = page
    this.sidebar = page.locator('.sidebar')
    this.editorSection = page.locator('.editor-section')
    this.referencePanel = page.locator('.reference-panel')
    this.createButton = page.locator('.btn-create')
    this.configList = page.locator('.config-list')
  }

  async goto() {
    await this.page.goto('/')
    await this.waitForApp()
  }

  async waitForApp() {
    await this.page.waitForSelector('.app-container', { timeout: 30000 })
    await this.page.waitForSelector('.loading', { state: 'hidden', timeout: 10000 })
  }

  async createConfig(name: string) {
    await this.createButton.click()
    await this.page.fill('input[placeholder*="配置名称"]', name)
    await this.page.click('.btn-confirm')
    await this.page.waitForSelector(`text=${name}.json`, { timeout: 5000 })
  }

  async selectConfig(name: string) {
    await this.page.click(`.file-item:has-text("${name}")`)
    await this.page.waitForSelector('.config-editor', { timeout: 5000 })
  }

  async deleteConfig(name: string, confirm = true) {
    await this.page.hover(`.file-item:has-text("${name}")`)

    this.page.on('dialog', dialog => {
      if (confirm) {
        dialog.accept()
      } else {
        dialog.dismiss()
      }
    })

    await this.page.click(`.file-item:has-text("${name}") .btn-icon.delete`)
  }

  async setReference(name: string) {
    await this.page.hover(`.file-item:has-text("${name}")`)
    await this.page.click(`.file-item:has-text("${name}") .btn-icon:first-of-type`)
  }

  async closeReference() {
    await this.page.click('.btn-close')
  }

  async editConfig(content: string) {
    const textarea = this.page.locator('.json-textarea')
    await textarea.fill(content)
  }

  async saveConfig() {
    await this.page.click('.btn-save')
  }

  async cancelEdit() {
    await this.page.click('.btn-cancel')
  }

  async getConfigNames(): Promise<string[]> {
    const items = await this.page.locator('.file-item .file-name').allTextContents()
    return items
  }

  async hasError(): Promise<boolean> {
    return await this.page.locator('.error').isVisible()
  }

  async getErrorMessage(): Promise<string | null> {
    const errorEl = this.page.locator('.error')
    if (await errorEl.isVisible()) {
      return await errorEl.textContent()
    }
    return null
  }
}