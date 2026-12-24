import { expect, test } from '@playwright/test'

test('Review GLB phân biệt file IoTLab và danh mục nguồn', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/review.html')
  await page.locator('#query').fill('ESP32')
  await expect(page.locator('#info')).toContainText('GLB 2.0')
  await expect(page.locator('#save')).toBeVisible()
  const canvas = page.locator('canvas')
  const before = await canvas.screenshot()
  await page.getByRole('button', {name:'Mặt dưới'}).click()
  expect((await canvas.screenshot()).equals(before)).toBe(false)
  await page.selectOption('#library','external')
  await expect(page.locator('#source')).toHaveAttribute('href', /^https:\/\/www\.innerscene\.com\/tools\/library\/3d-parts\//)
  if (await page.locator('#missing').isVisible()) {
    await expect(page.locator('#save')).toBeHidden()
    await page.locator('#file').setInputFiles({
      name:'invalid.glb', mimeType:'model/gltf-binary', buffer:Buffer.from('glTF')
    })
    await expect(page.locator('#info')).toContainText('không khớp')
  }
  await page.locator('#query').fill('no matching part')
  await expect(page.locator('#source')).toBeHidden()
  expect(errors).toEqual([])
})
