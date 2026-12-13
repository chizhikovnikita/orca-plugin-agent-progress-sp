import { assert, test } from 'orca/testing'
import { interfaceLanguage, isInterfaceLanguage, LANGUAGE_OPTIONS, messages } from './i18n'
import type { TaskRow, Workstream } from './model/workstream'
import { parsePlanTasks } from './model/docs'
import { parseLedger } from './model/ledger'
import { ageText, agentName, taskStatus, workstreamNotes } from './panel/format'

test('only ru and en are stored language values; missing and invalid preferences use Russian', () => {
  for (const value of [undefined, null, '', 'RU', 'ru-RU', 'fr', { language: 'en' }]) {
    assert.equal(isInterfaceLanguage(value), false)
    assert.equal(interfaceLanguage(value), 'ru')
  }
  for (const { value } of LANGUAGE_OPTIONS) assert.equal(interfaceLanguage(value), value)
  assert.deepEqual(LANGUAGE_OPTIONS.map((option) => option.label), ['Русский', 'English'])
})

test('formats every task state, plural forms and elapsed time in both interface languages', () => {
  const tasks: TaskRow[] = [
    { id: '1', title: 'Отчёты', status: 'todo' },
    { id: '2', title: 'Отчёты', status: 'in-progress' },
    { id: '3', title: 'Отчёты', status: 'done' },
    { id: '4', title: 'Отчёты', status: 'fix', fix: { round: 2, max: 5 } },
    { id: '5', title: 'Отчёты', status: 'fix' },
  ]
  const day = 86_400_000
  for (const [language, statuses, counts, ages, durations, fallbackAgent] of [
    ['ru', ['Ожидает запуска', 'Выполняется', 'Завершено', 'Раунд исправлений 2/5', 'Исправления'],
      ['1 задача', '2 задачи', '5 задач', '11 задач', '21 задача', '24 задачи'],
      ['только что', '1 мин назад', '1 ч назад', '2 дня назад'], ['меньше минуты', '1 мин', '1 ч', '2 дня'], 'Агент'],
    ['en', ['Not started', 'In progress', 'Done', 'Fix 2/5', 'Fix'],
      ['1 task', '2 tasks', '5 tasks', '11 tasks', '21 tasks', '24 tasks'],
      ['just now', '1 min ago', '1 h ago', '2 days ago'], ['< 1 min', '1 min', '1 h', '2 days'], 'Agent'],
  ] as const) {
    const copy = messages[language]
    assert.deepEqual(tasks.map((task) => taskStatus(task, copy)), statuses)
    assert.deepEqual([1, 2, 5, 11, 21, 24].map(copy.taskCount), counts)
    const elapsed = [0, 60_000, 3_600_000, 2 * day]
    assert.deepEqual(elapsed.map((ms) => ageText(day, day + ms, copy)), ages)
    assert.deepEqual(elapsed.map((ms) => ageText(day, day + ms, copy, true)), durations)
    assert.equal(agentName(null, copy), fallbackAgent)
    assert.equal(agentName('codex', copy), 'Codex')
  }
})

test('translates generated notes while keeping their snapshot representation', () => {
  const work = {
    tasksDone: 2, tasksTotal: 3, notes: ['plan not found', '2 of 3 tasks recorded', 'Произвольный текст'],
  } satisfies Pick<Workstream, 'tasksDone' | 'tasksTotal' | 'notes'>
  assert.deepEqual(workstreamNotes(work, messages.en), work.notes)
  assert.deepEqual(workstreamNotes(work, messages.ru), [
    'план не найден', 'В журнале отмечено задач: 2 из 3', 'Произвольный текст',
  ])
})

test('English and Russian Markdown produce equivalent task presentation in each panel language', () => {
  const fixtures = [
    { plan: '### Task 1: Подготовка\n### Task 2: Отчёт', log: 'Task 1: complete\nTask 2: fix round 2/5' },
    { plan: '### Задача 1: Подготовка\n### Задача 2: Отчёт', log: 'Задача 1: завершено\nЗадача 2: раунд исправлений 2/5' },
  ]
  for (const [locale, expected] of [
    ['en', ['Done', 'Fix 2/5']],
    ['ru', ['Завершено', 'Раунд исправлений 2/5']],
  ] as const) {
    for (const document of fixtures) {
      const ledger = parseLedger(document.log)
      const rows = parsePlanTasks(document.plan).map((task): TaskRow => {
        const entry = ledger.tasks[task.id]
        return entry?.kind === 'fix' ? { ...task, status: 'fix', fix: { round: entry.round, max: entry.max } }
          : { ...task, status: entry?.kind === 'done' ? 'done' : 'todo' }
      })
      assert.deepEqual(rows.map((task) => taskStatus(task, messages[locale])), expected)
      assert.deepEqual(rows.map((task) => task.title), ['Подготовка', 'Отчёт'])
    }
  }
})
