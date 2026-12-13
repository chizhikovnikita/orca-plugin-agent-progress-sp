// Texte de l'élément de barre d'état : le chantier par défaut du projet du workspace actif.
import { DEFAULT_LANGUAGE, messages, type InterfaceLanguage, type Messages } from './i18n'
import type { Workstream } from './model/workstream'
import type { Snapshot } from './protocol'

export type StatusBarState =
  | { visible: false }
  | { visible: true; text: string; tone: 'neutral' | 'warning'; tooltip: string }

function textOf(workstream: Workstream, copy: Messages): string {
  switch (workstream.stage) {
    case 'plan':
      return `${copy.stage.plan} · ${copy.taskCount(workstream.tasksTotal)}`
    case 'tasks': {
      // Tâche courante : la première qui n'est pas Done, comptée à partir de 1.
      const index = workstream.tasks.findIndex((task) => task.status !== 'done')
      const task = index === -1 ? undefined : workstream.tasks[index]
      const current = index === -1 ? workstream.tasksTotal : index + 1
      const fix = task?.status === 'fix' && task.fix ? ` · ${copy.barFixRound(task.fix.round, task.fix.max)}` : ''
      return `${copy.stage.tasks} ${current}/${workstream.tasksTotal}${fix}`
    }
    default:
      return copy.stage[workstream.stage]
  }
}

export function statusBarFor(snapshot: Snapshot, language: InterfaceLanguage = DEFAULT_LANGUAGE): StatusBarState {
  const view = snapshot.live.find((candidate) => candidate.projectKey === snapshot.focusedProjectKey)
  if (!view || view.workstreams.length === 0) return { visible: false }
  // Le premier chantier du projet est le chantier par défaut (`byDefaultOrder`).
  const first = view.workstreams[0]
  return {
    visible: true,
    text: textOf(first, messages[language]),
    tone: view.needsYou ? 'warning' : 'neutral',
    tooltip: `${view.name} · ${first.label}`,
  }
}
