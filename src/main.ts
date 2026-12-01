import './styles/main.css'
import { Audio } from './engine/audio'
import { Input } from './engine/input'
import { GameLoop } from './engine/loop'
import { Renderer } from './engine/renderer'
import { SaveStore } from './engine/save'
import { Game } from './game/game'
import type { QuizRun } from './game/quiz'
import { Ui } from './ui/ui'

const GOOGLE_SHEET_WEB_APP = 'https://script.google.com/macros/s/AKfycbwoplbkEGFytgirr823b5pDddMEzYscsFXa5N5ePjeTxtTqqRvFeZ_U6DiCMNPIkqW_/exec'
const REGISTRATION_KEY = 'grammar-arena-registrations-v1'
function registrationId(name: string, center: string): string { return `${name.trim().toLowerCase()}|${center.trim().toLowerCase()}` }
function hasRegistered(name: string, center: string): boolean {
  try { return Boolean(JSON.parse(localStorage.getItem(REGISTRATION_KEY) ?? '{}')[registrationId(name, center)]) } catch { return false }
}
function reserveRegistration(name: string, center: string): void {
  try {
    const records = JSON.parse(localStorage.getItem(REGISTRATION_KEY) ?? '{}') as Record<string, string>
    records[registrationId(name, center)] = new Date().toISOString()
    localStorage.setItem(REGISTRATION_KEY, JSON.stringify(records))
  } catch { /* Local storage may be unavailable. */ }
}

async function boot(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const save = new SaveStore()
  const input = new Input(canvas)
  const audio = new Audio()
  let game: Game | undefined
  let loop: GameLoop | undefined

  const ui = new Ui(audio, input, {
    start: (playerName, center) => {
      if (!game) return
      const rawName = playerName.trim()
      const rawCenter = center.trim()
      if (!rawName || !rawCenter) {
        ui.setEntryMessage('Enter the student name and learning center before registering.')
        return
      }
      const name = rawName.slice(0, 48)
      const place = rawCenter.slice(0, 32)
      if (hasRegistered(name, place)) {
        ui.setEntryMessage('This student is already registered or has already finished a run. Re-entry is not allowed.')
        return
      }
      reserveRegistration(name, place)
      ui.setEntryMessage('')
      save.update({ playerName: name })
      audio.unlock()
      audio.startMusic()
      game.start(name, place)
      ui.setOnlineStatus('Score is recorded in the teacher’s Google Sheet', 'online')
      ui.show('hud')
      loop?.resetAccumulator()
    },
    answer: answer => game?.answer(answer),
    next: () => game?.advance(),
    pause: () => {
      if (game?.mode === 'playing') game.pause()
      ui.show('pause')
    },
    resume: () => {
      if (game?.mode === 'paused') game.resume()
      ui.show('hud')
      loop?.resetAccumulator()
    },
    quit: () => {
      if (game && (game.mode === 'playing' || game.mode === 'paused')) {
        const leavingRun = { ...game.run }
        void sendToGoogleSheet(leavingRun, 'left')
      }
      game?.toTitle()
      ui.show('title')
    },
  })

  async function sendToGoogleSheet(run: QuizRun, status: string): Promise<void> {
    try {
      await fetch(GOOGLE_SHEET_WEB_APP, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          fullName: run.playerName,
          centerName: run.center,
          score: run.score,
          level: run.levelIndex + 1,
          status,
        }),
      })
      ui.setSubmission('Score sent to the teacher’s Google Sheet.', 'online')
    } catch {
      ui.setSubmission('Score is saved on this device. Check the internet and try again.', 'offline')
    }
  }

  ui.show('boot')
  ui.setBootProgress(0.2)
  await document.fonts.ready
  ui.setBootProgress(0.55)
  const renderer = new Renderer(canvas, save.data.quality)
  game = new Game(renderer, audio, {
    answer: result => ui.showAnswerFeedback(result),
    end: run => {
      window.setTimeout(() => {
        ui.showResults(run)
        void sendToGoogleSheet(run, run.phase === 'won' ? 'completed' : 'time_out')
      }, run.phase === 'won' ? 420 : 180)
    },
  })
  ui.setBootProgress(1)

  loop = new GameLoop({
    step: dt => game!.step(dt),
    render: (_alpha, frameSeconds) => {
      ui.frame(frameSeconds)
      if (game!.mode === 'playing' || game!.mode === 'paused' || game!.mode === 'ended') ui.updateHud(game!.run, game!.currentQuestion())
      game!.render(1, frameSeconds)
      loop!.paused = game!.mode === 'paused'
    },
  })
  loop.start()
  window.setTimeout(() => ui.show('title'), 520)
  ;(window as unknown as { __game: unknown }).__game = { game, ui }
}

boot().catch(error => {
  console.error(error)
  const el = document.getElementById('ui')
  if (el) el.innerHTML = `<div class="fatal"><strong>Grammar Arena could not start.</strong><br>${String((error as Error)?.message ?? error).replace(/[<>&]/g, '')}</div>`
})
