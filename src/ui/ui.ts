import type { Audio } from '../engine/audio'
import type { Input } from '../engine/input'
import { LEVELS, type Question } from '../game/content'
import type { AnswerResult, QuizRun } from '../game/quiz'

export type Screen = 'boot' | 'title' | 'hud' | 'pause' | 'results'
type OnlineTone = 'online' | 'offline' | 'pending'

export type UiActions = {
  start(playerName: string, center: string): void
  answer(index: number): void
  next(): void
  pause(): void
  resume(): void
  quit(): void
}

export class Ui {
  screen: Screen = 'boot'
  private readonly root: HTMLElement
  private readonly audio: Audio
  private readonly input: Input
  private readonly actions: UiActions
  private navRepeat = 0
  private lastMethod = ''
  private questionKey = ''
  private feedbackKey = ''

  constructor(audio: Audio, input: Input, actions: UiActions) {
    this.audio = audio
    this.input = input
    this.actions = actions
    this.root = document.getElementById('ui')!
    this.root.innerHTML = this.template()
    this.root.addEventListener('click', event => this.onClick(event))
    window.addEventListener('keydown', event => this.onKey(event))
    this.renderQuestion(LEVELS[0]!.questions[0]!, 0)
  }

  show(screen: Screen): void {
    this.screen = screen
    for (const element of this.root.querySelectorAll<HTMLElement>('[data-screen]')) {
      const active = element.dataset.screen === screen || (screen === 'pause' && element.dataset.screen === 'hud')
      element.classList.toggle('is-active', active)
      element.setAttribute('aria-hidden', String(!active))
    }
    this.root.dataset.activeScreen = screen
    requestAnimationFrame(() => {
      const first = this.navItems()[0]
      if (first && this.input.method !== 'touch') first.focus({ preventScroll: true })
    })
  }

  setBootProgress(progress: number): void {
    this.q<HTMLElement>('.boot-progress i').style.transform = `scaleX(${Math.max(0.04, Math.min(1, progress))})`
  }

  updateHud(run: QuizRun, currentQuestion: Question): void {
    this.setText('[data-slot="level"]', String(run.levelIndex + 1).padStart(2, '0'))
    this.setText('[data-slot="level-name"]', LEVELS[run.levelIndex]!.title)
    this.setText('[data-slot="focus"]', LEVELS[run.levelIndex]!.focus)
    this.setText('[data-slot="score"]', run.score.toLocaleString('en-US'))
    this.setText('[data-slot="correct"]', `${run.correct}/${run.total}`)
    this.setText('[data-slot="timer"]', this.formatClock(run.timeLeft))
    this.q<HTMLElement>('.timer-ring').style.setProperty('--timer', `${Math.max(0, Math.min(100, (run.timeLeft / LEVELS[run.levelIndex]!.seconds) * 100))}%`)
    this.q<HTMLElement>('.timer-card').classList.toggle('is-danger', run.timeLeft <= 8 && run.phase === 'playing')
    this.q<HTMLElement>('.level-progress i').style.transform = `scaleX(${(run.levelIndex + (run.questionIndex + (run.locked ? 1 : 0)) / LEVELS[run.levelIndex]!.questions.length) / LEVELS.length})`
    this.root.querySelectorAll<HTMLElement>('[data-level-circle]').forEach((circle, index) => {
      circle.classList.toggle('is-current', index === run.levelIndex)
      circle.classList.toggle('is-complete', index < run.levelIndex)
      circle.setAttribute('aria-current', index === run.levelIndex ? 'step' : 'false')
    })
    const key = `${run.levelIndex}:${run.questionIndex}`
    if (key !== this.questionKey) {
      this.questionKey = key
      this.feedbackKey = ''
      this.renderQuestion(currentQuestion, run.questionIndex)
    }
    if (run.lastAnswer && this.feedbackKey !== `${key}:${run.lastAnswer.selected}`) {
      this.feedbackKey = `${key}:${run.lastAnswer.selected}`
      this.applyAnswerState(currentQuestion, run.lastAnswer.selected, run.lastAnswer.correct)
    }
  }

  showAnswerFeedback(result: AnswerResult): void {
    const feedback = this.q<HTMLElement>('.answer-feedback')
    feedback.className = `answer-feedback is-visible ${result.correct ? 'is-correct' : 'is-wrong'}`
    feedback.querySelector('strong')!.textContent = result.correct ? 'Correct answer' : 'Not quite'
    feedback.querySelector('span')!.textContent = ''
    this.q<HTMLElement>('.next-action').classList.toggle('is-hidden', result.completed)
    this.q<HTMLElement>('.next-action').textContent = result.levelComplete ? 'Continue to next level' : 'Next question'
    this.q<HTMLElement>('.question-card').classList.remove('feedback-pop')
    void this.q<HTMLElement>('.question-card').offsetWidth
    this.q<HTMLElement>('.question-card').classList.add('feedback-pop')
  }

  showResults(run: QuizRun): void {
    const won = run.phase === 'won'
    this.q<HTMLElement>('.results-card').classList.toggle('is-won', won)
    this.setText('.results-kicker', won ? 'RUN COMPLETE' : run.phase === 'lost' ? 'TIME OUT' : 'RUN SAVED')
    this.setText('.results-title', won ? 'Grammar Champion' : 'Score saved')
    this.setText('.results-subtitle', `${run.playerName} • ${run.center}`)
    this.setText('.result-score', run.score.toLocaleString('en-US'))
    this.setText('.result-correct', `${run.correct} / ${run.total}`)
    this.setText('.result-time', this.formatClock(run.elapsed))
    this.setText('.result-levels', `${won ? 10 : run.levelIndex} / 10`)
    this.q<HTMLElement>('.results-message').textContent = won
      ? 'Your score was sent to the teacher’s Google Sheet.'
      : 'Your current score was saved and sent to the teacher’s Google Sheet.'
    this.q<HTMLElement>('.submission-status').textContent = 'Sending your score to Google Sheet…'
    this.show('results')
  }

  setEntryMessage(message: string, tone: 'error' | 'ok' = 'error'): void {
    const messageEl = this.q<HTMLElement>('.entry-message')
    messageEl.textContent = message
    messageEl.dataset.tone = tone
    messageEl.classList.toggle('is-visible', Boolean(message))
  }
  setOnlineStatus(message: string, tone: OnlineTone): void {
    const status = this.q<HTMLElement>('.online-status')
    status.textContent = message
    status.dataset.tone = tone
  }

  setSubmission(message: string, tone: OnlineTone): void {
    const status = this.q<HTMLElement>('.submission-status')
    status.textContent = message
    status.dataset.tone = tone
  }

  frame(frameSeconds: number): void {
    if (this.input.method !== this.lastMethod) this.lastMethod = this.input.method
    if (this.screen === 'hud' || this.screen === 'boot' || this.input.method !== 'gamepad') return
    const y = this.input.move.y
    this.navRepeat = Math.max(0, this.navRepeat - frameSeconds)
    if (Math.abs(y) > 0.6 && this.navRepeat <= 0) {
      this.moveFocus(y < 0 ? 1 : -1)
      this.navRepeat = 0.22
    }
    if (this.input.consume('confirm')) (document.activeElement as HTMLElement | null)?.click()
    if (this.input.consume('back') && this.screen !== 'title') this.show(this.screen === 'pause' ? 'hud' : 'title')
  }

  private onClick(event: MouseEvent): void {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (!target) return
    this.audio.unlock()
    this.audio.play('ui')
    const action = target.dataset.action
    if (action === 'start') this.actions.start(this.q<HTMLInputElement>('.player-name').value, this.q<HTMLInputElement>('.center-name').value)
    if (action === 'answer') this.actions.answer(Number(target.dataset.answer))
    if (action === 'next') this.actions.next()
    if (action === 'pause') this.actions.pause()
    if (action === 'resume') this.actions.resume()
    if (action === 'quit') this.actions.quit()
    if (action === 'back-title') this.actions.quit()
  }

  private onKey(event: KeyboardEvent): void {
    if (this.screen === 'hud') {
      if (/^[1-4]$/.test(event.key)) {
        event.preventDefault()
        this.actions.answer(Number(event.key) - 1)
      } else if (event.code === 'Space' && !this.q<HTMLElement>('.next-action').classList.contains('is-hidden')) {
        event.preventDefault()
        this.actions.next()
      } else if (event.code === 'Escape') {
        event.preventDefault()
        this.actions.pause()
      }
      return
    }
    if (event.code === 'Escape' && this.screen === 'pause') this.actions.resume()
  }

  private renderQuestion(question: Question, questionIndex: number): void {
    this.setText('.question-number', `QUESTION ${String(questionIndex + 1).padStart(2, '0')}`)
    this.setText('.question-prompt', question.prompt)
    const list = this.q<HTMLElement>('.answers')
    list.innerHTML = ''
    question.options.forEach((option, index) => {
      const button = document.createElement('button')
      button.className = 'answer-option'
      button.dataset.action = 'answer'
      button.dataset.answer = String(index)
      button.dataset.nav = 'true'
      button.innerHTML = `<span class="answer-letter">${String.fromCharCode(65 + index)}</span><span class="answer-copy"></span><kbd>${index + 1}</kbd>`
      button.querySelector('.answer-copy')!.textContent = option
      list.append(button)
    })
    this.q<HTMLElement>('.answer-feedback').className = 'answer-feedback'
    this.q<HTMLElement>('.next-action').classList.add('is-hidden')
  }

  private applyAnswerState(question: Question, selected: number, correct: boolean): void {
    const buttons = [...this.root.querySelectorAll<HTMLButtonElement>('.answer-option')]
    buttons.forEach((button, index) => {
      button.disabled = true
      button.classList.toggle('is-selected', index === selected)
      button.classList.toggle('is-correct', index === question.answer)
      button.classList.toggle('is-wrong', index === selected && !correct)
    })
  }


  private navItems(): HTMLElement[] {
    const screen = this.q(`[data-screen="${this.screen}"]`)
    return [...screen.querySelectorAll<HTMLElement>('[data-nav]')].filter(element => element.offsetParent !== null && !element.closest('.is-hidden'))
  }

  private moveFocus(direction: 1 | -1): void {
    const items = this.navItems()
    if (!items.length) return
    const current = items.indexOf(document.activeElement as HTMLElement)
    items[(current + direction + items.length) % items.length]!.focus()
  }

  private setText(selector: string, text: string): void {
    this.q<HTMLElement>(selector).textContent = text
  }

  private q<T extends HTMLElement = HTMLElement>(selector: string): T {
    return this.root.querySelector<T>(selector)!
  }

  private formatClock(seconds: number): string {
    const whole = Math.max(0, Math.ceil(seconds))
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
  }

  private template(): string {
    return /* html */ `
<section class="screen screen-boot is-active" data-screen="boot">
  <div class="boot-mark"><span>GA</span></div><div class="boot-wordmark">GRAMMAR ARENA</div>
  <div class="boot-progress"><i></i></div><div class="boot-caption">Preparing the arena / تجهيز المسابقة</div>
</section>

<section class="screen screen-title" data-screen="title">
  <div class="title-glow title-glow-a"></div><div class="title-glow title-glow-b"></div>
  <div class="title-layout">
    <div class="hero-copy">
      <div class="eyebrow"><span class="eyebrow-dot"></span> ENGLISH GRAMMAR CHALLENGE <span class="eyebrow-ar">مسابقة القواعد</span></div>
      <h1><span>GRAMMAR</span><strong>ARENA</strong></h1>
      <p class="hero-lede">Ten levels. One score. Your score in the teacher’s Google Sheet.</p>
      <p class="hero-ar">اختبر قواعد اللغة الإنجليزية، اجمع النقاط، ونافس طلاب المراكز.</p>
      <div class="hero-stats"><span><b>10</b> levels</span><span><b>50</b> questions</span><span><b>×100</b> speed counts</span></div>
    </div>
    <div class="launch-panel glass-panel">
      <div class="panel-kicker">READY TO PLAY?</div><h2>Enter the arena</h2><p class="panel-ar">اكتب بياناتك وابدأ التحدي</p>
      <label>Student full name<input class="player-name" type="text" maxlength="48" placeholder="First, middle, last name" autocomplete="off" /></label>
      <label>Learning center<input class="center-name" type="text" maxlength="32" placeholder="Center / school" autocomplete="off" /></label>
      <p class="entry-message" role="alert"></p>
      <button class="cta-button" data-action="start" data-nav="true"><span>Start challenge</span><b>↗</b></button>
      
    </div>
  </div>
  <div class="title-footer"><span>3D MOTION QUIZ / تسجيل الدرجات</span><span>Built for ambitious learners</span></div>
</section>

<section class="screen screen-hud" data-screen="hud">
  <header class="hud-header">
    <div class="hud-brand"><span>GA</span><div><b>GRAMMAR ARENA</b><small>ENGLISH GRAMMAR CHALLENGE</small></div></div>
    <div class="online-status" data-tone="pending">Score is recorded in the teacher’s Google Sheet</div>
    <button class="icon-button" data-action="pause" data-nav="true" aria-label="Pause">Ⅱ</button>
  </header>
  <div class="level-progress"><i></i></div>
  <div class="level-orbit" aria-label="Ten level progress">${LEVELS.map(level => `<span data-level-circle="${level.id}" title="${level.title}"><b>${String(level.id).padStart(2, '0')}</b></span>`).join('')}</div>
  <div class="hud-stage-label"><span>LEVEL <b data-slot="level">01</b></span><strong data-slot="level-name"></strong><small data-slot="focus"></small></div>
  <div class="hud-stats"><div><small>SCORE</small><b data-slot="score">0</b></div><div><small>ACCURACY</small><b data-slot="correct">0/50</b></div><div class="timer-card"><small>TIME LEFT</small><div class="timer-ring"><b data-slot="timer">0:34</b></div></div></div>
  <main class="question-card glass-panel">
    <div class="question-top"><span class="question-number">QUESTION 01</span><span class="question-tip">Choose the best answer</span></div>
    <h2 class="question-prompt"></h2>
    <div class="answers"></div>
    <div class="answer-feedback"><strong></strong><span></span></div>
    <button class="next-action cta-button is-hidden" data-action="next" data-nav="true">Next question</button>
  </main>
  <div class="quiz-shortcuts"><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> answer</span><span><kbd>ESC</kbd> pause</span><span class="quiz-ar">كل إجابة صحيحة = نقاط أكثر</span></div>
</section>

<section class="screen screen-pause screen-modal" data-screen="pause">
  <div class="pause-card glass-panel"><span class="panel-kicker">PAUSED / متوقف مؤقتًا</span><h2>Catch your breath.</h2><p>The arena is waiting for you.</p><button class="cta-button" data-action="resume" data-nav="true">Resume challenge</button><button class="text-button" data-action="quit" data-nav="true">Leave challenge</button></div>
</section>

<section class="screen screen-results screen-modal" data-screen="results">
  <div class="results-card glass-panel">
    <div class="results-head"><div><span class="results-kicker">RUN COMPLETE</span><h2 class="results-title">Grammar Champion</h2><p class="results-subtitle"></p></div><div class="result-score-wrap"><small>FINAL SCORE</small><strong class="result-score">0</strong></div></div>
    <p class="results-message"></p>
    <div class="result-grid"><div><small>ACCURACY</small><b class="result-correct">0 / 50</b></div><div><small>TIME PLAYED</small><b class="result-time">0:00</b></div><div><small>LEVELS</small><b class="result-levels">0 / 10</b></div></div>
    <div class="submission-status" data-tone="pending">Submitting your result…</div>
    <div class="results-actions"><button class="ghost-button" data-action="quit" data-nav="true">Back to home</button></div>
  </div>
</section>
`
  }
}
