export type Question = {
  id: string
  prompt: string
  options: string[]
  answer: number
  explanation: string
  points: number
}

export type Level = {
  id: number
  title: string
  focus: string
  seconds: number
  accent: string
  questions: Question[]
}

type QuestionSeed = [string, string[], number, string]
const makeQuestions = (level: number, points: number, seeds: QuestionSeed[]): Question[] => seeds.map(([prompt, options, answer, explanation], index) => ({ id: `${level}-${index + 1}`, prompt, options, answer, explanation, points }))

// To customize the quiz, edit the prompt, options, answer index (0-3), and explanation in each level below.
export const LEVELS: Level[] = [
  { id: 1, title: 'Word Class Warm-up', focus: 'Vocabulary & Grammar Basics', seconds: 34, accent: '#66e3ff', questions: makeQuestions(1, 100, [
    ['What is the antonym of “massive”?', ['enormous', 'tiny', 'impressive', 'ancient'], 1, 'Tiny is the opposite of massive.'],
    ['_____ he was tired, he continued working.', ['So', 'Despite', 'Because', 'Although'], 3, 'Although is followed by a clause: although he was tired.'],
    ['The driver avoided _____ the motorbike.', ['hits', 'hit', 'to hit', 'hitting'], 3, 'Avoid is followed by a gerund (-ing form).'],
    ['He decided _____ abroad next year.', ['to travel', 'travelling', 'travel', 'travelled'], 0, 'Decide is followed by to + infinitive.'],
    ['If ice gets hot, it _____.', ['melts', 'would melt', 'won’t melt', 'would have melted'], 0, 'The zero conditional describes a general scientific fact.'],
  ]) },
  { id: 2, title: 'Present Tense Control', focus: 'Conditionals & Gerunds', seconds: 34, accent: '#9c8cff', questions: makeQuestions(2, 110, [
    ['I would buy that mobile if I _____ enough money.', ['have', 'had', 'had had', 'will have'], 1, 'The second conditional uses if + past simple: if I had.'],
    ['_____ her support, we wouldn’t have completed the project.', ['Unless', 'Without', 'In case', 'In case of'], 1, 'Without her support means if she had not supported us.'],
    ['A person with strong _____ can recover quickly after difficulties.', ['pressure', 'facility', 'resilience', 'policy'], 2, 'Resilience is the ability to recover from difficulty.'],
    ['_____ a footballer, Salah knew the importance of exercise.', ['Been', 'Having been', 'Being', 'Was'], 2, 'Being + noun introduces a description of the subject.'],
    ['“Being ill, I wasn’t able to go to school.” The word “being” can be replaced by _____.', ['As', 'As I was', 'On', 'Been'], 1, 'As I was ill has the same meaning and includes the subject and verb.'],
  ]) },
  { id: 3, title: 'Relative Clauses', focus: 'Easy Relative Clauses', seconds: 36, accent: '#ffbd6b', questions: makeQuestions(3, 120, [
    ['The girl _____ won the prize is my sister.', ['which', 'who', 'where', 'when'], 1, 'Use who for people.'],
    ['This is the book _____ I bought yesterday.', ['who', 'where', 'which', 'when'], 2, 'Use which for things.'],
    ['That is the school _____ I study.', ['who', 'which', 'where', 'whose'], 2, 'Use where for places.'],
    ['I remember the day _____ we first met.', ['where', 'who', 'when', 'which'], 2, 'Use when for a time or day.'],
    ['The boy _____ father is a doctor lives next door.', ['who', 'which', 'whose', 'where'], 2, 'Whose shows possession.'],
  ]) },
  { id: 4, title: 'Conditionals', focus: 'Easy If Conditionals', seconds: 36, accent: '#6dffbe', questions: makeQuestions(4, 120, [
    ['If you heat water to 100°C, it _____.', ['boils', 'boiled', 'will boil', 'would boil'], 0, 'The zero conditional states a general fact.'],
    ['If it rains tomorrow, we _____ at home.', ['stay', 'stayed', 'will stay', 'would stay'], 2, 'The first conditional uses will in the result clause.'],
    ['If I had more free time, I _____ more books.', ['read', 'will read', 'would read', 'have read'], 2, 'The second conditional uses would + infinitive.'],
    ['If she studies hard, she _____ the test.', ['passes', 'passed', 'will pass', 'would pass'], 2, 'Use will for a likely future result.'],
    ['If I _____ you, I would apologise.', ['am', 'was', 'were', 'will be'], 2, 'The fixed expression is If I were you.'],
  ]) },
  { id: 5, title: 'Grammar Alternatives', focus: 'If Alternatives', seconds: 38, accent: '#ff76b7', questions: makeQuestions(5, 130, [
    ['_____ you hurry, you will miss the bus.', ['If', 'Unless', 'Provided', 'As long'], 1, 'Unless means if not.'],
    ['You can borrow my laptop _____ you return it tonight.', ['provided that', 'unless', 'otherwise', 'if not'], 0, 'Provided that means on the condition that.'],
    ['Take an umbrella; _____, you may get wet.', ['unless', 'otherwise', 'provided', 'if'], 1, 'Otherwise means if not.'],
    ['You may join us _____ you finish your homework first.', ['as long as', 'unless', 'otherwise', 'if not'], 0, 'As long as introduces a condition.'],
    ['Hurry up, _____ we will be late.', ['provided', 'or else', 'unless', 'in case'], 1, 'Or else means otherwise / if not.'],
  ]) },
  { id: 6, title: 'Gerund & Infinitive Lab', focus: 'Medium Gerunds and Infinitives', seconds: 38, accent: '#e8ff72', questions: makeQuestions(6, 140, [
    ['She suggested _____ the meeting until Monday.', ['to postpone', 'postpone', 'postponing', 'postponed'], 2, 'Suggest is followed by a gerund.'],
    ['I remember _____ him at the conference last year.', ['to meet', 'meeting', 'meet', 'met'], 1, 'Remember + gerund refers to a past memory.'],
    ['Please remember _____ the door when you leave.', ['locking', 'lock', 'to lock', 'locked'], 2, 'Remember + infinitive means do not forget a future action.'],
    ['He stopped _____ because the doctor advised him to.', ['smoking', 'to smoke', 'smoke', 'smoked'], 0, 'Stop + gerund means end the activity.'],
    ['We stopped _____ some water on the way.', ['drinking', 'drink', 'to drink', 'drank'], 2, 'Stop + infinitive means pause one action in order to do another.'],
  ]) },
  { id: 7, title: 'Place & Time Grid', focus: 'Medium Prepositions', seconds: 40, accent: '#73a7ff', questions: makeQuestions(7, 140, [
    ['The conference starts _____ Monday _____ 9 a.m.', ['in / at', 'on / at', 'at / on', 'on / in'], 1, 'Use on with days and at with exact times.'],
    ['She has lived _____ London _____ 2020.', ['at / since', 'in / since', 'on / for', 'in / during'], 1, 'Use in with cities and since with a starting point.'],
    ['The keys are _____ the drawer, not _____ the table.', ['on / in', 'at / on', 'in / on', 'under / at'], 2, 'Use in for an enclosed place and on for a surface.'],
    ['We waited _____ the station _____ two hours.', ['at / for', 'in / since', 'on / during', 'at / since'], 0, 'Use at for a point/place and for with a duration.'],
    ['The cat jumped _____ the wall and hid _____ the sofa.', ['over / under', 'through / on', 'at / between', 'in / over'], 0, 'Over means across the top; under means below.'],
  ]) },
  { id: 8, title: 'Conditional Strategy', focus: 'Medium Mixed Conditionals', seconds: 40, accent: '#c18cff', questions: makeQuestions(8, 150, [
    ['If I had listened to your advice, I _____ in this situation now.', ['would not be', 'will not be', 'am not', 'had not been'], 0, 'A past condition has a present result: mixed conditional.'],
    ['_____ you need any help, call me immediately.', ['Unless', 'Should', 'Would', 'Had'], 1, 'Should you need is an inverted formal conditional.'],
    ['Had they left earlier, they _____ the train.', ['will catch', 'would catch', 'would have caught', 'caught'], 2, 'Had + subject + past participle means if they had left.'],
    ['You can use the lab _____ you follow the safety rules.', ['unless', 'provided that', 'otherwise', 'if not'], 1, 'Provided that introduces a required condition.'],
    ['If she _____ more carefully, she would not have made that mistake.', ['checks', 'checked', 'had checked', 'would check'], 2, 'The third conditional uses had + past participle.'],
  ]) },
  { id: 9, title: 'Advanced Grammar Vault', focus: 'Hard Mixed Grammar', seconds: 42, accent: '#ff9673', questions: makeQuestions(9, 170, [
    ['The proposal, _____ had been rejected twice, was finally approved.', ['that', 'what', 'which', 'where'], 2, 'Non-defining relative clauses use which, not that.'],
    ['_____ the warning signs, he continued driving through the storm.', ['Although', 'Despite', 'Because', 'Unless'], 1, 'Despite is followed by a noun phrase or gerund.'],
    ['No sooner _____ the speech than the audience began to leave.', ['he had finished', 'had he finished', 'he finished', 'did he finish'], 1, 'No sooner is followed by inversion: had he finished.'],
    ['She would have succeeded if she _____ the instructions more carefully.', ['followed', 'would follow', 'had followed', 'has followed'], 2, 'Third conditional: if + past perfect.'],
    ['The manager insisted on _____ the contract before signing it.', ['to revise', 'revise', 'revising', 'revised'], 2, 'Insist on is followed by a gerund.'],
  ]) },
  { id: 10, title: 'Level الوحش', focus: 'Impossible Grammar Boss', seconds: 48, accent: '#ffd35c', questions: makeQuestions(10, 200, [
    ['_____ he to resign tomorrow, the entire policy would have to be reconsidered.', ['Were', 'Had', 'Should', 'Would'], 0, 'Were he to resign is a highly formal inverted second conditional.'],
    ['The evidence was so ambiguous that it was impossible to tell _____ had authorised the payment.', ['who', 'whom', 'whose', 'which'], 0, 'Who is the subject of had authorised.'],
    ['_____ the negotiations have failed, the company would now be facing bankruptcy.', ['If', 'Had', 'Were', 'Should'], 3, 'Should the negotiations have failed is a formal inverted conditional expressing a possible past condition.'],
    ['It is essential that every applicant _____ the form before Friday.', ['submits', 'submitted', 'submit', 'will submit'], 2, 'The mandative subjunctive uses the base form after essential that.'],
    ['Rarely _____ such a complex combination of conditional and relative clauses.', ['we encounter', 'do we encounter', 'we do encounter', 'encountered we'], 1, 'Negative adverbial inversion requires do before the subject.'],
  ]) },
]
export const PRIZES = [
  { label: 'Gold Certificate', color: '#ffd35c' },
  { label: 'Extra Bonus Points', color: '#73a7ff' },
  { label: 'English Book', color: '#6dffbe' },
  { label: 'Star Student Badge', color: '#ff76b7' },
  { label: 'Free Practice Session', color: '#c18cff' },
  { label: 'Mystery Prize', color: '#ff9673' },
]

export const TOTAL_QUESTIONS = LEVELS.reduce((sum, level) => sum + level.questions.length, 0)

// Each student gets a deterministic question order based on their registered identity.
// We copy levels/questions so the shared question bank and correct answers never mutate.
export function personalizedLevels(playerName: string, center: string): Level[] {
  const identity = `${playerName.trim().toLowerCase()}|${center.trim().toLowerCase()}`
  let seed = 2166136261
  for (let index = 0; index < identity.length; index += 1) {
    seed ^= identity.charCodeAt(index)
    seed = Math.imul(seed, 16777619)
  }
  const random = (): number => {
    seed += 0x6D2B79F5
    let value = seed
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
  const shuffle = <T>(items: T[]): T[] => {
    const output = [...items]
    for (let index = output.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1))
      ;[output[index], output[swapIndex]] = [output[swapIndex]!, output[index]!]
    }
    return output
  }
  return LEVELS.map(level => ({ ...level, questions: shuffle(level.questions) }))
}
