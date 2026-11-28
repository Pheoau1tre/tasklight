# tasklight

A fast, local-first to-do list. No account, no server, no network round trips:
tasks are stored in IndexedDB in your browser and every action renders
instantly.

## Features

- Create, edit, complete, and delete tasks with optimistic UI
- Priorities (low / medium / high), due dates, and tags
- List and month-calendar views with a sidebar for views, tags, and counts
- Add a task from a day's `+` button (date prefilled) and edit it in place
- Calendar tasks are priority-edged cards with an inline done toggle
- Task bio notes with a one-click bullet-list toggle and live preview
- 50 preset task icons for at-a-glance differentiation
- Per-task comments, available when a task is opened for editing
- Priority-first ordering: high, then medium, then low; due date breaks ties
- Repeating tasks (daily / weekly / monthly): completing one rolls it to its
  next due date instead of duplicating it
- Search, status filters, and tag filters
- Command palette and keyboard-first workflow
- Undo for deletes and bulk clearing
- Accessible native dialogs, labelled controls, and visible focus states

## Shortcuts

| Key | Action |
| --- | --- |
| `N` | Focus the composer in list view; open a dated task dialog in calendar view |
| `/` | Focus search |
| `Cmd/Ctrl + K` | Open the command palette |
| `Esc` | Close a dialog or the palette |
| `Enter` | Add a task / run the highlighted command |

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, IndexedDB. No
backend, no auth, no state library. Recurrence and filtering logic is pure and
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

Tasks live in the `tasklight` IndexedDB database, object store `tasks`. Clearing
site data removes them; there is no sync or export yet.
