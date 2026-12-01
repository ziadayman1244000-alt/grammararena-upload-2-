import type { Level, Question } from './content'

export type QuizPhase = 'playing' | 'won' | 'lost'
export type LoseReason = 'time' | 'quit'

export type QuizRun = {
  phase: QuizPhase
  loseReason?: LoseReason
  playerName: string
  center: string
  levelIndex: number
  questionIndex: number
  score: number
  correct: number
  answered: number
  total: number
  timeLeft: number
  questionElapsed: number
  elapsed: number
  levelElapsed: number
  locked: boolean
  lastAnswer?: { selected: number; correct: boolean; correctIndex: number }
}

export type AnswerResult = {
  selected: number
  correct: boolean
  correctIndex: number
  points: number
  explanation: string
  levelComplete: boolean
  completed: boolean
}

export function createQuizRun(playerName: string, center: string, levels: Level[], total: number): QuizRun {
  const first = levels[0]!
  return {
    phase: 'playing', loseReason: undefined, playerName, center,
    levelIndex: 0, questionIndex: 0, score: 0, correct: 0, answered: 0,
    total, timeLeft: first.seconds, questionElapsed: 0, elapsed: 0, levelElapsed: 0, locked: false,
  }
}

export function currentQuestion(run: QuizRun, levels: Level[]): Question {
  return levels[run.levelIndex]!.questions[run.questionIndex]!
}

export function tickQuiz(run: QuizRun, dt: number): QuizRun {
  if (run.phase !== 'playing' || run.locked) return run
  const timeLeft = Math.max(0, run.timeLeft - dt)
  const next = { ...run, timeLeft, questionElapsed: run.questionElapsed + dt, elapsed: run.elapsed + dt, levelElapsed: run.levelElapsed + dt }
  return timeLeft <= 0 ? { ...next, phase: 'lost', loseReason: 'time', locked: true } : next
}

export function answerQuiz(run: QuizRun, selected: number, levels: Level[]): { run: QuizRun; result: AnswerResult } {
  const question = currentQuestion(run, levels)
  if (run.phase !== 'playing' || run.locked || selected < 0 || selected >= question.options.length) {
    return { run, result: { selected, correct: false, correctIndex: question.answer, points: 0, explanation: '', levelComplete: false, completed: false } }
  }
  const correct = selected === question.answer
  const speedBonus = Math.max(500, 3000 - Math.floor(run.questionElapsed * 100))
  const points = correct ? question.points + speedBonus : 0
  const answered = run.answered + 1
  const nextRun: QuizRun = {
    ...run, score: run.score + points, correct: run.correct + (correct ? 1 : 0), answered,
    locked: true, lastAnswer: { selected, correct, correctIndex: question.answer },
  }
  const finalQuestion = run.levelIndex === levels.length - 1 && run.questionIndex === levels[run.levelIndex]!.questions.length - 1
  const levelComplete = run.questionIndex === levels[run.levelIndex]!.questions.length - 1
  const completed = finalQuestion
  return {
    run: completed ? { ...nextRun, phase: 'won' } : nextRun,
    result: { selected, correct, correctIndex: question.answer, points, explanation: question.explanation, levelComplete, completed },
  }
}

export function advanceQuiz(run: QuizRun, levels: Level[]): QuizRun {
  if (run.phase !== 'playing' || !run.locked) return run
  const level = levels[run.levelIndex]!
  const lastQuestion = run.questionIndex >= level.questions.length - 1
  if (!lastQuestion) return { ...run, questionIndex: run.questionIndex + 1, questionElapsed: 0, locked: false, lastAnswer: undefined }
  const nextLevel = run.levelIndex + 1
  if (nextLevel >= levels.length) return run
  return { ...run, levelIndex: nextLevel, questionIndex: 0, timeLeft: levels[nextLevel]!.seconds, questionElapsed: 0, levelElapsed: 0, locked: false, lastAnswer: undefined }
}

export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
