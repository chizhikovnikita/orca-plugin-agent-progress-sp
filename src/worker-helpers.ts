// Fonctions pures du worker : résolution des chemins à ouvrir et lecture de la mémoire stockée.
import type { LedgerMemory } from './model/workstream'
import { isAbsolutePath, isMarkdownPath, normalizePath, relativeToRoot } from './model/paths'

type RootedWorkspace = { id: string; path: string; projectKey: string }

/**
 * Le workspace local qui porte ce chemin, et le chemin relatif à sa racine. Un chemin absolu est cherché dans le
 * workspace demandé puis dans ceux du même projet. Un chemin relatif ne vaut que pour le workspace demandé.
 */
export function resolveOpenTarget(
  rows: readonly RootedWorkspace[],
  workspaceId: string,
  path: string,
): { workspaceId: string; root: string; path: string } | null {
  const requested = rows.find((row) => row.id === workspaceId)
  const normalized = normalizePath(path)
  if (!requested || !normalized || !isMarkdownPath(normalized)) return null
  if (!isAbsolutePath(normalized)) return { workspaceId, root: requested.path, path: normalized }
  // Идентификатор проекта ограничивает переходы только его локальными worktree.
  const siblings = rows.filter((row) => row.id !== workspaceId && row.projectKey === requested.projectKey).sort((a, b) => b.path.length - a.path.length)
  for (const row of [requested, ...siblings]) {
    const relative = relativeToRoot(row.path, normalized)
    if (relative !== null) return { workspaceId: row.id, root: row.path, path: relative }
  }
  return null
}

/** Lit la mémoire stockée ; une valeur qui n'a pas la forme attendue est ignorée plutôt que propagée. */
export function parseMemory(value: unknown): LedgerMemory {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}
  const memory: LedgerMemory = {}
  const finite = (field: unknown): field is number => typeof field === 'number' && Number.isFinite(field)
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'object' || entry === null) continue
    const candidate = entry as Record<string, unknown>
    if (typeof candidate.projectKey !== 'string' || !finite(candidate.total) || !finite(candidate.done) || !finite(candidate.lastSeenAt)) continue
    // `goneAt` présent mais illisible : l'entrée est écartée, sinon un Done s'afficherait sur une date fausse.
    if ('goneAt' in candidate && !finite(candidate.goneAt)) continue
    // `workspaceId` est absent des entrées écrites avant ce champ : c'est permis.
    if ('workspaceId' in candidate && typeof candidate.workspaceId !== 'string') continue
    memory[key] = {
      projectKey: candidate.projectKey,
      total: candidate.total,
      done: candidate.done,
      lastSeenAt: candidate.lastSeenAt,
      ...('goneAt' in candidate ? { goneAt: candidate.goneAt as number } : {}),
      ...('workspaceId' in candidate ? { workspaceId: candidate.workspaceId as string } : {}),
    }
  }
  return memory
}

/** Libellé d'un workspace : le projet quand la ligne en porte un (un checkout principal s'appelle comme sa branche), sinon le nom. */
export function labelOf(row: { name: string; project?: string | null }): string {
  const project = row.project?.trim()
  return project ? project : row.name
}
