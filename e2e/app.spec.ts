import { test, expect, Page } from '@playwright/test'

/**
 * Helper to wait for the app to be ready
 */
async function waitForApp(page: Page) {
  // Wait for the main container to be visible
  await page.waitForSelector('.app-container', { timeout: 30000 })
  // Wait for loading to complete
  await page.waitForSelector('.loading', { state: 'hidden', timeout: 10000 })
}

/**
 * Helper to create a test config via the UI
 */
async function createConfig(page: Page, name: string) {
  await page.click('.btn-create')
  await page.fill('input[placeholder*="配置名称"]', name)
  await page.click('.btn-confirm')
  // Wait for the config to appear in the list
  await page.waitForSelector(`text=${name}.json`, { timeout: 5000 })
}

/**
 * Helper to select a config by name
 */
async function selectConfig(page: Page, name: string) {
  await page.click(`.file-item:has-text("${name}")`)
  // Wait for editor to show
  await page.waitForSelector('.config-editor', { timeout: 5000 })
}

test.describe('Claude Config Manager', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await waitForApp(page)
  })

  test('app launches successfully', async ({ page }) => {
    // Check title
    await expect(page.locator('h1')).toContainText('Claude Config Manager')

    // Check main sections exist
    await expect(page.locator('.sidebar')).toBeVisible()
    await expect(page.locator('.editor-section')).toBeVisible()
  })

  test('config list shows on load', async ({ page }) => {
    // The config list should be visible
    await expect(page.locator('.config-list')).toBeVisible()

    // Either configs are shown or empty state
    const hasConfigs = await page.locator('.file-item').count() > 0
    const hasEmptyState = await page.locator('.empty').isVisible()

    expect(hasConfigs || hasEmptyState).toBeTruthy()
  })

  test('create new config', async ({ page }) => {
    const configName = `test-${Date.now()}`

    // Click create button
    await page.click('.btn-create')

    // Fill in the form
    await page.fill('input[placeholder*="配置名称"]', configName)
    await page.click('.btn-confirm')

    // Wait for the new config to appear
    await expect(page.locator(`.file-item:has-text("${configName}.json")`)).toBeVisible({ timeout: 5000 })
  })

  test('edit and save config', async ({ page }) => {
    // First, create a config to edit
    const configName = `edit-test-${Date.now()}`
    await createConfig(page, configName)

    // Select the config
    await selectConfig(page, `${configName}.json`)

    // Edit the content
    const textarea = page.locator('.json-textarea')
    await textarea.fill('{"edited": true, "timestamp": 12345}')

    // Save
    await page.click('.btn-save')

    // Check that the save succeeded (no error shown)
    await expect(page.locator('.error')).not.toBeVisible({ timeout: 5000 })
  })

  test('invalid JSON shows error', async ({ page }) => {
    // Create and select a config
    const configName = `invalid-test-${Date.now()}`
    await createConfig(page, configName)
    await selectConfig(page, `${configName}.json`)

    // Enter invalid JSON
    const textarea = page.locator('.json-textarea')
    await textarea.fill('not valid json')

    // Check error message is shown
    await expect(page.locator('.parse-error')).toBeVisible()

    // Save button should be disabled
    await expect(page.locator('.btn-save')).toBeDisabled()
  })

  test('reference panel opens and closes', async ({ page }) => {
    // Create a config
    const configName = `ref-test-${Date.now()}`
    await createConfig(page, configName)

    // Hover over the config item to reveal actions
    await page.hover(`.file-item:has-text("${configName}.json")`)

    // Click the reference button (📋)
    await page.click(`.file-item:has-text("${configName}.json") .btn-icon:first-of-type`)

    // Reference panel should be visible (use aside selector to be specific)
    await expect(page.locator('aside.reference-panel')).toBeVisible()

    // Close it
    await page.click('.btn-close')

    // Reference panel should be hidden
    await expect(page.locator('aside.reference-panel')).not.toBeVisible()
  })

  test('delete config with confirmation', async ({ page }) => {
    // Create a config to delete
    const configName = `delete-test-${Date.now()}`
    await createConfig(page, configName)

    // Set up dialog handler
    page.on('dialog', dialog => {
      expect(dialog.message()).toContain(configName)
      dialog.accept()
    })

    // Hover and click delete
    await page.hover(`.file-item:has-text("${configName}.json")`)
    await page.click(`.file-item:has-text("${configName}.json") .btn-icon.delete`)

    // Wait for the config to be removed
    await expect(page.locator(`.file-item:has-text("${configName}.json")`)).not.toBeVisible({ timeout: 5000 })
  })

  test('delete config cancelled', async ({ page }) => {
    // Create a config
    const configName = `cancel-delete-${Date.now()}`
    await createConfig(page, configName)

    // Set up dialog handler to cancel
    page.on('dialog', dialog => {
      dialog.dismiss()
    })

    // Try to delete
    await page.hover(`.file-item:has-text("${configName}.json")`)
    await page.click(`.file-item:has-text("${configName}.json") .btn-icon.delete`)

    // Config should still be there
    await expect(page.locator(`.file-item:has-text("${configName}.json")`)).toBeVisible()
  })

  test('placeholder shown when no config selected', async ({ page }) => {
    // When no config is selected, placeholder should show
    await expect(page.locator('.placeholder')).toBeVisible()
    await expect(page.locator('.placeholder')).toContainText('请从左侧选择一个配置文件')
  })

  test('editor shown when config selected', async ({ page }) => {
    // Create and select a config
    const configName = `select-test-${Date.now()}`
    await createConfig(page, configName)
    await selectConfig(page, `${configName}.json`)

    // Editor should be visible
    await expect(page.locator('.config-editor')).toBeVisible()

    // Editor header should show config name
    await expect(page.locator('.editor-header h2')).toContainText(`${configName}.json`)
  })
})