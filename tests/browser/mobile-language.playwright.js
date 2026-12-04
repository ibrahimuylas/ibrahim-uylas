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
  await page.goto(origin + tr)
  if (!(await page.evaluate(() => navigator.maxTouchPoints > 0)))
    throw new Error('Use a touch-enabled mobile device profile')
  await suggestion.waitFor()
  const size = await suggestion.boundingBox()
  const viewport = page.viewportSize()
  if (size.height < 44 || size.y < 0 || size.y + size.height > viewport.height)
    throw new Error(
      'The suggestion must be visible and tappable without scrolling'
    )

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
