import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

import { chromium } from 'playwright'

test('plugin UI defaults to static presentation, locks controls, and exposes verified completion reports', async () => {
  const icon = await readFile(new URL('./assets/icon.png', import.meta.url)),
    html = (await readFile(new URL('./ui.html', import.meta.url), 'utf8')).replace(
      '%IXIA_ICON%',
      `data:image/png;base64,${icon.toString('base64')}`,
    ),
    browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage(),
      errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setContent('<iframe title="Plugin UI" style="width:420px;height:720px"></iframe>')
    await page.evaluate(() => {
      window.addEventListener('message', (event) => {
        window.lastPluginMessage = event.data.pluginMessage
      })
    })
    const frame = page.frames().find((frame) => frame !== page.mainFrame())
    assert.ok(frame)
    await frame.setContent(html)
    const send = (message) =>
        frame.evaluate((pluginMessage) => {
          window.dispatchEvent(new MessageEvent('message', { data: { pluginMessage } }))
        }, message),
      build = '2026-01-01T00:00:00.000Z'
    await send({
      type: 'ready',
      build,
      version: '1.0.0',
      components: ['Button', 'Map'],
      samples: 8,
      generatedAt: build,
      source: 'bundled',
      warnings: [],
      failures: [],
    })
    assert.equal(await frame.locator('#mode').inputValue(), 'presentation')
    assert.equal(await frame.locator('#icon-mode').isDisabled(), true)
    assert.match(await frame.locator('body').innerText(), /deletes all existing pages/)
    await frame.getByRole('button', { name: 'Generate', exact: true }).click()
    await page.waitForFunction(() => window.lastPluginMessage?.type === 'import')
    assert.deepEqual(await page.evaluate(() => window.lastPluginMessage), {
      type: 'import',
      mode: 'presentation',
      iconMode: 'swap',
    })
    assert.equal(await frame.evaluate(() => document.activeElement.id), 'status')
    for (const selector of ['#import', '#mode', '#icon-mode', '#load', '#file']) {
      assert.equal(await frame.locator(selector).isDisabled(), true, selector)
    }
    await send({ type: 'progress', message: 'Verifying generated pages', value: 1 })
    assert.equal(await frame.locator('#status').innerText(), 'Verifying generated pages')
    await send({
      type: 'done',
      build,
      mode: 'presentation',
      message: 'Verified 8/8 pages.',
      previews: 6,
      pages: [{ page: 'Map', complete: true }],
      warnings: [],
      failures: [],
    })
    const report = JSON.parse(await frame.locator('#report').inputValue())
    assert.equal(report.mode, 'presentation')
    assert.equal(report.build, build)
    assert.equal(report.previews, 6)
    assert.deepEqual(report.pages, [{ page: 'Map', complete: true }])
    assert.equal(await frame.locator('#status').getAttribute('data-tone'), 'done')
    await frame.locator('#mode').selectOption('library')
    assert.match(await frame.locator('#mode-hint').innerText(), /All component variants/)
    const iconMode = frame.getByLabel('Icon editing')
    assert.equal(await iconMode.isDisabled(), false)
    await frame.locator('#mode').focus()
    await page.keyboard.press('Tab')
    assert.equal(await frame.evaluate(() => document.activeElement.id), 'icon-mode')
    await page.keyboard.press('ArrowDown')
    assert.equal(await iconMode.inputValue(), 'slot')
    await frame.getByRole('button', { name: 'Generate', exact: true }).click()
    await page.waitForFunction(() => window.lastPluginMessage?.mode === 'library')
    assert.equal(await page.evaluate(() => window.lastPluginMessage.iconMode), 'slot')
    assert.equal(await iconMode.isDisabled(), true)
    assert.equal(await frame.locator('#report').inputValue(), '')
    await send({
      type: 'error',
      build,
      mode: 'library',
      message: 'Import finished with 1 problem; verified 7/8 pages.',
      problems: ['Map failed final verification'],
      pages: [{ page: 'Map', complete: false }],
      warnings: [],
      failures: [],
    })
    assert.equal(await frame.locator('#status').getAttribute('data-tone'), 'error')
    assert.equal(await frame.locator('#details').getAttribute('open'), '')
    assert.equal(await frame.locator('#mode').isDisabled(), false)
    assert.equal(await iconMode.isDisabled(), false)
    await frame.locator('#mode').selectOption('presentation')
    assert.equal(await iconMode.isDisabled(), true)
    assert.deepEqual(JSON.parse(await frame.locator('#report').inputValue()).problems, [
      'Map failed final verification',
    ])
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})
