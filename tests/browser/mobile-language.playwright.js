// Run with playwright-cli run-code --filename on a local production build
// in a fresh, English-language, touch-enabled Chrome session.
async page => {
  const origin = new URL(page.url()).origin
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname))
    throw new Error('This scenario requires a local build')

  const tr = '/outdoor-ne-demek/'
  const en = '/en/what-does-outdoor-mean/'
  const suggestion = page.getByRole('link', {
    name: 'Read this page in English',
    exact: true
  })

  async function searchFromHome(language, url, buttonName) {
    await page.goto(origin + (language === 'en' ? '/en/' : '/'))
    await page
      .getByRole('button', { name: buttonName, exact: true })
      .first()
      .tap()
    await page.getByRole('searchbox').fill('outdoor')
    const results = page.locator('[data-blog-search-results] a')
    const article = page.locator(`[data-blog-search-results] a[href="${url}"]`)
    await article.waitFor()
    const paths = await results.evaluateAll(links =>
      links.map(link => link.pathname)
    )
    if (paths.some(path => path.startsWith('/en/') !== (language === 'en')))
      throw new Error('Pagefind returned results in another language')
    await article.tap()
    await page.waitForURL(origin + url)
    await page.locator('html[lang="' + language + '"] h1').waitFor()
    return paths.length
  }

  await page.route('**/*', route =>
    route
      .request()
      .url()
      .startsWith(origin + '/')
      ? route.continue()
      : route.abort()
  )
  // Sample the first entrance before hydration can finish the animation.
  await page.addInitScript(() => {
    document.addEventListener('animationstart', event => {
      const card = event.target
      if (
        !card.matches('nav[data-open="true"]') ||
        !card.querySelector('[data-language-suggestion]')
      )
        return
      const animation = card
        .getAnimations()
        .find(a => a.animationName === event.animationName)
      if (!animation) return
      const initialTime = animation.currentTime
      const { delay, duration } = animation.effect.getTiming()
      const frames = [0, 0.25, 0.5, 1].map(progress => {
        animation.currentTime = delay + duration * progress
        const { top, bottom } = card.getBoundingClientRect()
        return { top, bottom, opacity: Number(getComputedStyle(card).opacity) }
      })
      animation.currentTime = initialTime
      window.mobileNoticeEntrance = frames
    })
  })
  await page.goto(origin + tr)
  if (!(await page.evaluate(() => navigator.maxTouchPoints > 0)))
    throw new Error('Use a touch-enabled mobile device profile')
  await suggestion.waitFor()
  const notification = page.getByRole('navigation', { name: 'Önerilen dil' })
  await notification.evaluate(el =>
    Promise.all(el.getAnimations().map(a => a.finished))
  )
  const [start, early, middle, end] = await page.evaluate(
    () => window.mobileNoticeEntrance
  )
  if (
    start.bottom > 1 ||
    early.bottom <= start.bottom ||
    early.top >= 0 ||
    middle.top <= early.top ||
    middle.top >= end.top ||
    early.opacity < 0.99 ||
    middle.opacity < 0.99
  )
    throw new Error(
      'The solid mobile notification must travel down from outside the screen'
    )
  const rect = await notification.boundingBox()
  const size = await suggestion.boundingBox()
  const viewport = page.viewportSize()
  if (size.height < 44 || size.y < 0 || size.y + size.height > viewport.height)
    throw new Error(
      'The suggestion must be visible and tappable without scrolling'
    )

  if (
    rect.y > 20 ||
    rect.height > 48 ||
    Math.abs(rect.x + rect.width / 2 - viewport.width / 2) > 2
  )
    throw new Error(
      'The compact notification must enter at the top of the viewport'
    )
  await page.evaluate(() => window.scrollBy({ top: 540, behavior: 'instant' }))
  const scrolled = await notification.boundingBox()
  if (Math.abs(scrolled.y - rect.y) > 1)
    throw new Error('Scrolling must keep the notification at the screen edge')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))

  // Switching the site theme must also invert an already-visible notification.
  const darkModeToggle = page.getByRole('button', {
    name: 'Koyu temaya geç',
    exact: true
  })
  const lightModeToggle = page.getByRole('button', {
    name: 'Açık temaya geç',
    exact: true
  })
  const startsLight = await darkModeToggle.isVisible()
  for (const inverseIsLight of [startsLight, !startsLight]) {
    const toggle = inverseIsLight ? darkModeToggle : lightModeToggle
    await toggle.press('Enter')
    await page.waitForFunction(
      light => {
        const card = document
          .querySelector('[data-language-suggestion]')
          .closest('nav')
        const color = getComputedStyle(card).backgroundColor
        const channels = color.match(/\d+/g).slice(0, 3).map(Number)
        return channels.every(channel =>
          light ? channel > 200 : channel < 100
        )
      },
      inverseIsLight,
      { timeout: 2000 }
    )
  }

  // Let a reader finish interacting before the notification expires.
  await suggestion.focus()
  await page.waitForTimeout(8300)
  if (!(await suggestion.isVisible()))
    throw new Error('Focus must pause expiry')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await notification.waitFor({ state: 'hidden', timeout: 9000 })
  if (new URL(page.url()).pathname !== tr)
    throw new Error('Expiry must keep the original page')

  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await suggestion.waitFor()

  const close = page.getByRole('button', {
    name: 'Dismiss language suggestion'
  })
  await close.tap()
  await suggestion.waitFor({ state: 'hidden' })
  await page.reload()
  await page
    .getByRole('button', { name: 'Arama', exact: true })
    .first()
    .waitFor()
  if (await suggestion.isVisible())
    throw new Error('Dismissal must survive a reload')
  if (await page.evaluate(() => localStorage.getItem('site-language-v1')))
    throw new Error(
      'Dismissing a suggestion must preserve the language preference'
    )

  // A fresh visit can accept the suggestion.
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await suggestion.tap()
  await page.waitForURL(origin + en)
  await page.locator('html[lang="en"] h1').waitFor()
  if (
    (await page.evaluate(() => localStorage.getItem('site-language-v1'))) !==
    'en'
  )
    throw new Error('Accepting the English suggestion must save the preference')
  const englishResults = await searchFromHome('en', en, 'Search')

  await page.getByRole('link', { name: 'TR Türkçe', exact: true }).tap()
  await page.waitForURL(origin + tr)
  await page.locator('html[lang="tr"] h1').waitFor()
  await suggestion.waitFor({ state: 'hidden' })
  const turkishResults = await searchFromHome('tr', tr, 'Arama')

  await page.goto(origin + en)
  await page
    .getByRole('link', { name: 'Bu sayfayı Türkçe oku', exact: true })
    .waitFor()
  if (new URL(page.url()).pathname !== en)
    throw new Error('A direct English URL must remain in English')
  return { englishResults, turkishResults, suggestionHeight: size.height }
}
