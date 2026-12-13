# Agent Progress localization

[Русский](LOCALIZATION.md) · [README](README.en.md)

## Interface

Choose **Русский** or **English** in the panel. The existing `storage:own` capability stores `interfaceLanguage` as `ru` or `en`. A missing or invalid value selects Russian. A successful write refreshes open panels and the status bar immediately. The selected work, scan schedule, snapshot, and ledger memory are independent of this preference.

The copy in `src/i18n.ts` covers statuses, relative times, progress, section and column labels, document and terminal actions, and error messages. Names and text from Markdown and Orca are displayed as supplied. Orca registers the panel and command labels from the manifest, where the labels are bilingual.

## Markdown grammar

The parser recognizes both grammars in either interface language. Documents may mix Russian and canonical markers. Existing folder names, date prefixes, IDs, and link conventions apply to both.

### Plan

```markdown
**Spec:** [Design](docs/superpowers/specs/2026-01-01-report-design.md)

### Task 1: Prepare data
### Task 2a: Check the result
```

```markdown
**Спецификация :** [Описание](docs/superpowers/specs/2026-01-01-отчёты-design.md)

## Задача 1 — Подготовить данные
### Задачи 2a: Проверить результат
#### Task 3. Подвести итог
```

Task headings use two to four `#` characters and accept `Task`, `Задача` and `Задачи` case-insensitively. IDs are decimal digits with an optional Latin letter. The parser normalizes the letter to lowercase and keeps the first heading for each ID. The first `**Spec:**` or `**Спецификация:**` line in the first 40 lines supplies the first matching pointer. A single space before the colon is accepted. Spec pointers retain the existing `docs/superpowers/<folder>/<file>.md` form, with optional path prefix and Markdown link or backticks. A spec's intent pointer is still read from its first five lines.

### SDD ledger

Put the plan pointer on the very first line using either header. Hyphen, en dash and em dash are accepted.

```markdown
# Журнал SDD — план: docs/superpowers/plans/2026-01-01-отчёты.md
- Задачи 1+2A: выполняется
Task 1: complete (review clean)
Задача 2a: раунд исправлений 2/5
Task 2a: завершено
```

The canonical header is `# SDD ledger — plan: <path>`. An older journal without a recognized header can still report task states. `Task`, `Tasks`, `Задача` and `Задачи` accept an optional `- ` bullet. IDs may be grouped with `+`, commas, or inclusive numeric ranges of up to 100 IDs.

| Effect | Markers after the colon |
|---|---|
| In progress | `выполняется`, `dispatched`, `implementer`, `implemented`, `review`, `re-review` |
| Fix round | `раунд исправлений N/M`, `fix round N/M` |
| Completed | `завершено`, `complete` |
| Journal entry | `minor`, `parked`, `ruling`, `released`, `note`, `base`, `no named agents to release` |

The parser reads state markers at the start of the text after the colon. Completion is final for a task in the ledger. An unknown marker in a recognized task line is counted and leaves the task state as it was.

### Paths and scope

Use the existing directories `docs/superpowers/{intents,specs,plans}`, `.superpowers/sdd/progress.md`, or `.superpowers/sdd/<work>/progress.md`. Relative pointers are rooted at the workspace containing the source document. The scanner follows eligible Markdown links only within listed local Git worktrees of the same Orca project, with canonical path checks and a 1 MiB per-document limit. Keep canonical directory names, `progress.md`, manifest and protocol IDs, and canonical Markdown markers stable. [Permissions and data flow](docs/security/PERMISSIONS.md)

## Glossary

| English | Русский |
|---|---|
| Agent | Агент |
| Subagent | Субагент |
| Implementer | Исполнитель |
| Team | Команда |
| Task | Задача |
| Run | Запуск |
| Session | Сессия |
| Provider | Поставщик |
| Model | Модель |
| Reasoning level | Уровень рассуждений |
| Agent profile | Профиль агента |
| Workspace | Рабочая область |
| Git worktree | Рабочее дерево Git |
| Agent Progress | Прогресс выполнения |
| Settings | Настройки |

Coverage for both interface languages and mixed documents is in `src/i18n.test.ts`, `src/status-bar.test.ts`, and `src/model/*.test.ts`. SDK panel scenarios live in `src/panel.check.ts`. [Verification procedure](README.en.md#development)
