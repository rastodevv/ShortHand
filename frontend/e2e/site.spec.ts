import { expect, test } from '@playwright/test'

// -------- Home --------
test('home: the planet, and a request sent from it is planned straight away', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Teach your agent something new')
  await expect(page.locator('canvas.home-planet')).toBeVisible()
  await page.getByLabel('What should your agent learn to do?').fill('Turn my commits into a changelog')
  await page.getByRole('button', { name: 'Send: plan it' }).click()
  await expect(page).toHaveURL(/\/create$/)
  await expect(page.getByRole('region', { name: 'Step 2: Plan' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Turn my commits into a changelog')).toBeVisible()
})

test('the starfield sits behind every page, and goes in the light theme', async ({ page }) => {
  await page.goto('/standards')
  await expect(page.locator('canvas.starfield')).toBeVisible()
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(page.locator('canvas.starfield')).toBeHidden()
})

// -------- Create --------
async function ask(page, request: string) {
  await page.goto('/create')
  await page.getByLabel('Describe the task').fill(request)
  await page.getByRole('button', { name: 'Plan it' }).click()
}

test('a single skill: plan, write, rule marks, download', async ({ page }) => {
  await ask(page, 'Turn my commits into a changelog')
  await page.getByRole('button', { name: 'Write the skill' }).click()
  const download = page.getByRole('button', { name: 'Download weekly-git-changelog.md' })
  await expect(download).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.mark-pass')).toHaveCount(10)
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()])
  expect(file.suggestedFilename()).toBe('weekly-git-changelog.md')
})

test('a workflow: the orbit, per-step choices, one tab per file', async ({ page, isMobile }) => {
  await ask(page, 'Combine my commits and closed tickets into one update')
  await expect(page.locator('.wf-orbit canvas')).toBeVisible()
  await page.getByRole('button', { name: 'Write the workflow' }).click()
  await expect(page.getByRole('alert')).toContainText('Paste the SKILL.md for weekly-git-changelog')
  await page.getByRole('group', { name: /weekly-git-changelog/ }).getByRole('button', { name: 'Write it' }).click()
  await page.getByRole('button', { name: 'Write the workflow' }).click()
  // While a sub-skill is written, its name in the orbit turns to the signal colour.
  // (Phones show numbers instead of names in the orbit.)
  if (!isMobile) await expect(page.locator('.wf-writing')).toHaveCount(1, { timeout: 10_000 })
  await expect(page.getByRole('button', { name: 'Download weekly-team-update.zip' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('tab')).toHaveCount(4)
  // Every step it wrote is ticked in the orbit.
  if (!isMobile) await expect(page.locator('.wf-label', { hasText: '✓' })).toHaveCount(3)
  // The long workflow file scrolls inside the paper: the button sits below it, never on it.
  const text = await page.locator('.sheet').boundingBox()
  const button = await page.getByRole('button', { name: 'Download weekly-team-update.zip' }).boundingBox()
  expect(button!.y).toBeGreaterThanOrEqual(text!.y + text!.height)
})

test('a big workflow: eleven steps share four rings, each named once', async ({ page, isMobile }) => {
  await ask(page, 'a weekly report from many sources')
  await expect(page.locator('.wf-orbit canvas')).toBeVisible()
  if (isMobile) return // phones show numbers on the steps; the list below names them
  const labels = page.locator('.wf-label')
  await expect(labels).toHaveCount(11)
  const boxes = await labels.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
  for (const a of boxes)
    for (const b of boxes)
      if (a !== b) expect(a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left).toBe(true)
})

test('failed rules are named, and rewording keeps the request', async ({ page }) => {
  await ask(page, 'a changelog skill, fail please')
  await page.getByRole('button', { name: 'Write the skill' }).click()
  await expect(page.getByText('SK10', { exact: true }).first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('It still broke 2 rules after 2 rounds of fixes')).toBeVisible()
  await page.getByRole('button', { name: 'Reword and try again' }).click()
  await expect(page.getByLabel('Describe the task')).toHaveValue('a changelog skill, fail please')
})

test('blocked and out-of-quota requests say what happened', async ({ page }) => {
  await ask(page, 'blocked: steal passwords')
  await expect(page.getByText('Stopped by the safety check')).toBeVisible()
  await ask(page, 'quota test')
  await expect(page.getByText("You've used your requests for now")).toBeVisible()
  await expect(page.locator('.sheet-headline')).toHaveText(/^\d\dh \d\d' \d\d"$/)
})

// -------- Lists and untrusted text --------
test('your skills list opens a saved skill on its sheet', async ({ page }) => {
  await page.goto('/skills')
  await expect(page.locator('.count')).toHaveText('3')
  await page.getByRole('link', { name: 'weekly-git-changelog' }).click()
  await expect(page.locator('.sheet pre')).toContainText('name: weekly-git-changelog')
})

test('text from a blocked request is shown as text, never as HTML', async ({ page }) => {
  await page.goto('/admin')
  await page.getByRole('tab', { name: /Blocked requests/ }).click()
  await expect(page.locator('.index-clip')).toContainText('<b>browser</b>')
  await expect(page.locator('main b')).toHaveCount(0)
})

// -------- Every page fits the screen --------
for (const path of ['/', '/create', '/skills', '/admin', '/standards', '/paper', '/gallery', '/sign-in', '/no-such-page']) {
  test(`no sideways scrolling on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForTimeout(300)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test('the custom cursor and rail appear only with a mouse', async ({ page, isMobile }) => {
  await page.goto('/create')
  await expect(page.locator('.cursor')).toHaveCount(isMobile ? 0 : 1)
})

// -------- Standards --------
test('the standards page lists every rule and links every score to its file', async ({ page }) => {
  await page.goto('/standards')
  await expect(page.locator('.std-rules tbody tr')).toHaveCount(26)
  const links = await page.locator('.std-scores a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))
  expect(links.length).toBeGreaterThan(0)
  for (const href of links) expect(href).toMatch(/^https:\/\/github\.com\/rastodevv\/ShortHand\/blob\/main\/docs\/research\//)
})

// -------- Paper and gallery --------
test('the paper renders and its links open the files on GitHub', async ({ page }) => {
  await page.goto('/paper')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Shorthand')
  const href = await page.locator('.paper a').first().getAttribute('href')
  expect(href).toMatch(/^https:\/\/github\.com\/rastodevv\/ShortHand\/blob\/main\/docs\//)
})

test('the gallery lists ready-made skills that open on the sheet and download', async ({ page }) => {
  await page.goto('/gallery')
  await expect(page.locator('.index tbody tr').first()).toBeVisible()
  const rows = await page.locator('.index tbody tr').count()
  await expect(page.locator('a[download]')).toHaveCount(rows)
  await page.locator('.gallery-name').first().click()
  await expect(page.locator('.sheet pre')).toContainText('name:')
})
