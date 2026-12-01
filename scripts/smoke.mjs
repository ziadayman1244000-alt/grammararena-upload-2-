// End-to-end smoke test for Grammar Arena. Builds must already exist in dist/.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwoplbkEGFytgirr823b5pDddMEzYscsFXa5N5ePjeTxtTqqRvFeZ_U6DiCMNPIkqW_/exec'
const port = 4300 + Math.floor(Math.random() * 500)
const url = `http://127.0.0.1:${port}/`
const out = process.env.SHOTS_DIR ?? 'shots'
mkdirSync(out, { recursive: true })
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
let browser
const guard = setTimeout(() => fail('timed out'), 120_000)
function cleanup() { clearTimeout(guard); try { server.kill('SIGTERM') } catch {} }
async function fail(message) { console.error(`smoke: FAIL — ${message}`); await browser?.close().catch(() => {}); cleanup(); process.exit(1) }
async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(url)).ok) return } catch {}
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new Error('preview server did not start')
}
async function openGame(context, errors, sheetPosts) {
  await context.route(SHEET_ENDPOINT, async route => {
    if (route.request().method() === 'POST') {
      try { sheetPosts.push(JSON.parse(route.request().postData() ?? '{}')) } catch { sheetPosts.push({}) }
    }
    await route.fulfill({ status: 200, contentType: 'text/plain', body: '{"ok":true}' })
  })
  const page = await context.newPage()
  page.on('console', message => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', error => errors.push(String(error)))
  page.on('response', response => response.status() >= 400 && errors.push(`HTTP ${response.status()} ${response.url()}`))
  await page.goto(url)
  await page.waitForSelector('[data-screen="title"].is-active', { timeout: 30_000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    const family = getComputedStyle(document.querySelector('.hero-copy h1')).fontFamily
    if (!family.includes('Manus')) throw new Error(`Unexpected game font: ${family}`)
  })
  return page
}
async function gameState(page) { return page.evaluate(() => window.__game.game.run) }
async function start(page, name, center) {
  await page.fill('.player-name', name)
  await page.fill('.center-name', center)
  await page.click('[data-action="start"]')
  await page.waitForSelector('[data-screen="hud"].is-active')
  if (await page.locator('[data-level-circle]').count() !== 10) throw new Error('expected 10 level circles')
}
async function clearArena(page) {
  for (let i = 0; i < 50; i += 1) {
    await page.evaluate(() => window.__game.game.answer(0))
    await page.waitForFunction(() => window.__game.game.run.phase === 'won' || window.__game.game.run.locked)
    if ((await page.evaluate(() => window.__game.game.run.phase)) === 'won') return
    await page.evaluate(() => window.__game.game.advance())
    await page.waitForFunction(() => !window.__game.game.run.locked)
  }
}
try {
  await waitForServer()
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist'] })
  const errors = []
  const desktopPosts = []
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' })
  const page = await openGame(desktop, errors, desktopPosts)
  await page.screenshot({ path: `${out}/01-title.png` })
  if (await page.locator('[data-action="leaderboard"], [data-action="wheel"]').count()) throw new Error('old leaderboard/wheel controls must not exist')
  await start(page, 'Smoke Student Example', 'Smoke Center')
  const before = await gameState(page)
  await page.screenshot({ path: `${out}/02-question.png` })
  const quizBackground = await page.locator('.screen-hud').evaluate(el => getComputedStyle(el).backgroundImage)
  if (!quizBackground.includes('grammar-arena-quiz-bg')) throw new Error('Minecraft quiz background is missing')
  await page.waitForTimeout(500)
  const running = await gameState(page)
  if (running.phase !== 'playing' || !(running.timeLeft < before.timeLeft)) throw new Error('quiz clock did not run')
  await page.click('[data-action="pause"]')
  await page.waitForSelector('[data-screen="pause"].is-active')
  await page.click('[data-screen="pause"] [data-action="quit"]')
  await page.waitForSelector('[data-screen="title"].is-active')
  await page.waitForTimeout(100)
  if (!desktopPosts.some(post => post.fullName === 'Smoke Student Example' && post.centerName === 'Smoke Center' && post.status === 'left')) throw new Error('Leave score was not sent to Google Sheet')
  await desktop.close()

  const phonePosts = []
  const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const phonePage = await openGame(phone, errors, phonePosts)
  await phonePage.screenshot({ path: `${out}/03-mobile-title.png` })
  await start(phonePage, 'Mobile Student', 'Mobile Center')
  await phonePage.screenshot({ path: `${out}/04-mobile-question.png` })
  const questionMatch = await phonePage.evaluate(() => {
    const question = window.__game.game.currentQuestion()
    const visiblePrompt = document.querySelector('.question-prompt')?.textContent ?? ''
    const visibleOptions = [...document.querySelectorAll('.answer-copy')].map(el => el.textContent ?? '')
    return { prompt: question.prompt === visiblePrompt, options: JSON.stringify(question.options) === JSON.stringify(visibleOptions), correct: question.answer }
  })
  if (!questionMatch.prompt || !questionMatch.options) throw new Error('displayed question is not the shuffled question used for grading')
  await phonePage.evaluate(correctIndex => window.__game.game.answer(correctIndex), questionMatch.correct)
  const feedback = await phonePage.locator('.answer-feedback').evaluate(el => ({
    text: el.textContent?.trim() ?? '',
    explanationVisible: getComputedStyle(el.querySelector('span')).display !== 'none',
  }))
  if (feedback.explanationVisible || feedback.text.includes('because') || feedback.text.includes('Use ')) throw new Error('answer explanation must not be shown')
  await phonePage.click('[data-action="pause"]')
  await phonePage.click('[data-screen="pause"] [data-action="quit"]')
  await phonePage.waitForSelector('[data-screen="title"].is-active')
  if (!phonePosts.some(post => post.fullName === 'Mobile Student' && post.centerName === 'Mobile Center' && post.status === 'left')) throw new Error('mobile Leave score was not sent to Google Sheet')
  await phone.close()
  if (errors.length) throw new Error(`console errors:\n  ${errors.join('\n  ')}`)
  await browser.close(); cleanup(); console.log(`smoke: OK — screenshots in ${out}/`)
} catch (error) { await fail(error?.message ?? String(error)) }
