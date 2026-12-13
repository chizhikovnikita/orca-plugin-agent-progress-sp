// Pure panel formatting and document-button path checks.
import { messages, type Messages } from '../i18n'
import { isMarkdownPath, relativeToRoot } from '../model/paths'
import type { Stage, TaskRow, Workstream } from '../model/workstream'
import type { AgentRow, ProjectView } from '../protocol'

const STAGES: readonly Stage[] = ['intent', 'spec', 'plan', 'tasks', 'review', 'done']

export type StripStep = { stage: Stage; label: string; state: 'current' | 'done' | 'muted' }

/** La frise d'un chantier : l'étape courante, les passées cochées, les sautées et les à venir atténuées. */
export function stripOf(workstream: Workstream, copy: Messages): StripStep[] {
  const currentIndex = STAGES.indexOf(workstream.stage)
  const steps: StripStep[] = []
  STAGES.forEach((stage, index) => {
    if (stage === 'intent' && !workstream.hasIntent) return
    let state: StripStep['state'] = 'muted'
    if (index === currentIndex) state = 'current'
    else if (index < currentIndex && !workstream.skippedStages.includes(stage)) state = 'done'
    steps.push({ stage, label: copy.stage[stage], state })
  })
  return steps
}

export function taskStatus(task: TaskRow, copy: Messages): string {
  if (task.status === 'fix' && task.fix) return copy.fixRound(task.fix.round, task.fix.max)
  return copy.taskStatus[task.status]
}

/** Colonne Stage du tableau des autres chantiers : `Task k/N` à l'étape Tasks, sinon le nom de l'étape. */
export function stageCell(workstream: Workstream, copy: Messages): string {
  if (workstream.stage !== 'tasks' || workstream.tasksTotal === 0) return copy.stage[workstream.stage]
  // Tâche courante : la première qui n'est pas Done, comptée à partir de 1 (comme la barre d'état).
  const index = workstream.tasks.findIndex((task) => task.status !== 'done')
  return `${copy.task} ${index === -1 ? workstream.tasksTotal : index + 1}/${workstream.tasksTotal}`
}

export function agentCell(view: ProjectView, copy: Messages): string {
  if (view.needsYou) return `● ${copy.needsYou}`
  return view.agents.some((agent) => agent.state === 'working') ? copy.working : ''
}

/** `claude` -> `Claude`, `null` -> `Agent`. */
export function agentName(agent: string | null, copy: Messages): string {
  if (agent === null || agent === '') return copy.agent
  return agent.charAt(0).toUpperCase() + agent.slice(1)
}

export const needsUser = (agent: AgentRow): boolean => agent.state === 'blocked' || agent.state === 'waiting'

/** Ceux qui attendent l'utilisateur d'abord, l'ordre d'origine ensuite (tri stable). */
export const needsYouFirst = (views: readonly ProjectView[]): ProjectView[] =>
  [...views].sort((a, b) => Number(b.needsYou) - Number(a.needsYou))

// Кнопки панели и воркер одинаково трактуют разделители Windows и границы рабочего дерева.
export function isUnderAnyRoot(path: string, roots: readonly string[]): boolean {
  return isMarkdownPath(path) && roots.some((root) => relativeToRoot(root, path) !== null)
}

/** Translate the model's existing notes at render time, retaining the snapshot contract. */
export function workstreamNotes(workstream: Pick<Workstream, 'tasksDone' | 'tasksTotal' | 'notes'>, copy: Messages): string[] {
  const { tasksDone, tasksTotal } = workstream
  return workstream.notes.map((note) => {
    if (note === messages.en.planNotFound) return copy.planNotFound
    if (note === messages.en.tasksRecorded(tasksDone, tasksTotal)) return copy.tasksRecorded(tasksDone, tasksTotal)
    return note
  })
}

export function ageText(at: number, now: number, copy: Messages, duration = false): string {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000)
  if (minutes < 1) return duration ? copy.underMinute : copy.justNow
  if (minutes < 60) return duration ? copy.durationMinutes(minutes) : copy.ageMinutes(minutes)
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return duration ? copy.durationHours(hours) : copy.ageHours(hours)
  const days = Math.floor(hours / 24)
  return duration ? copy.durationDays(days) : copy.ageDays(days)
}
