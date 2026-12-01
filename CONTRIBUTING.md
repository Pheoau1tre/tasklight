# Contributing to tasklight

tasklight is a local-first task manager. No account, no server, and no remote
task storage. Contributions should keep it that way.

## Before you start

- Open an issue for anything larger than a typo or a one-line fix. It avoids
  duplicate work and lets us agree on the shape of the change.
- Search open and closed issues first.
- Read the [README](README.md) for the user-facing behavior.

## Set up

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173`. Tasks live in the browser's IndexedDB.
Use a normal browser profile so a private window does not hide your data.

## Checks

Run the same checks CI runs before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

All four must pass. Do not weaken or delete a test to make a change pass. If a
test encodes the wrong behavior, explain the change in the pull request.

## What fits the project

- **Local first.** No accounts, remote analytics, telemetry, or task sync.
- **Calm by default.** No confetti, noisy notifications, or streak guilt.
- **Small state.** Tasks and task history stay in IndexedDB. Preferences such as
  the weekly goal may use `localStorage`.
- **Accessible.** Label controls, keep keyboard paths working, and do not remove
  focus styles.
- **No new runtime dependency** unless the platform cannot do the job. Charts
  are plain React and CSS on purpose.

## Analytics rules

Analytics reads two sources:

1. Current tasks for open counts, due dates, priorities, and tags.
2. The append-only event log for completion history, streaks, and on-time rate.

When you change a task state, write the matching event through
`src/lib/events.ts`. Never compute analytics from deleted task records. Keep
`src/lib/analytics.ts` pure so the tests can pin the numbers.

## Code style

- TypeScript strict mode is on. Avoid `any`.
- Match the surrounding Tailwind class order and naming.
- Keep modules focused. Put pure logic in `src/lib`, React state in `src/hooks`,
  and presentation in `src/components`.
- Prefer small functions with clear names over comments that repeat the code.

## Commits and pull requests

Use Conventional Commits, for example:

```text
feat: add local analytics view
fix: keep streak accurate after undo
docs: explain backup history
```

A pull request should answer:

- What problem does this solve?
- How did you verify it?
- Does it change stored data or backup format?
- What did you intentionally leave out?

Open the pull request against `main`. Keep it focused; unrelated refactors make
review slower.

## Data changes

If you change the task or event shape:

- Add a validation guard for imported and stored records.
- Bump the IndexedDB version in `src/lib/db.ts` and migrate safely.
- Keep old backups importable.
- Add tests for the migration or guard.

## Reporting security issues

Do not open a public issue for a security problem. Email the repository owner
through the contact address on their GitHub profile with the details and a
reproduction.
