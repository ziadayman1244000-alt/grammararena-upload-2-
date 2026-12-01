import { describe, expect, it } from 'vitest'
import { LEVELS, personalizedLevels } from '../src/game/content'
import { answerQuiz, createQuizRun } from '../src/game/quiz'

describe('personalized question order', () => {
  it('keeps each correct answer attached to its question after shuffling', () => {
    const original = new Map(LEVELS.flatMap(level => level.questions.map(question => [question.id, question.answer] as const)))
    const firstOrder = personalizedLevels('Student One', 'Center A')
    const secondOrder = personalizedLevels('Student Two', 'Center B')

    expect(firstOrder.flatMap(level => level.questions.map(question => question.id))).not.toEqual(
      secondOrder.flatMap(level => level.questions.map(question => question.id)),
    )

    for (const levels of [firstOrder, secondOrder]) {
      for (const level of levels) {
        for (const question of level.questions) {
          expect(question.answer).toBe(original.get(question.id))
          const run = createQuizRun('Student', 'Center', levels, 50)
          const result = answerQuiz({ ...run, levelIndex: levels.indexOf(level), questionIndex: level.questions.indexOf(question) }, question.answer, levels)
          expect(result.result.correct).toBe(true)
          expect(result.result.correctIndex).toBe(question.answer)
        }
      }
    }
  })
})
