# AGENTS.md

## Project

Hexlet educational project: a call-booking service.

- `backend/` — Spring Boot, Java 25, Maven, H2.
- `frontend/` — Vite, React 19, TypeScript, Mantine.
- `README.md` — task description.

Versions live in `mise.toml`, `backend/pom.xml` and `frontend/package.json`.

## Commands

Run them from the repository root.

```bash
mise install      # Install the pinned tools
mise run setup    # Install the Git hooks
mise run backend  # Start the backend on http://localhost:8080
mise run frontend # Start the frontend on http://localhost:5173
mise run lint     # Lint the backend and the frontend
mise run test     # Run the backend and frontend tests
mise run check    # Run every gate; this is what CI runs
mise run fix      # Apply safe automatic fixes
```

`mise run check` is the source of truth. Treat a failure as blocking.

## Commit format

Use Conventional Commits, for example `feat: add booking form` or
`fix(api): reject past dates`. When the commit belongs to an issue, put its number in
the scope: `feat(#1): add landing page`. The `commit-msg` hook rejects other messages.

## Repository rules

- Never edit, delete or rename `.github/workflows/hexlet-check.yml`. Hexlet
  runs it automatically, and the repository name must not change.
- Keep exceptions narrow. A jactionlint exception must name the rule, the file
  or `uses` it covers, a reason, and an expiry date.
- Add a check in the same change as the artifact it validates, not before.
- Fix the standard or the code; do not weaken a gate to get a green build.

## Tooling layout

- `mise.toml`/`mise.lock` pin tools and define tasks
- `hk.pkl` defines hooks
- `.github/workflows/quality.yml` runs `mise run check` in CI on every push

## Agent skills

### Issue tracker

Issues and specs live as GitHub issues in `miterial/ai-for-developers-project-386`,
managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See
`docs/agents/domain.md`.
