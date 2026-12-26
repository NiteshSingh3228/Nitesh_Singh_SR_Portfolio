import { expect, test } from '@playwright/test'
import { cameraAt, createCloud } from '../components/renderFlight'

const chapters = ['seismic', 'calroad', 'traffic']

for (const [index, id] of chapters.entries()) {
  test(`${id} keeps its animated geometry, responds to speed and settles independently of refresh rate`, () => {
    const view = cameraAt(index + 1)
    const sweep = (speed: number, fps: number) => {
      const cloud = createCloud(false)
      const { motion } = cloud
      const { drift } = motion
      const start = 2.2
      cloud.update(view, start)
      const original = cloud.position.slice()
      motion.step(view, start, 790, 696)
      motion.move(360, 348, start * 1000 - 70 / speed)
      motion.move(430, 348, start * 1000)
      for (let frame = 1; frame <= fps / 10; frame++) {
        motion.step(view, start + frame / fps, 790, 696)
      }
      expect(cloud.position.every((v, i) => v === original[i])).toBe(true)
      let peak = 0,
        touched = 0,
        depth = 0
      for (let k = 0; k < drift.length; k += 4) {
        if (drift[k + 3] === 0) continue
        touched++
        peak = Math.max(peak, Math.hypot(drift[k], drift[k + 1]))
        depth = Math.max(depth, Math.abs(drift[k + 2]))
      }
      expect(touched).toBeGreaterThan(0)
      expect(touched).toBeLessThan(cloud.count * 0.12)
      expect(depth).toBeGreaterThan(0)
      // Even a fast sweep stays within ten CSS pixels at this scale.
      expect((peak * 696 * 1.19) / view.distance).toBeLessThan(10)
      if (id === 'traffic') {
        // Four signal lamps followed by the samples forming the cars.
        expect(drift.subarray(4, 4 * (5 + 20 * 32)).every((v) => v === 0)).toBe(true)
      }
      motion.leave()
      motion.step(view, start + 0.17, 790, 696)
      expect(drift.some((v) => v !== 0)).toBe(true)
      motion.step(view, start + 10, 790, 696)
      expect(drift.every((v) => v === 0)).toBe(true)
      return peak
    }
    const slow = sweep(0.44, 60)
    const fast = sweep(2, 60)
    expect(fast).toBeGreaterThan(slow)
    expect(sweep(2, 30)).toBeCloseTo(fast, 5)
    expect(sweep(2, 120)).toBeCloseTo(fast, 5)
  })
}

test('project controls stay with the copy and both the label and the model open the correct case', async ({
  page,
}) => {
  await page.goto('/#projects')
  await page.waitForLoadState('networkidle')
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 800],
    [320, 771],
  ]) {
    await page.setViewportSize({ width, height })
    for (const id of chapters) {
      const chapter = page.locator(`[data-chapter="${id}"]`)
      await chapter.evaluate((el) => el.scrollIntoView())
      const art = page.locator('.flight-art')
      await expect(art.locator('canvas')).toBeVisible()
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      )
      const details = (await chapter.locator('.text-link').boundingBox())!
      const button = chapter.locator('.inspect')
      const label = (await button.locator('span').boundingBox())!
      const box = (await art.boundingBox())!
      expect(label.x).toBeGreaterThan(details.x + details.width)
      expect(label.x + label.width).toBeLessThan(width)
      expect(
        label.y + label.height < box.y + 0.18 * box.height || label.x + label.width < box.x,
        JSON.stringify({ width, id, label, box }),
      ).toBe(true)
      const title = await chapter.locator('h3').innerText()
      for (const target of ['label', 'art']) {
        if (target === 'art') await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5)
        else await button.click()
        const dialog = page.getByRole('dialog')
        await expect(dialog).toHaveAccessibleName(title)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
    }
  }
})
