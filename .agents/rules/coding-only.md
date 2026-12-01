---
trigger: always_on
---

# Engineering & Verification Rules

## Purpose

Rules for reading, analyzing, modifying, and verifying source code cleanly within the repository.

---

## Core Workflow

1. **Read & Trace**: Inspect relevant source files and tests before editing.
2. **Scoped Changes**: Modify only code, configuration, and documentation required by the task. Preserve existing unrelated comments and docstrings.
3. **Mandatory Local Verification**: Always run the project's typecheck, linter, build, and E2E checks after final edits before declaring a task complete:
   - `pnpm typecheck`
   - `pnpm lint`
   - `pnpm build`
   - `pnpm test:e2e` (for affected Playwright flows)
4. **Honest Reporting**: Only claim behavior, paths, or test results directly observed from files read or commands executed.

---

## Prohibited Actions

The agent must not:
- Bypass authentication, tenant isolation, permission checks, or test assertions.
- Perform unauthorized external production actions (deploying to production, sending external emails, or modifying unrelated services without instruction).
- Leave temporary scratch scripts or unused debug logs inside `src/`.
