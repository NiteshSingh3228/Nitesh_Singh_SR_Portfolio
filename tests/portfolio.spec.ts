import { test, expect, type Page } from '@playwright/test'

async function open(page: Page, hash = '') {
  await page.goto('/' + hash)
  await expect(page.getByRole('switch')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

test('type hierarchy and content edges stay consistent from phones to wide monitors', async ({ page }) => {
  await open(page)
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('h1')).toHaveCount(1)
  for (const width of [2560, 1920, 1728, 1536, 1440, 1366, 1280, 1024, 768, 430, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const result = await page.evaluate(() => {
      const style = (selector: string) => getComputedStyle(document.querySelector(selector)!)
      const headings = [...document.querySelectorAll('main h2')].map((heading) => {
        const css = getComputedStyle(heading)
        return [css.fontSize, css.fontWeight, css.lineHeight, css.letterSpacing].join('/')
      })
      const edge = document.querySelector('header .wrap')!.getBoundingClientRect().left
      return {
        headings: new Set(headings).size,
        sizes: ['h1', 'main h2', '#experience h3', '.lede', '.stats dd'].map((s) =>
          parseFloat(style(s).fontSize),
        ),
        aligned: [...document.querySelectorAll('.wrap')].every(
          (el) => Math.abs(el.getBoundingClientRect().left - edge) < 1,
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    })
    expect(result.headings).toBe(1)
    expect(result.aligned).toBe(true)
    expect(result.overflow).toBeLessThanOrEqual(1)
    if (width >= 1280) expect(result.sizes).toEqual([92, 44, 24, 17, 36])
    if (width === 1024) expect(result.sizes).toEqual([76, 41, 23, 16.5, 34])
    if (width === 768) expect(result.sizes).toEqual([60, 38, 22, 16, 32])
    if (width <= 430) expect(result.sizes).toEqual([48, 32, 20, 16, 28])
  }
})

test('widths, orientation, doubled layout scale, anchors and public files', async ({ page, request }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await open(page)
  await expect(page.locator('main')).not.toContainText(/\b\d{2}\s*\/\s*[a-z]/i)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [844, 390],
    [720, 450],
  ]) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBeLessThanOrEqual(1)
    expect(
      await page.evaluate(() => {
        const ids = Array.from(document.querySelectorAll('[id]')).map((e) => e.id)
        return ids.filter((id, i) => ids.indexOf(id) !== i)
      }),
    ).toEqual([])
  }
  expect(
    await page
      .locator('a[href^="#"]')
      .evaluateAll((links) =>
        links
          .filter((link) => !document.getElementById(link.getAttribute('href')!.slice(1)))
          .map((link) => link.outerHTML),
      ),
  ).toEqual([])
  for (const asset of [
    'Nitesh_Singh.pdf',
    'portrait.png',
    'psychology-of-learning.pdf',
    'resume-preview.png',
  ]) {
    expect((await request.get('/' + asset)).status()).toBe(200)
  }
  for (const file of [
    'offer-letter-prodigy.pdf',
    'offer-letter-3skill.pdf',
    'Certificate.pdf',
    'Nitesh%20Singh.pdf',
  ]) {
    expect((await request.get('/' + file)).status()).toBe(404)
  }
  expect(errors).toEqual([])
})
test('public headers, metadata and contact fallback work without hydration', async ({ browser, request }) => {
  const page = await browser.newPage({ javaScriptEnabled: false })
  try {
    const response = await page.goto('/')
    const headers = response!.headers()
    expect(headers['x-powered-by']).toBeUndefined()
    expect(headers['cross-origin-opener-policy']).toBe('same-origin')
    expect(headers['cross-origin-resource-policy']).toBe('same-origin')
    const csp = headers['content-security-policy']
    for (const rule of [
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'none'",
    ]) {
      expect(csp).toContain(rule)
    }
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
    expect(canonical).toMatch(/^https:\/\//)
    expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe(canonical)
    const origin = new URL(canonical!).origin
    expect(await (await request.get('/sitemap.xml')).text()).toContain(origin)
    expect(await (await request.get('/robots.txt')).text()).toContain(origin + '/sitemap.xml')
    await expect(page.locator('#contact form')).toHaveAttribute('method', 'post')
    await expect(page.locator('#contact form')).toHaveAttribute('action', '/api/contact')
    await expect(page.locator('#contact a[href^="mailto:"]')).toBeVisible()
    expect((await request.get('/api/contact')).status()).toBe(405)
    const invalid = await request.post('/api/contact', {
      data: {},
      headers: { origin: new URL(page.url()).origin },
    })
    expect(invalid.status()).toBe(400)
    expect(invalid.headers()['cache-control']).toContain('no-store')
  } finally {
    await page.close()
  }
})

test('About profile, section links and More menu', async ({ page }) => {
  await page.setViewportSize({ width: 1586, height: 992 })
  await open(page, '#about')
  const profile = page.locator('#about')
  const menu = page.getByRole('button', { name: /More/ })
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }),
  ).toHaveAttribute('aria-current', 'location')
  await expect(profile.getByRole('heading', { name: 'Beyond the Code', exact: true })).toBeInViewport()
  await expect(profile.getByRole('img', { name: 'Nitesh Singh' })).toBeVisible()
  await expect(profile.getByRole('listitem')).toHaveCount(4)
  await expect(profile.locator('.stats')).toBeInViewport({ ratio: 1 })
  await expect(profile.locator('.stats dd')).toHaveText(['5', '3', '8.09 out of 10', '2028'])
  await expect(profile.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', /github.com/)
  await expect(profile.getByRole('link', { name: 'Open to internships' })).toHaveAttribute('href', '#contact')
  await profile.getByRole('link', { name: /Education/ }).click()
  await expect(page.locator('#education h2')).toBeInViewport()
  await menu.click()
  await expect(page.locator('#index')).toBeVisible()
  await page.locator('#education h2').click({ position: { x: 20, y: 20 } })
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.locator('#index').getByRole('link', { name: 'Certificates' }).click()
  await expect(page).toHaveURL(/#certifications$/)
  await expect(page.locator('#index')).toBeHidden()
  await expect(page.locator('#certifications h2')).toBeInViewport()
})

test('Academic Journey preserves the original artwork, academic scores and mobile reading order', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1585, height: 992 })
  await open(page)
  await page.getByRole('button', { name: /More/ }).click()
  await page.locator('#index a[href="#education"]').click()
  const section = page.locator('#education')
  const campus = section.locator('img')
  await expect(page).toHaveURL(/#education$/)
  await expect(section.getByRole('heading', { name: 'Academic Journey' })).toBeInViewport()
  await expect(section.locator('article')).toHaveCount(3)
  await expect(campus).toHaveAttribute('src', '/images/education/ncu-architecture.png')
  await expect(campus).toHaveAttribute('alt', '')
  await expect.poll(() => campus.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain('campus-1774.webp')
  await campus.evaluate((img: HTMLImageElement) => img.decode())
  expect(await campus.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([
    1774, 887,
  ])
  const scores = section.locator('strong')
  await expect(scores.locator('span:first-child')).toHaveText(['8.09 / 10', '79.2%', '86.6%'])
  await expect(scores.locator('[aria-hidden=true]')).toHaveText(['', '', ''])
  await expect(section.locator('article').last()).toBeInViewport({ ratio: 1 })
  await expect(section).toContainText('Expected graduation · 2028')
  await expect(section).toContainText('CGPA through year two')
  expect(
    await section.evaluate((el) => {
      const title = el.querySelector('h3')!
      return Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight))
    }),
  ).toBe(2)
  for (const width of [1585, 1280, 1024, 768, 430, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 992 })
    await section.evaluate((el) => el.scrollIntoView())
    const layout = await section.evaluate((el) => {
      const [degree, senior, junior] = el.querySelectorAll('article')
      const campus = el.querySelector('img')!.getBoundingClientRect()
      const score = degree.querySelector('strong')!.nextElementSibling!.getBoundingClientRect()
      return {
        inset:
          el.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom,
        width: campus.width,
        height: campus.height,
        separated: campus.left >= score.right || campus.top >= score.bottom,
        below: campus.top >= score.bottom,
        stacked: junior.getBoundingClientRect().top >= senior.getBoundingClientRect().bottom,
        overflow: [...el.querySelectorAll('article, h2, h3, p, strong')].some(
          (e) => e.scrollWidth > e.clientWidth + 1,
        ),
      }
    })
    expect(Math.abs(layout.inset)).toBeLessThanOrEqual(1)
    expect(layout.width).toBeCloseTo(layout.height * 2, 1)
    expect(layout.separated).toBe(true)
    expect(layout.below).toBe(width <= 768)
    expect(layout.stacked).toBe(width <= 430)
    expect(layout.overflow).toBe(false)
  }
})

test('Education remains complete without JavaScript or with reduced motion', async ({ browser }) => {
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({ javaScriptEnabled, reducedMotion: 'reduce' })
    await page.goto('/#education')
    const section = page.locator('#education')
    await expect(section.locator('strong')).toHaveText(['8.09 / 10', '79.2%', '86.6%'])
    await expect(section.locator('article h3')).toHaveText([
      'B.Tech in Computer Science Engineering',
      'Class XII · Science (PCM)',
      'Class X',
    ])
    await expect(section.locator('[data-entered]')).toHaveCount(0)
    await expect(section.locator('img')).toBeVisible()
    await page.close()
  }
})

test('Work Experience links each internship to its documents and available projects', async ({
  page,
  request,
}) => {
  await open(page, '#experience')
  for (const id of ['prodigy', '3skill', 'cognifyz']) {
    const card = page.locator(`#experience article[id="${id}"]`)
    for (const [label, file] of [
      ['Certificate', 'certificate'],
      ['Offer Letter', 'offer-letter'],
    ]) {
      const link = card.getByRole('link', { name: label })
      const path = `/experience/${id}-${file}.pdf`
      await expect(link).toBeVisible()
      await expect(link).toHaveAttribute('href', path)
      await expect(link).toHaveAttribute('target', '_blank')
      const pdf = await request.get(path)
      expect(pdf.status()).toBe(200)
      expect(pdf.headers()['content-type']).toContain('application/pdf')
      expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
    }
  }
  const prodigy = page.locator('#prodigy')
  await expect(prodigy.getByText('House prices')).toHaveAttribute('href', /\/PRODIGY_ML_01$/)
  await expect(prodigy.getByText('Customer segmentation')).toHaveAttribute('href', /\/PRODIGY_ML_02$/)
  const analytics = page.locator('article[id="3skill"]')
  await expect(analytics.getByText('Sales forecasting')).toHaveAttribute('href', '#forecast')
  await expect(analytics.getByText('Project files')).toHaveAttribute(
    'href',
    /^https:\/\/drive\.google\.com\//,
  )
})

test('Experience shares one canvas and renders both particle models in motion and Quick View', async ({
  page,
}) => {
  await open(page, '#experience')
  const work = page.locator('#experience')
  await expect(work.locator('dd')).toHaveText(['0.6535', '0.555', '−1.78%'])
  await expect(work.locator('canvas')).toBeInViewport()
  await expect(page.locator('canvas')).toHaveCount(1)
  const sample = () =>
    work.evaluate((section) => {
      const canvas = section.querySelector('canvas')!
      const rect = canvas.getBoundingClientRect()
      const sx = canvas.width / rect.width,
        sy = canvas.height / rect.height
      return [...section.querySelectorAll('[data-model]')].map((el) => {
        const box = el.getBoundingClientRect()
        const { data } = canvas
          .getContext('2d')!
          .getImageData((box.x - rect.x) * sx, (box.y - rect.y) * sy, box.width * sx, box.height * sy)
        let sum = 0
        for (let i = 1; i < data.length; i += 4) if (data[i] > 200 && data[i + 2] > 140) sum += i
        return sum
      })
    })
  const start = await sample()
  expect(start).toHaveLength(2)
  for (const value of start) expect(value).toBeGreaterThan(0)
  await expect.poll(async () => (await sample()).every((v, i) => v !== start[i])).toBe(true)
  await page.getByRole('switch').click()
  await expect(work.locator('canvas')).toBeInViewport()
  const still = await sample()
  await page.waitForTimeout(200)
  expect(await sample()).toEqual(still)
  for (const value of still) expect(value).toBeGreaterThan(0)
})

test('Hackathon routing animates only while in view with motion enabled', async ({ page }) => {
  await open(page, '#hackathons')
  const diagram = page.locator('#hackathons svg[data-running]')
  await expect(diagram.locator('text')).toHaveText(['Alerts', 'Digests', 'Muted'])
  await expect(diagram).toHaveAttribute('data-running', 'true')
  const wires = diagram.locator('path[pathLength]')
  await expect(wires).toHaveCount(4)
  const states = () => wires.evaluateAll((paths) => paths.map((p) => getComputedStyle(p).animationPlayState))
  expect(await states()).toEqual(Array(4).fill('running'))
  await page.locator('#experience').evaluate((e) => e.scrollIntoView())
  await expect(diagram).toHaveAttribute('data-running', 'false')
  expect(await states()).toEqual(Array(4).fill('paused'))
  await page.getByRole('switch').click()
  await diagram.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await expect(diagram).toBeInViewport()
  expect(await states()).toEqual(Array(4).fill('paused'))
})

test('pause, reverse, skip, jump home, Quick View and reload', async ({ page }) => {
  await open(page)
  await page.locator('#hero .motion').click()
  await expect(page.locator('#hero .motion')).toHaveAccessibleName('Resume motion')
  await page.locator('#hero .motion').click()
  await page.getByText('Explore projects').click()
  const sequence = page.locator('.project-flight')
  for (const chapter of ['seismic', 'calroad', 'traffic', 'seismic']) {
    await sequence.locator('[data-chapter="' + chapter + '"]').evaluate((e) => e.scrollIntoView())
    await expect(sequence.locator('canvas')).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(1)
  }
  await sequence.getByText('Skip to project list').click()
  await expect(page).toHaveURL(/#project-list$/)
  await page.locator('#experience').evaluate((el) => el.scrollIntoView())
  await expect(sequence.locator('canvas')).not.toBeInViewport()
  await page.getByText('Back to top').click()
  await expect(page.locator('#hero canvas')).toBeVisible()
  await expect(page.locator('#hero .terrain')).toHaveCSS('opacity', '1')
  const toggle = page.getByRole('switch')
  for (let i = 0; i < 5; i++) {
    await toggle.click()
    await expect(page.locator('canvas')).toHaveCount(1)
  }
  await expect(sequence).toBeHidden()
  await page.reload()
  await expect(toggle).toBeChecked()
  await expect(page.locator('.project-flight')).toBeHidden()
})
test('no WebGL2, direct links, project walkthrough and history', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await open(page, '#projects')
  await expect(page.locator('.flight-art')).toHaveAttribute('data-renderer', 'canvas')
  await page.locator('[data-chapter=seismic] a').click()
  await expect(page.locator('#seismic')).toHaveJSProperty('open', true)
  await page.locator('#billing summary').click()
  await page.getByRole('button', { name: 'Add notebook' }).click()
  await expect(page.locator('.checkout output')).toContainText('120')
  await page.locator('header .cv').click()
  await page.goBack()
  await expect(page).toHaveURL(/#seismic$/)
  await page.goForward()
  await expect(page).toHaveURL(/#resume$/)
  await open(page, '#traffic')
  await expect(page.locator('#traffic')).toHaveJSProperty('open', true)
  await expect(page.locator('#traffic summary')).toBeInViewport()
  await expect(page.locator('#traffic .links a')).toHaveAttribute(
    'href',
    /Optimization_Using_Reinforcement_Learning$/,
  )
})
test('skills stay in a searchable list in both modes', async ({ page }) => {
  await open(page, '#skills')
  const section = page.locator('#skills')
  const list = section.getByRole('list', { name: 'Skills by group' })
  const search = page.getByLabel('Search skills')
  const group = page.getByLabel('Skill group')
  for (const quick of [false, true]) {
    if (quick) await page.getByRole('switch').click()
    await expect(section.getByRole('button', { name: /^(List|Map)$/ })).toHaveCount(0)
    await expect(list.getByRole('listitem')).toHaveCount(10)
    await list.getByRole('button', { name: 'Java', exact: true }).press('Enter')
    await expect(section.locator('aside')).toContainText('Supermarket Billing System')
    await search.fill('geo')
    await expect(section.locator('aside')).toContainText('CalRoad IQ')
    await group.selectOption('Analytics')
    await expect(section.locator('aside')).toContainText('No matching skills')
    await search.clear()
    await expect(list.getByRole('listitem')).toHaveCount(1)
    await expect(list).toContainText('Pandas')
    await section.getByRole('button', { name: 'Reset' }).click()
    await expect(group).toHaveValue('All')
  }
})

test('terrain, project and experience particles use native resolution', async ({ browser }) => {
  for (const [width, height, dpr] of [
    [1440, 900, 2],
    [390, 844, 3],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
    await open(page)
    for (const selector of ['#hero', '.project-flight', '#experience']) {
      const section = page.locator(selector)
      await section.evaluate((el) => el.scrollIntoView())
      const canvas = section.locator('canvas')
      await expect(canvas).toBeVisible()
      await expect
        .poll(() =>
          canvas.evaluate((el: HTMLCanvasElement) => {
            const rect = el.getBoundingClientRect()
            return Math.max(
              Math.abs(rect.width * devicePixelRatio - el.width),
              Math.abs(rect.height * devicePixelRatio - el.height),
            )
          }),
        )
        .toBeLessThanOrEqual(1)
    }
    await page.close()
  }
})
test('certificates rotate on screen, pause for reading and wrap to the first card', async ({ page }) => {
  await open(page, '#certifications')
  const carousel = page.locator('.carousel')
  const title = carousel.locator('[aria-hidden=false] h3')
  const progress = page.locator('.markers i')
  await expect(title).toHaveText('Psychology of Learning')
  expect(
    await progress.evaluate(
      (bar) => getComputedStyle(bar).backgroundColor !== getComputedStyle(bar.parentElement!).backgroundColor,
    ),
  ).toBe(true)
  await expect(title).toHaveText('Reinforcement Learning', { timeout: 7500 })
  await carousel.hover()
  await expect(progress).toHaveCSS('animation-play-state', 'paused')
  await page.mouse.move(0, 0)
  await expect(progress).toHaveCSS('animation-play-state', 'running')
  await page.getByRole('button', { name: 'Pause carousel' }).click()
  await expect(progress).toHaveCount(0)
  await page.keyboard.press('ArrowLeft')
  await expect(title).toHaveText('Psychology of Learning')
  await page.keyboard.press('ArrowLeft')
  await expect(title).toHaveText('AI Skills Fest')
  await page.getByRole('button', { name: 'Play carousel' }).click()
  await expect(title).toHaveText('Psychology of Learning', { timeout: 7500 })
  const preview = page.getByRole('button', { name: 'Preview Psychology of Learning' })
  await preview.focus()
  await expect(progress).toHaveCSS('animation-play-state', 'paused')
  await preview.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(progress).toHaveCSS('animation-play-state', 'paused')
  await page.keyboard.press('Escape')
  await page.getByLabel('Filter by issuer').selectOption('NPTEL')
  await expect(page.locator('.markers span')).toHaveCount(3)
  await page.getByLabel('Filter by subject').selectOption('Economics')
  await expect(carousel).toHaveCount(0)
  await expect(page.locator('.cert-grid h3')).toHaveText('Conservation Economics')
  await page.getByRole('button', { name: 'Details Conservation Economics' }).click()
  await expect(page.getByRole('dialog')).toContainText('IIT Kanpur')
  await expect(page.getByRole('dialog')).toContainText('NPTEL')
  await page.keyboard.press('Escape')
  await page.getByLabel('Filter by subject').selectOption('Analytics')
  await expect(page.locator('#certifications [role=status]')).toContainText('No credentials')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.markers span')).toHaveCount(8)
  await page.locator('header .cv').click()
  await expect(progress).toHaveCSS('animation-play-state', 'paused')
})

test('carousel, zoom, focus return, filters and résumé download', async ({ page }) => {
  await open(page, '#certifications')
  await expect(page.locator('#certifications')).toBeInViewport()
  await page.getByRole('button', { name: 'Next credential' }).click()
  await expect(page.locator('.carousel [aria-hidden=false] h3')).toContainText('Reinforcement Learning')
  await page.getByRole('button', { name: 'Previous credential' }).click()
  const preview = page.getByRole('button', { name: 'Preview Psychology of Learning' })
  await preview.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Zoom in' }).click()
  await expect(dialog.getByRole('status')).toContainText('125%')
  await dialog.getByRole('button', { name: 'Close preview' }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog.locator('.preview-scroll')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(preview).toBeFocused()
  await page.getByRole('button', { name: 'Grid' }).click()
  await page.getByLabel('Filter by issuer').selectOption('NPTEL')
  await expect(page.locator('.cert-grid article')).toHaveCount(3)
  await page.getByLabel('Filter by subject').selectOption('Economics')
  await expect(page.locator('.cert-grid article')).toHaveCount(1)
  await page.locator('#resume button').first().click()
  await expect(dialog.locator('img')).toBeVisible()
  await page.keyboard.press('Escape')
  const download = page.waitForEvent('download')
  await page.locator('#resume').getByRole('link', { name: 'Download' }).click()
  expect((await download).suggestedFilename()).toBe('Nitesh_Singh.pdf')
})
test('reduced motion, keyboard navigation and missing photo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/*portrait.png*', (route) => route.abort())
  await open(page)
  await expect(page.getByRole('switch')).toBeChecked()
  await expect(page.locator('.project-flight')).toBeHidden()
  await expect(page.locator('#hero canvas')).toBeVisible()
  await expect(page.locator('.cert-grid article')).toHaveCount(8)
  await page.getByRole('button', { name: 'Carousel', exact: true }).click()
  await expect(page.locator('.markers i')).toHaveCount(0)
  await page.getByRole('button', { name: 'Next credential' }).click()
  await expect(page.locator('.carousel [aria-hidden=false] h3')).toHaveText('Reinforcement Learning')
  const menu = page.getByRole('button', { name: 'Section index' })
  await menu.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.locator('#index a:visible').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }).click()
  await expect(page.locator('.portrait')).toHaveText('NS')
})
test('contact defaults to a bell and plays it only after successful delivery', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = async function () {
      document.body.dataset.lastSound = this.src
    }
  })
  let attempts = 0
  await page.route('**/api/contact', (route) => {
    attempts++
    return route.fulfill(
      attempts === 1
        ? { status: 503, json: { error: 'Unavailable' } }
        : { status: 200, json: { sent: true } },
    )
  })
  await open(page, '#contact')
  await page.locator('#contact summary').click()
  const bell = page.getByRole('checkbox', { name: 'Play a bell after sending' })
  await expect(bell).toBeChecked()
  await page.getByLabel('Name', { exact: true }).fill('Ada')
  await page.getByLabel('Email', { exact: true }).fill('ada@example.org')
  const message = page.getByLabel('Message', { exact: true })
  await message.fill('Browser test')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.locator('form [role=status]')).toContainText('Unavailable')
  await expect(message).toHaveValue('Browser test')
  await expect(page.locator('body')).not.toHaveAttribute('data-last-sound')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('form [role=status]')).toContainText('Message sent')
  await expect(message).toHaveValue('')
  await expect(page.locator('body')).toHaveAttribute('data-last-sound', /\/bell\.wav$/)
  await bell.uncheck()
  await expect(bell).not.toBeChecked()
  await page.evaluate(() => delete document.body.dataset.lastSound)
  await page.getByLabel('Name', { exact: true }).fill('Ada')
  await page.getByLabel('Email', { exact: true }).fill('ada@example.org')
  await message.fill('Silent browser test')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.locator('form [role=status]')).toContainText('Message sent')
  await expect(page.locator('body')).not.toHaveAttribute('data-last-sound')
  expect(attempts).toBe(3)
})

test('refresh opens Home while direct links and query parameters still work', async ({ page }) => {
  await open(page, '?view=test#billing')
  await expect(page.locator('#billing summary')).toBeInViewport()
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page).toHaveURL(/\/\?view=test$/)
  await expect(page.locator('header nav a[href="#hero"]').first()).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('h1')).toBeInViewport()
  await page.locator('#contact').evaluate((section) => section.scrollIntoView())
  await page.reload({ waitUntil: 'networkidle' })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('mobile touch, fast jumps and refresh to Home', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  await open(page)
  await page.getByRole('button', { name: 'Section index' }).tap()
  await page.locator('#index a[href="#skills"]').tap()
  await page.locator('#skills').getByRole('button', { name: 'C fundamentals' }).tap()
  await expect(page.locator('#skills aside h3')).toContainText('C fundamentals')
  await page.locator('#certifications').evaluate((el) => el.scrollIntoView())
  const carousel = page.locator('.carousel')
  await carousel.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 280 })
  await carousel.dispatchEvent('pointerup', { pointerType: 'touch', clientX: 80 })
  await expect(carousel.locator('[aria-hidden=false] h3')).toHaveText('Reinforcement Learning')
  await page.locator('header .cv').tap()
  await expect(page.locator('#resume h2')).toBeInViewport()
  await page.reload()
  await page.waitForLoadState('networkidle')
  await expect(page.locator('h1')).toBeInViewport()
  await expect(page).toHaveURL(/\/$/)
  await page.locator('footer a[href="#hero"]').tap()
  await expect(page.locator('#hero .terrain')).toHaveCSS('opacity', '1')
  await page.close()
})

test('static HTML when canvas is unavailable, slow portrait, and 200% CSS zoom', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null }),
  )
  await page.route('**/*portrait.png*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700))
    await route.continue()
  })
  await open(page, '#projects')
  await expect(page.locator('#project-list')).toBeInViewport()
  await expect(page.locator('.project-flight')).toBeHidden()
  await expect(page.locator('#hero .motion')).toBeHidden()
  await page.evaluate(() => {
    document.documentElement.style.zoom = '200%'
  })
  await expect(page.locator('header .more-trigger > svg')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  await page.locator('header .cv').click()
  await expect(page.locator('#resume h2')).toBeInViewport()
})
test('Quick View at contact and hidden tab suspension', async ({ page }) => {
  await open(page, '#contact')
  await expect(page.locator('#contact form')).toBeInViewport()
  await page.getByRole('switch').click()
  await expect(page.getByRole('switch')).toBeChecked()
  await expect(page.locator('#contact form')).toBeInViewport()
  await page.getByRole('switch').click()
  await expect(page.getByRole('switch')).not.toBeChecked()
  await expect(page.locator('#contact form')).toBeInViewport()
  await page.getByText('Back to top').click()
  await expect(page.locator('#hero canvas')).toBeVisible()
  // WebGL clears its drawing buffer after presentation. Compare the
  // composited pixels the user sees, without retaining a GPU back buffer.
  const box = (await page.locator('#hero canvas').boundingBox())!
  const clip = { x: box.x + box.width / 2 - 120, y: box.y + box.height / 2 - 120, width: 240, height: 240 }
  const snapshot = () => page.screenshot({ clip })
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const initial = await snapshot()
  await page.waitForTimeout(250)
  expect((await snapshot()).equals(initial)).toBe(true)
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(async () => (await snapshot()).equals(initial)).toBe(false)
})

test('polar bear and crystal switch, rotate and pause with fallback artwork', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && /shader|webgl/i.test(message.text())) errors.push(message.text())
  })
  await open(page)
  const slot = page.locator('#hero .terrain')
  const handle = slot.locator('.sculpture-handle')
  const sound = slot.getByRole('button', { name: 'Wind sound' })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  const bear = slot.getByRole('button', { name: 'Polar bear', exact: true })
  const crystal = slot.getByRole('button', { name: 'Ice crystal', exact: true })
  await expect(bear).toHaveAttribute('aria-pressed', 'true')
  const available = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  if (available) {
    await expect(slot).toHaveAttribute('data-renderer', 'webgl2')
    await handle.press('Enter')
    await expect(crystal).toHaveAttribute('aria-pressed', 'true')
    await expect(slot.getByRole('link', { name: 'View projects' })).toBeVisible()
    await handle.hover()
    await page.mouse.down()
    await page.mouse.move(870, 420, { steps: 8 })
    await page.mouse.up()
    await expect(slot).toHaveAttribute('data-model', 'crystal')
    await page.locator('#hero .motion').click()
    await expect(handle).toBeHidden()
    await bear.click()
    await expect(slot).toHaveAttribute('data-model', 'bear')
    await page.locator('#hero .motion').click()
    await expect(handle).toBeVisible()
    await crystal.press('Enter')
  } else await crystal.click()
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('switch').click()
  await expect(handle).toBeHidden()
  await expect(slot).toHaveCSS('background-image', /ice-crystal\.webp/)
  await bear.click()
  await expect(slot).toHaveCSS('background-image', /polar-bear\.webp/)
  await expect(slot).toHaveAttribute('data-renderer', 'canvas')
  expect(errors).toEqual([])
})

test('phone taps change the sculpture and its project link opens the work', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  await open(page)
  const slot = page.locator('#hero .terrain')
  const available = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  if (available) await slot.locator('.sculpture-handle').tap()
  else await slot.getByRole('button', { name: 'Ice crystal', exact: true }).tap()
  await expect(slot).toHaveAttribute('data-model', 'crystal')
  await expect(page.locator('.snow-cursor')).toHaveCount(0)
  await slot.getByRole('link', { name: 'View projects' }).tap()
  await expect(page).toHaveURL(/#projects$/)
  await page.close()
})

test('project cases preserve reading position and focus, including on touch', async ({ browser }) => {
  for (const hasTouch of [false, true]) {
    const page = await browser.newPage({
      hasTouch,
      viewport: hasTouch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    })
    await open(page, '#projects')
    for (const id of ['seismic', 'calroad', 'traffic']) {
      const chapter = page.locator('[data-chapter=' + id + ']')
      await chapter.evaluate((el) => el.scrollIntoView())
      const button = chapter.getByRole('button')
      const offset = await page.evaluate(() => scrollY)
      if (hasTouch) await button.tap()
      else await button.press('Enter')
      const panel = page.getByRole('dialog')
      await expect(panel).toHaveAccessibleName(await chapter.locator('h3').innerText())
      await expect(panel).toContainText('Evaluation')
      await expect(panel.getByRole('link', { name: 'GitHub' })).toBeVisible()
      if (hasTouch) await panel.getByRole('button', { name: 'Close' }).tap()
      else await page.keyboard.press('Escape')
      await expect(panel).toBeHidden()
      if (!hasTouch) await expect(button).toBeFocused()
      expect(Math.abs((await page.evaluate(() => scrollY)) - offset)).toBeLessThanOrEqual(1)
    }
    await page.close()
  }
})

test('skill and social selections drive the decorative scenes', async ({ page }) => {
  await open(page, '#skills')
  await page.getByRole('button', { name: 'Java', exact: true }).click()
  await expect(page.locator('[data-scene=network]')).toHaveAttribute('data-skill', 'Java')
  const contact = page.locator('#contact')
  await contact.evaluate((el) => el.scrollIntoView())
  const slot = contact.locator('[data-scene=letters]')
  await expect(slot.locator('canvas')).toBeVisible()
  await contact.getByRole('link', { name: 'LinkedIn' }).focus()
  await expect(slot).toHaveAttribute('data-word', 'LinkedIn')
  await contact.getByLabel('Name', { exact: true }).focus()
  await expect(slot).toHaveAttribute('data-word', 'NS')
})

test('a hover sweep displaces grains in 3D, coasts and returns to rest without a click', async ({ page }) => {
  // Sample a small subset of real offsets from the simulation pass. Keep
  // synchronous GPU readback entirely outside the production renderer.
  await page.addInitScript(() => {
    if (!window.WebGL2RenderingContext) return
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawArrays
    // Coats are contiguous now. Sample the original block and the full height
    // of the simulation texture, including the face crossed by this stroke.
    const data = new Float32Array(32 * 32 * 4)
    const strip = new Float32Array(8 * 1024 * 4)
    let previous = -Infinity
    gl.drawArrays = function (mode, first, count) {
      draw.call(this, mode, first, count)
      if (mode !== this.POINTS || count < 65000 || performance.now() - previous < 65) return
      if (!this.getParameter(this.FRAMEBUFFER_BINDING)) return
      previous = performance.now()
      this.readPixels(0, 0, 32, 32, this.RGBA, this.FLOAT, data)
      const rows = this.getParameter(this.VIEWPORT)[3]
      this.readPixels(32, 0, 8, rows, this.RGBA, this.FLOAT, strip)
      let planar = 0,
        depth = 0
      for (const pixels of [data, strip.subarray(0, rows * 8 * 4)]) {
        for (let i = 0; i < pixels.length; i += 4) {
          planar += pixels[i] ** 2 + pixels[i + 1] ** 2
          depth += pixels[i + 2] ** 2
        }
      }
      const state = document.documentElement.dataset
      state.offset = String(planar)
      state.depth = String(depth)
      state.measured = String(previous)
    }
  })
  await open(page)
  const supported = await page.evaluate(
    () => !!document.createElement('canvas').getContext('webgl2')?.getExtension('EXT_color_buffer_float'),
  )
  test.skip(!supported, 'Reading float render targets requires EXT_color_buffer_float')
  const slot = page.locator('#hero .terrain')
  await expect(slot).toHaveAttribute('data-renderer', 'webgl2')
  const { x, y, width, height } = (await slot.boundingBox())!
  const energy = () => page.evaluate(() => Number(document.documentElement.dataset.offset))
  await page.mouse.move(x + width * 0.17, y + height * 0.39)
  await page.mouse.move(x + width * 0.83, y + height * 0.39, { steps: 8 })
  await expect.poll(energy).toBeGreaterThan(1)
  const peak = await energy()
  expect(await page.evaluate(() => Number(document.documentElement.dataset.depth))).toBeGreaterThan(0)
  const measured = () => page.evaluate(() => document.documentElement.dataset.measured)
  const initial = await measured()
  await expect.poll(measured).not.toBe(initial)
  expect(await energy()).toBeGreaterThan(0)
  await expect.poll(energy).toBeLessThan(peak * 0.01)
  await expect
    .poll(() => page.evaluate(() => performance.now() - Number(document.documentElement.dataset.measured)), {
      timeout: 8000,
    })
    .toBeGreaterThan(350)
  await expect(slot).toHaveAttribute('data-model', 'bear')
})

test('wheel travel eases in both directions and yields to keyboard and links', async ({ page }) => {
  await open(page)
  await page.mouse.move(90, 420)
  const y = () => page.evaluate(() => scrollY)
  await page.evaluate(() => {
    const root = document.documentElement
    addEventListener('scroll', () => {
      if (scrollY > 0 && scrollY < 420) root.dataset.intermediate = 'true'
    })
  })
  await page.mouse.wheel(0, 420)
  await expect.poll(y).toBe(420)
  await expect(page.locator('html')).toHaveAttribute('data-intermediate', 'true')
  await page.mouse.wheel(0, -250)
  await expect.poll(y).toBe(170)
  await page.mouse.wheel(0, 900)
  await expect.poll(y).toBeGreaterThan(190)
  await page.keyboard.press('Home')
  await expect.poll(y).toBe(0)
  await page.mouse.wheel(0, 880)
  await page.locator('header .cv').click()
  await expect(page.locator('#resume h2')).toBeInViewport()
  await expect(page).toHaveURL(/#resume$/)
})
