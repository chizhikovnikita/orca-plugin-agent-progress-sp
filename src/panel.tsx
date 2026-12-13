// Panneau « Agent Progress » : la fiche du projet actif d'abord, puis les autres projets et le repos.
import { EmptyState, Heading, Row, Select, Spinner, Stack, Text, plugin, read, set, type PanelContext } from 'orca'
import { DEFAULT_LANGUAGE, LANGUAGE_OPTIONS, isInterfaceLanguage, messages } from './i18n'
import { AtRest, OtherWork, WorkTable } from './panel/others'
import { Sheet, chosenWorkstream } from './panel/sheet'
import {
  applyInterfaceLanguage, applySnapshot, clockAtom, languageAtom, languageNoticeAtom, noticeAtom,
  retryDelay, saveInterfaceLanguage, snapshotAtom, snapshotRetry, workChoiceAtom,
} from './panel/state'
import type { ProjectView, ProjectWorkstream, Snapshot } from './protocol'

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    plugin.on('progress.changed', applySnapshot),
    plugin.on('progress.interfaceLanguageChanged', applyInterfaceLanguage),
  )

  retryUntilReady(ctx.signal, () => read(snapshotAtom) !== null,
    () => plugin.request('progress.snapshot', undefined, { signal: ctx.signal }),
    applySnapshot, () => set(noticeAtom, 'snapshot'),
  )
  retryUntilReady(ctx.signal, () => read(languageAtom) !== null,
    () => plugin.request('progress.getInterfaceLanguage', undefined, { signal: ctx.signal }),
    applyInterfaceLanguage,
  )

  const refreshClock = () => set(clockAtom, Date.now())
  refreshClock()
  const clock = setInterval(refreshClock, 10_000)
  ctx.signal.addEventListener('abort', () => clearInterval(clock), { once: true })
}

function retryUntilReady<T>(
  signal: AbortSignal,
  ready: () => boolean,
  request: () => Promise<T>,
  apply: (value: T) => void,
  onFailure?: () => void,
): void {
  // Tant qu'aucun instantané n'est arrivé, on relance la demande : un panneau ouvert pendant que le worker
  // attendait l'approbation restait sinon sur « Loading » pour toujours. La relance n'attend pas la fin
  // de la demande précédente (une demande perdue ne répond jamais), et s'arrête dès qu'un instantané est là.
  let timer: ReturnType<typeof setTimeout> | undefined
  const ask = (attempt: number): void => {
    if (signal.aborted || ready()) return
    request()
      .then((first) => {
        // Un `progress.changed` arrivé pendant l'attente est plus récent que cette réponse.
        if (!signal.aborted && !ready()) apply(first)
      })
      .catch(() => {
        // Un panneau fermé annule la demande : ce n'est pas un échec à montrer.
        if (!signal.aborted && !ready()) onFailure?.()
      })
    timer = setTimeout(() => ask(attempt + 1), retryDelay(attempt, snapshotRetry))
  }
  ask(0)
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
}

/** Avec une fiche : le projet et la branche du worktree qui porte le chantier affiché ; sans : le workspace actif. */
function Header({ snapshot, title, card }: { snapshot: Snapshot | null; title: string; card?: { view: ProjectView; shown: ProjectWorkstream } }) {
  const named = card ? { name: card.view.name, branch: card.shown.branch } : (snapshot?.focused ?? null)
  return (
    <Row justify="between" align="center">
      <Heading level={3}>{title}</Heading>
      {named ? (
        <Text muted size="sm" truncate>
          {named.branch ? `${named.name} · ${named.branch}` : named.name}
        </Text>
      ) : null}
    </Row>
  )
}

export default function Panel() {
  const snapshot = read(snapshotAtom)
  const notice = read(noticeAtom)
  const choice = read(workChoiceAtom)
  const language = read(languageAtom) ?? DEFAULT_LANGUAGE
  const languageNotice = read(languageNoticeAtom)
  const copy = messages[language]
  const focusedView = snapshot?.live.find((view) => view.projectKey === snapshot?.focusedProjectKey)
  const others = snapshot?.live.filter((view) => view !== focusedView) ?? []
  const card = focusedView ? { view: focusedView, shown: chosenWorkstream(focusedView, choice) } : undefined

  return (
    <Stack gap="md">
      <Header snapshot={snapshot} title={copy.title} card={card} />
      <Select
        label={copy.language}
        value={language}
        options={LANGUAGE_OPTIONS}
        onChange={(value) => {
          if (isInterfaceLanguage(value)) void saveInterfaceLanguage(value)
        }}
      />
      {languageNotice ? <Text tone="warning" size="sm">{copy.errors.saveLanguage}</Text> : null}
      {notice !== null ? <Text tone="warning" size="sm">{copy.errors[notice]}</Text> : null}
      {snapshot === null && notice === null ? <Spinner label={copy.loading} /> : null}
      {snapshot !== null && !snapshot.anySuperpowers ? (
        <EmptyState
          icon="layers"
          title={copy.emptyTitle}
          description={copy.emptyDescription}
        />
      ) : null}
      {snapshot !== null && focusedView ? <Sheet view={focusedView} localRoots={snapshot.localRoots} choice={choice} copy={copy} /> : null}
      {!focusedView && others.length > 0 ? <WorkTable views={others} label={copy.inProgress} copy={copy} /> : null}
      {focusedView && others.length > 0 ? <OtherWork views={others} copy={copy} /> : null}
      {snapshot !== null && snapshot.resting.length > 0 ? <AtRest resting={snapshot.resting} copy={copy} /> : null}
    </Stack>
  )
}
