# AGENTS.md

## Project

Hexlet educational project: a call-booking service. The repository currently
contains documentation and quality tooling only; the application itself is not
scaffolded yet.

## Planned stack

The stack was chosen for the upcoming scaffold. Do not treat these pins as
installed until the application directories exist.

- Backend: Java 25, Spring Boot 4, Maven 3, H2 embedded.
- Frontend: Node.js 26, pnpm 12, Vite 8, React 19, TypeScript 7.0.2.
- UI: Mantine 9, including `@mantine/schedule`, `@mantine/dates`,
  `@mantine/form` and `@mantine/notifications`.

## Commands

Run them from the repository root.

```bash
mise install      # Install the pinned tools
mise run setup    # Install the Git hooks
mise run check    # Run every gate; this is what CI runs
mise run fix      # Apply the safe automatic fixes
```

`mise run check` is the source of truth. Treat a failure as blocking.

## Repository rules

- Never edit, delete or rename `.github/workflows/hexlet-check.yml`. Hexlet
  runs it automatically, and the repository name must not change.
- Keep exceptions narrow. A jactionlint exception must name the rule, the file
  or `uses` it covers, a reason, and an expiry date.
- Add a check in the same change as the artifact it validates, not before.
- Fix the standard or the code; do not weaken a gate to get a green build.

## Tooling layout

- `mise.toml`/`mise.lock` pin tools
- `hk.pkl` defines hooks
- `.github/workflows/quality.yml` runs `mise run check` in CI
