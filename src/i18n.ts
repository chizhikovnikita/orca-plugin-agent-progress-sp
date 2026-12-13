import type { Stage, TaskRow } from './model/workstream'
import type { AgentRow } from './protocol'

export type InterfaceLanguage = 'ru' | 'en'
export const DEFAULT_LANGUAGE: InterfaceLanguage = 'ru'
export const LANGUAGE_KEY = 'interfaceLanguage'
export const LANGUAGE_OPTIONS: { value: InterfaceLanguage; label: string }[] = [
  { value: 'ru', label: 'Русский' },
  { value: 'en', label: 'English' },
]

export function isInterfaceLanguage(value: unknown): value is InterfaceLanguage {
  return value === 'ru' || value === 'en'
}

export function interfaceLanguage(value: unknown): InterfaceLanguage {
  return isInterfaceLanguage(value) ? value : DEFAULT_LANGUAGE
}

function englishCount(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

function russianCount(count: number, one: string, few: string, many: string): string {
  const last = count % 10
  const lastTwo = count % 100
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} ${many}`
  if (last === 1) return `${count} ${one}`
  return `${count} ${last >= 2 && last <= 4 ? few : many}`
}

const en = {
  title: 'Agent Progress',
  language: 'Interface language',
  loading: 'Loading',
  emptyTitle: 'No work in progress',
  emptyDescription: 'Add a compatible spec, plan or SDD ledger to a listed workspace to see its progress here.',
  errors: {
    snapshot: 'Could not read the work in progress.',
    openFile: 'Could not open this document.',
    focusTerminal: 'Could not reach this terminal.',
    openWorkspace: 'Could not open this workspace.',
    saveLanguage: 'Could not save the interface language.',
  },
  stage: {
    intent: 'Intent', spec: 'Spec', plan: 'Plan', tasks: 'Tasks', review: 'Review', done: 'Done',
  } satisfies Record<Stage, string>,
  taskStatus: {
    todo: 'Not started', 'in-progress': 'In progress', done: 'Done', fix: 'Fix',
  } satisfies Record<TaskRow['status'], string>,
  document: { intent: 'Intent', spec: 'Spec', plan: 'Plan', ledger: 'Ledger' },
  work: 'Work',
  inProgress: 'Work in progress',
  otherWork: 'Other work in progress',
  atRest: 'At rest',
  restingWorkspaces: 'Workspaces at rest',
  project: 'Project',
  stageColumn: 'Stage',
  agent: 'Agent',
  task: 'Task',
  status: 'Status',
  needsYou: 'Needs you',
  working: 'Working',
  goToTerminal: 'Go to terminal',
  ledgerUpdated: 'ledger updated',
  planNotFound: 'plan not found',
  agentState: {
    working: 'working for', done: 'idle for', waiting: 'needs you for', blocked: 'needs you for',
  } satisfies Record<AgentRow['state'], string>,
  agentLocation: (location: string) => `in ${location}`,
  progress: (done: number, total: number) => `Tasks ${done} of ${total}`,
  taskTable: (label: string) => `Tasks of ${label}`,
  taskCount: (count: number) => englishCount(count, 'task'),
  fixRound: (round: number, max: number) => `Fix ${round}/${max}`,
  barFixRound: (round: number, max: number) => `fix ${round}/${max}`,
  workCount: (count: number) => `${count} in progress`,
  waitingCount: (count: number) => `${count} ${count === 1 ? 'needs' : 'need'} you`,
  restingCount: (count: number) => `${englishCount(count, 'workspace')}, nothing moved in 7 days`,
  unparsedLines: (count: number) => `${englishCount(count, 'line')} not understood`,
  tasksRecorded: (done: number, total: number) => `${done} of ${total} tasks recorded`,
  justNow: 'just now',
  ageMinutes: (count: number) => `${count} min ago`,
  ageHours: (count: number) => `${count} h ago`,
  ageDays: (count: number) => `${englishCount(count, 'day')} ago`,
  underMinute: '< 1 min',
  durationMinutes: (count: number) => `${count} min`,
  durationHours: (count: number) => `${count} h`,
  durationDays: (count: number) => englishCount(count, 'day'),
}

const ru: typeof en = {
  title: 'Прогресс выполнения',
  language: 'Язык интерфейса',
  loading: 'Загрузка',
  emptyTitle: 'Нет активной работы',
  emptyDescription: 'Добавьте совместимую спецификацию, план или журнал SDD в рабочую область из списка Orca, чтобы увидеть прогресс.',
  errors: {
    snapshot: 'Не удалось прочитать данные о ходе работы.',
    openFile: 'Не удалось открыть документ.',
    focusTerminal: 'Не удалось перейти к терминалу.',
    openWorkspace: 'Не удалось открыть рабочую область.',
    saveLanguage: 'Не удалось сохранить язык интерфейса.',
  },
  stage: {
    intent: 'Замысел', spec: 'Спецификация', plan: 'План', tasks: 'Задачи', review: 'Проверка', done: 'Завершено',
  },
  taskStatus: {
    todo: 'Ожидает запуска', 'in-progress': 'Выполняется', done: 'Завершено', fix: 'Исправления',
  },
  document: { intent: 'Замысел', spec: 'Спецификация', plan: 'План', ledger: 'Журнал SDD' },
  work: 'План работы',
  inProgress: 'Активная работа',
  otherWork: 'Работа в других проектах',
  atRest: 'Без активности',
  restingWorkspaces: 'Рабочие области без активности',
  project: 'Проект',
  stageColumn: 'Этап',
  agent: 'Агент',
  task: 'Задача',
  status: 'Статус',
  needsYou: 'Требуется ваше участие',
  working: 'Работает',
  goToTerminal: 'Перейти к терминалу',
  ledgerUpdated: 'журнал обновлён',
  planNotFound: 'план не найден',
  agentState: {
    working: 'работает уже', done: 'бездействует уже', waiting: 'ожидает вашего участия уже', blocked: 'ожидает вашего участия уже',
  },
  agentLocation: (location) => `рабочая область: ${location}`,
  progress: (done, total) => `Выполнено задач: ${done} из ${total}`,
  taskTable: (label) => `Задачи плана «${label}»`,
  taskCount: (count) => russianCount(count, 'задача', 'задачи', 'задач'),
  fixRound: (round, max) => `Раунд исправлений ${round}/${max}`,
  barFixRound: (round, max) => `раунд исправлений ${round}/${max}`,
  workCount: (count) => `Активные проекты: ${count}`,
  waitingCount: (count) => `Ожидают вашего участия: ${count}`,
  restingCount: (count) => `${russianCount(count, 'рабочая область', 'рабочие области', 'рабочих областей')} без изменений 7 дней`,
  unparsedLines: (count) => `Нераспознанные строки: ${count}`,
  tasksRecorded: (done, total) => `В журнале отмечено задач: ${done} из ${total}`,
  justNow: 'только что',
  ageMinutes: (count) => `${count} мин назад`,
  ageHours: (count) => `${count} ч назад`,
  ageDays: (count) => `${russianCount(count, 'день', 'дня', 'дней')} назад`,
  underMinute: 'меньше минуты',
  durationMinutes: (count) => `${count} мин`,
  durationHours: (count) => `${count} ч`,
  durationDays: (count) => russianCount(count, 'день', 'дня', 'дней'),
}

export const messages = { en, ru }
export type Messages = typeof en
export type PanelNotice = keyof Messages['errors']
