# Agent Progress repository instructions

- Keep changes in this repository and in the Agent Progress plugin. Support the existing Markdown conventions using local fixtures. Treat Superpowers as one possible producer of compatible files.
- Use the glossary in [LOCALIZATION.md](LOCALIZATION.md) and [LOCALIZATION.en.md](LOCALIZATION.en.md). Update both languages together, including error text and accessible labels. Keep project names, path strings, task titles, protocol IDs, and canonical Markdown markers stable.
- Store the interface preference under the existing `storage:own` key `interfaceLanguage`. Keep preference changes independent of scans, snapshots, and ledger memory.
- Keep Markdown reads and editor requests constrained to listed local worktrees and the project boundary. Retain the canonical path checks and file size limit. Verify changes with synthetic data. Keep credentials, Orca profiles, and real workspace data out of development and tests.
- Run `node scripts/test-pure.mjs`, `node scripts/audit-ledgers.ts src/fixtures/ledgers`, and `git diff --check` for local verification. Run Orca SDK validation, trusted-worker tests, panel checks, and installation in the isolated VM described in [SECURE_INSTALLATION.md](docs/security/SECURE_INSTALLATION.md).
- Preserve legal notices, authorship, and the historical audit reports. Update current security documentation when the data flow changes. Regenerate `docs/security/SHA256SUMS` and the SBOM only after independent review of the proposed release inputs. [SECURE_MAINTENANCE.md](docs/security/SECURE_MAINTENANCE.md)
