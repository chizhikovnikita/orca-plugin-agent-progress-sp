// Les autres projets (table, repliée ou en tête) et les workspaces au repos.
import { Collapsible, List, ListItem, Table, read } from 'orca'
import type { Messages } from '../i18n'
import type { ProjectView, RestingView } from '../protocol'
import { ageText, agentCell, needsYouFirst, stageCell } from './format'
import { clockAtom, openWorkspace } from './state'

/** Une ligne par projet ; l'activer amène Orca sur le workspace de son chantier par défaut. */
export function WorkTable({ views, label, copy }: { views: readonly ProjectView[]; label: string; copy: Messages }) {
  return (
    <Table
      label={label}
      columns={[
        { key: 'project', label: copy.project, width: 'auto', minWidth: 'sm' },
        { key: 'stage', label: copy.stageColumn, width: 'sm' },
        { key: 'agent', label: copy.agent, width: 'sm' },
      ]}
      rows={needsYouFirst(views).map((view) => ({
        key: view.projectKey,
        cells: { project: view.name, stage: stageCell(view.workstreams[0], copy), agent: agentCell(view, copy) },
      }))}
      onRowAction={({ key }) => {
        const view = views.find((item) => item.projectKey === key)
        if (view !== undefined) void openWorkspace(view.workstreams[0].workspaceId)
      }}
    />
  )
}

export function OtherWork({ views, copy }: { views: readonly ProjectView[]; copy: Messages }) {
  const waiting = views.filter((view) => view.needsYou).length
  const description = waiting > 0 ? `${copy.workCount(views.length)} · ${copy.waitingCount(waiting)}` : copy.workCount(views.length)
  return (
    <Collapsible title={copy.otherWork} description={description}>
      <WorkTable views={views} label={copy.otherWork} copy={copy} />
    </Collapsible>
  )
}

export function AtRest({ resting, copy }: { resting: readonly RestingView[]; copy: Messages }) {
  const now = read(clockAtom)
  return (
    <Collapsible title={copy.atRest} description={copy.restingCount(resting.length)}>
      <List label={copy.restingWorkspaces}>
        {resting.map((item) => (
          <ListItem key={item.workspaceId} title={item.name} description={`${item.lastDoc}, ${ageText(item.lastMovedAt, now, copy)}`} icon="folder" />
        ))}
      </List>
    </Collapsible>
  )
}
