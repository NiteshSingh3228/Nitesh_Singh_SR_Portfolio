import { expect, test } from '@playwright/test'

test('slow frame delivery preserves the entire hero point buffer', async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.WebGL2RenderingContext) return
    const proto = WebGL2RenderingContext.prototype
    const draw = proto.drawArrays
    const raf = window.requestAnimationFrame
    window.requestAnimationFrame = (callback) => raf(() => raf(callback))
    proto.drawArrays = function (mode, start, count) {
      if (mode === this.POINTS && count > 65000) {
        const stats = document.documentElement.dataset
        stats.least = String(Math.min(count, Number(stats.least || Infinity)))
        stats.most = String(Math.max(count, Number(stats.most || 0)))
      }
      draw.call(this, mode, start, count)
    }
  })
  await page.goto('/')
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) {
    await expect(page.locator('#hero .terrain')).toHaveAttribute('data-renderer', 'canvas')
    return
  }
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-most', /\d+/)
  // Span multiple former density-adjustment windows.
  await page.waitForTimeout(4800)
  expect(Number(await html.getAttribute('data-most'))).toBeGreaterThan(100000)
  expect(await html.getAttribute('data-least')).toEqual(await html.getAttribute('data-most'))
})

test('pointer tracks, settles, expands and yields to text fields and reduced motion', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.mouse.move(25, 100)
  const cursor = page.locator('.snow-cursor')
  if (!(await page.evaluate(() => matchMedia('(any-pointer: fine) and (any-hover: hover)').matches))) {
    await expect(cursor).toHaveCount(0)
    return
  }
  await expect(cursor).toBeAttached()
  await page.mouse.move(220, 110)
  const centers = () => cursor.locator('span').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2]
  }))
  expect((await centers())[0]).toEqual([220, 110])
  await expect.poll(centers).toEqual([[220, 110], [220, 110]])
  await page.mouse.down()
  expect(await cursor.locator('span').last().evaluate(el => el.getAnimations().length)).toBeGreaterThan(0)
  await page.mouse.up()
  await page.locator('html').dispatchEvent('pointerleave')
  await expect(cursor).toHaveCount(0)
  await page.getByRole('switch').hover()
  await expect(cursor).toHaveClass(/over/)
  await expect.poll(() => cursor.locator('span').last().evaluate(
    el => getComputedStyle(el, '::before').width,
  )).toMatch(/^(42|44)px$/)
  const input = page.getByLabel('Name', { exact: true })
  await input.hover()
  await expect(cursor).toHaveCount(0)
  await input.fill('Example')
  await expect(input).toHaveValue('Example')
  await page.mouse.move(120, 105)
  await expect(cursor).toBeAttached()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(cursor).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/custom-pointer/)
})

test('ambient sound is opt-in, survives navigation and reuses one audio graph', async ({ page }) => {
  await page.addInitScript(() => {
    const proto = AudioContext.prototype
    const create = proto.createBufferSource
    proto.createBufferSource = function () {
      const source = create.call(this)
      const start = source.start.bind(source)
      source.start = (...args) => {
        const state = document.documentElement.dataset
        if (source.loop) {
          state.loops = String(Number(state.loops || 0) + 1)
          const sync = () => { state.audio = this.state }
          this.addEventListener('statechange', sync)
          sync()
        } else state.gust = 'yes'
        start(...args)
      }
      return source
    }
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  const html = page.locator('html')
  const sound = page.getByRole('button', { name: /Wind sound/ })
  await expect(html).not.toHaveAttribute('data-loops')
  await sound.press('Enter')
  await expect(html).toHaveAttribute('data-audio', 'running')
  await expect(html).toHaveAttribute('data-loops', '1')
  await page.getByRole('button', { name: 'Ice crystal', exact: true }).click()
  await expect(html).toHaveAttribute('data-gust', 'yes')
  await page.locator('#contact').evaluate(el => el.scrollIntoView())
  await expect(html).toHaveAttribute('data-audio', 'running')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(html).toHaveAttribute('data-audio', 'suspended')
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(html).toHaveAttribute('data-audio', 'running')
  await sound.click()
  await expect(html).toHaveAttribute('data-audio', 'suspended')
  await sound.click()
  await expect(html).toHaveAttribute('data-audio', 'running')
  await expect(html).toHaveAttribute('data-loops', '1')
  await page.reload({ waitUntil: 'networkidle' })
  await expect(html).not.toHaveAttribute('data-loops')
  await page.keyboard.press('Tab')
  await expect(html).toHaveAttribute('data-audio', 'running')
  await sound.click()
  expect(await page.evaluate(() => localStorage.getItem('ns:sound'))).toBe('off')
})
