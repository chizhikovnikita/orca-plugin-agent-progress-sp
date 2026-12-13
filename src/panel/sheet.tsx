// La fiche d'un projet : le chantier affiché (frise, progression, tâches), ses agents, ses documents, son pied.
import { Badge, Button, IconButton, Progress, Row, Select, Stack, Table, Text, read, update } from 'orca'
import type { Messages } from '../i18n'
import type { Workstream } from '../model/workstream'
import type { ProjectAgent, ProjectView, ProjectWorkstream } from '../protocol'
import { ageText, agentName, isUnderAnyRoot, needsUser, stripOf, taskStatus, workstreamNotes } from './format'
import { clockAtom, focusTerminal, openFile, workChoiceAtom } from './state'

const DOCUMENTS = ['intent', 'spec', 'plan', 'ledger'] as const

/** Le chantier affiché : le choix gardé pour ce projet s'il existe encore, sinon le chantier par défaut. */
export function chosenWorkstream(view: ProjectView, choice: Record<string, string>): ProjectWorkstream {
  return view.workstreams.find((item) => item.key === choice[view.projectKey]) ?? view.workstreams[0]
}

function Strip({ workstream, copy }: { workstream: Workstream; copy: Messages }) {
  return (
    <Row gap="xs" wrap>
      {stripOf(workstream, copy).map((step) =>
        step.state === 'current' ? (
          <Badge key={step.stage} tone="accent">
            {step.label}
          </Badge>
        ) : (
          <Text key={step.stage} size="xs" tone={step.state === 'done' ? 'success' : undefined} muted={step.state === 'muted'}>
            {step.state === 'done' ? `✓ ${step.label}` : step.label}
          </Text>
        ),
      )}
    </Row>
  )
}

/** Un agent dont le terminal n'est pas dans le workspace du chantier affiché dit où il se trouve. */
function Agents({ agents, workspaceId, copy }: { agents: readonly ProjectAgent[]; workspaceId: string; copy: Messages }) {
  const now = read(clockAtom)
  return (
    <Stack gap="xs">
      {agents.map((agent, index) => (
        <Row key={agent.terminalId ?? `agent-${index}`} justify="between" align="center">
          <Text size="sm" tone={needsUser(agent) ? 'warning' : undefined}>
            {`${agentName(agent.agent, copy)} ${copy.agentState[agent.state]} ${ageText(agent.since, now, copy, true)}`}
            {agent.workspaceId !== workspaceId ? ` · ${copy.agentLocation(agent.location)}` : null}
          </Text>
          {agent.terminalId !== null ? (
            <IconButton
              icon="terminal"
              label={copy.goToTerminal}
              size="sm"
              variant="ghost"
              onPress={() => void focusTerminal(agent.terminalId as string)}
            />
          ) : null}
        </Row>
      ))}
    </Stack>
  )
}

function Footer({ workstream, copy }: { workstream: Workstream; copy: Messages }) {
  const now = read(clockAtom)
  const lines = [workstream.label]
  if (workstream.ledgerUpdatedAt !== null) lines.push(`${copy.ledgerUpdated} ${ageText(workstream.ledgerUpdatedAt, now, copy)}`)
  if (workstream.unparsedLines > 0) lines.push(copy.unparsedLines(workstream.unparsedLines))
  lines.push(...workstreamNotes(workstream, copy))
  return <Text muted size="xs">{lines.join(' · ')}</Text>
}

export function Sheet({ view, localRoots, choice, copy }: {
  view: ProjectView; localRoots: readonly string[]; choice: Record<string, string>; copy: Messages
}) {
  const workstream = chosenWorkstream(view, choice)
  const documents = DOCUMENTS.flatMap((key) => {
    const path = workstream.docs[key]
    return path !== undefined && isUnderAnyRoot(path, localRoots) ? [{ key, path }] : []
  })
  return (
    <Stack gap="sm">
      {view.workstreams.length > 1 ? (
        <Select
          label={copy.work}
          value={workstream.key}
          options={view.workstreams.map((item) => ({ value: item.key, label: item.label }))}
          onChange={(value) => update(workChoiceAtom, (previous) => ({ ...previous, [view.projectKey]: value }))}
        />
      ) : null}
      <Strip workstream={workstream} copy={copy} />
      {workstream.tasksTotal > 0 ? (
        <Progress
          label={copy.progress(workstream.tasksDone, workstream.tasksTotal)}
          value={Math.round((workstream.tasksDone / workstream.tasksTotal) * 100)}
        />
      ) : null}
      {workstream.tasks.length > 0 ? (
        <Table
          label={copy.taskTable(workstream.label)}
          maxHeight="md"
          columns={[
            { key: 'id', label: '#', width: 'xs' },
            { key: 'title', label: copy.task, width: 'auto' },
            { key: 'status', label: copy.status, width: 'sm' },
          ]}
          rows={workstream.tasks.map((task) => ({ key: task.id, cells: { id: task.id, title: task.title, status: taskStatus(task, copy) } }))}
        />
      ) : null}
      {view.agents.length > 0 ? <Agents agents={view.agents} workspaceId={workstream.workspaceId} copy={copy} /> : null}
      {documents.length > 0 ? (
        <Row gap="xs" wrap>
          {documents.map((doc) => (
            <Button key={doc.key} size="xs" variant="outline" icon="file-text" onPress={() => void openFile(workstream.workspaceId, doc.path)}>
              {copy.document[doc.key]}
            </Button>
          ))}
        </Row>
      ) : null}
      <Footer workstream={workstream} copy={copy} />
    </Stack>
  )
}
