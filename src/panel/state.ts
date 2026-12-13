// État du panneau (atomes) et actions vers le worker. Le panneau ne lit que l'instantané.
import { atom, plugin, set } from 'orca'
import { interfaceLanguage, type InterfaceLanguage, type PanelNotice } from '../i18n'
import type { Snapshot } from '../protocol'

/** Le dernier instantané reçu ; null tant que le worker n'a pas répondu. */
export const snapshotAtom = atom<Snapshot | null>(null)
/** Chantier choisi dans le sélecteur `Work`, par projet (clé `projectKey`). */
export const workChoiceAtom = atom<Record<string, string>>({})
/** Dernier échec d'une action ou de la lecture de l'instantané, à montrer à la personne. */
export const noticeAtom = atom<PanelNotice | null>(null)
export const languageAtom = atom<InterfaceLanguage | null>(null)
export const languageNoticeAtom = atom(false)
export const clockAtom = atom(Date.now())

export function applyInterfaceLanguage({ language }: { language: InterfaceLanguage }): void {
  set(languageAtom, interfaceLanguage(language))
  set(languageNoticeAtom, false)
}

export async function saveInterfaceLanguage(language: InterfaceLanguage): Promise<void> {
  set(languageNoticeAtom, false)
  try {
    if ((await plugin.request('progress.setInterfaceLanguage', { language })).saved) return
  } catch {
    // Both failed requests and storage refusals leave the last saved language active.
  }
  set(languageNoticeAtom, true)
}

/** Lance une action du worker ; un refus ou un échec laisse un message au lieu de passer sous silence. */
async function act(call: () => Promise<boolean>, failure: PanelNotice): Promise<void> {
  set(noticeAtom, null)
  try {
    if (!(await call())) set(noticeAtom, failure)
  } catch {
    set(noticeAtom, failure)
  }
}

export const openFile = (workspaceId: string, path: string): Promise<void> =>
  act(async () => (await plugin.request('progress.openFile', { workspaceId, path })).opened, 'openFile')

export const focusTerminal = (terminalId: string): Promise<void> =>
  act(async () => (await plugin.request('progress.focusTerminal', { terminalId })).focused, 'focusTerminal')

export const openWorkspace = (workspaceId: string): Promise<void> =>
  act(async () => (await plugin.request('progress.openWorkspace', { workspaceId })).opened, 'openWorkspace')

/** Applique un instantané et efface l'échec précédent : le message ne doit pas survivre à des données fraîches. */
export function applySnapshot(next: Snapshot): void {
  set(noticeAtom, null)
  set(snapshotAtom, next)
}

/** Rythme des relances du premier instantané : premier délai, plafond (modifiable pour les tests). */
export const snapshotRetry = { firstMs: 2000, maxMs: 10_000 }

/** Délai avant la relance numéro `attempt` (à partir de 0) : il double, plafonné. */
export function retryDelay(attempt: number, timing: { firstMs: number; maxMs: number }): number {
  return Math.min(timing.firstMs * 2 ** attempt, timing.maxMs)
}
