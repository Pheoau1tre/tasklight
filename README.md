# tasklight

A fast, local-first to-do list. No account, no server, no network round trips:
tasks are stored in IndexedDB in your browser and every action renders
instantly.

## Features

- Create, edit, complete, and delete tasks with optimistic UI
- Priorities (low / medium / high), due dates, and tags
- Date groups in list view: Overdue, Today, Tomorrow, Upcoming, No date, Completed
- Priority-first ordering inside each group
- Month calendar that expands rows to fit every task, with a per-day panel and hover-only quick add
- Task sheet with autosave, inline metadata, bio notes, and a Comments tab
- Delete from the task sheet with an in-place warning
- Tag lists show five or six entries with a Show all control
- Repeating tasks (daily / weekly / monthly): completing one rolls it to its
  next due date instead of duplicating it
- Search, status filters, multi-select tag filters, and a command palette
- Multiple tags use AND matching; impossible combinations show an empty state
- JSON export and import with an undoable replace flow
- Saved-state indicator, PWA manifest, app icons, and an OG share card
- Undo for deletes, bulk clearing, and imports
- Accessible native dialogs, labelled controls, and visible focus states

## Shortcuts

| Key | Action |
| --- | --- |
| `N` | Focus the composer in list view; open a dated task sheet in calendar view |
| `/` | Focus search |
| `Cmd/Ctrl + K` | Open the command palette |
| `Esc` | Close a dialog or the palette |
| `Enter` | Add a task / run the highlighted command |

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Manrope Variable, IndexedDB. No
backend, no auth, no state library. Recurrence and grouping logic is pure and
unit-tested.

Due dates are local calendar dates (`YYYY-MM-DD`), so a task does not shift
across time zones. Monthly repeats stay anchored to the original day of month
and clamp to the last valid day (Jan 31 → Feb 28).

## Scripts

```bash
npm install
npm run dev        # local dev server
npm run build      # typecheck + production build
npm test           # unit tests (date math, filtering, sorting)
npm run lint       # oxlint
npm run typecheck  # tsc -b
```

## Data

Tasks live in the `tasklight` IndexedDB database, object store `tasks`.
Export a JSON backup from Settings before clearing site data. There is no
account or sync.
