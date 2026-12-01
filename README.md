# tasklight

[![CI](https://github.com/Pheoau1tre/tasklight/actions/workflows/ci.yml/badge.svg)](https://github.com/Pheoau1tre/tasklight/actions/workflows/ci.yml)

![tasklight task list and calendar](public/og.png)

A calm, local-first task manager. No account, no server, no subscription:
everything you add stays in your browser.

## What you can do

- Add tasks with priorities, due dates, tags, and repeating schedules
- See work grouped into Overdue, Today, Tomorrow, Upcoming, No date, and Completed
- Filter by several tags at once; tasks must match all selected tags
- Use the month calendar, open a day to see everything scheduled, and add tasks there
- Track your rhythm on the Analytics view: streaks, weekly goal, momentum, heatmap,
  on-time rate, tag spread, weekday patterns, and achievements
- Write a longer bio for a task and keep notes in its Comments tab
- Delete tasks with a confirmation step and undo a delete from the toast
- Back up tasks **and their completion history** to a JSON file and restore it later
- Use the keyboard for fast entry: `N`, `/`, `A`, and `Cmd/Ctrl + K`

## Install on your computer

tasklight is a web app that runs locally. You do not need an account or a
server, but you do need Node.js and a terminal for the first launch.

### 1. Install Node.js

Download and install the **LTS** version of Node.js from
[nodejs.org](https://nodejs.org). Choose the installer for your operating
system and accept the defaults.

To check it worked, open a terminal and run:

```bash
node --version
```

You should see a version number such as `v22.12.0`.

### 2. Get tasklight

**Option A — download a ZIP (no Git required)**

1. Download
   [tasklight-main.zip](https://github.com/Pheoau1tre/tasklight/archive/refs/heads/main.zip).
2. Extract the ZIP.
3. Open a terminal in the extracted `tasklight-main` folder.

On Windows, open **Terminal** or **PowerShell**, then run:

```powershell
cd "$HOME\Downloads\tasklight-main"
```

On macOS, open **Terminal**, then run:

```bash
cd ~/Downloads/tasklight-main
```

Adjust the folder path if you extracted it somewhere else.

**Option B — clone with Git**

```bash
git clone https://github.com/Pheoau1tre/tasklight.git
cd tasklight
```

### 3. Start tasklight

In the tasklight folder, run:

```bash
npm install
npm run dev
```

The first command downloads the app's dependencies and can take a minute. The
second command starts the app and prints a local address, normally:

```text
http://localhost:5173
```

Open that address in your browser.

### 4. Keep it running

Leave the terminal window open while you use tasklight. Closing the terminal,
or pressing `Ctrl + C` in it, stops the app.

To start it again later, open a terminal in the tasklight folder and run:

```bash
npm run dev
```

`npm install` only needs to be run again after updating the app.

## Your data and backups

tasklight stores tasks in your browser using IndexedDB. The data does not leave
your device.

- It is available in the same browser and browser profile.
- It is not synced to another device or browser.
- Clearing site data, resetting the browser, or using a temporary/private
  window can remove it.
- Open **Settings → Export backup** to save a JSON copy. The file includes tasks
  and their local completion history, so analytics survives a restore.
- **Settings → Import backup** restores a copy. Importing replaces the current
  tasks and history, asks for confirmation, and offers an undo toast. Older
  task-only backups still import; their history is rebuilt from completed tasks.

Back up before clearing browser data or moving to another computer.

## How to use it

### Add and organize tasks

Type a task in the box at the top and press **Add**. Use the row below it to set
priority, due date, repeating schedule, and tags.

Click **Bio** to add a longer description. Tags are comma-separated
(`work, urgent`). A repeating task needs a due date; completing it moves the
task to its next occurrence instead of creating duplicates.

### Filter tasks

Click a tag in the sidebar, or several tags, to narrow the list. Multiple tags
use **AND** matching: a task must contain every selected tag. If no task has
that exact combination, the list shows an empty state instead of unrelated
tasks.

Use **Clear** in the sidebar or **Clear tags** on mobile to reset tag filters.

### Read your analytics

Open **Analytics** in the sidebar, from the command palette, or press `A`.
Everything is computed on your device from the local task list and a small
completion history.

- **Streak** counts consecutive days with at least one completion.
- **Weekly goal** is a soft target. Use `−` and `+` on the goal card; the
  preference stays in this browser.
- **Momentum** combines weekly progress, streak length, on-time rate, and
  overdue work. It is a nudge, not a grade.
- **Completion heatmap** shows the last five weeks, darker for busier days.
- **On-time rate** compares completion day with the task's due date.
- **Achievements** unlock from real progress: first completion, 10 and 50 done,
  3-day and 7-day streaks, the weekly goal, an empty list, five dated tasks, and
  five tags.
- **Today's focus** lists up to three urgent tasks. Complete them directly from
  the page or open one to edit it.

The event log is append-only, so clearing completed tasks does not erase your
history. Exports include the history, and imports restore it when present.

### Reset analytics without losing work

Late work still counts. The analytics page is a snapshot, not a verdict, so
**History** offers calm ways to change the window:

- **Start fresh today** hides earlier days from the dashboard. Tasks and raw
  history stay untouched, and **Show full history** brings everything back.
- **Rebuild from tasks** recomputes history from the tasks you still have. Use it
  if numbers look wrong. It drops history for deleted tasks and repeated
  completions.
- **Rest day** keeps your streak alive for today without counting a completion.
  It does not hide late work or change any task.

Starting fresh resets the current streak, charts, and on-time window. Your best
streak, this week's progress, and earned achievements stay, because you already
earned them. No reset action deletes your tasks. Starting fresh and rest days are
reversible.

### Use the calendar

Click a day number or empty part of a day to open its day panel. The panel lets
you add a task for that date, complete tasks, or open a task for editing.

Hover over a day to reveal its quick-add `+` button. The calendar expands its
rows when a day has more tasks, so every scheduled task remains visible.

### Edit, comment, and delete

Click any task to open its task sheet. Changes save automatically.

- **Comments** is a separate tab in the task sheet.
- **Delete** is at the bottom-left, away from **Done**. It asks for confirmation
  before deleting; you can undo the delete from the toast for a few seconds.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `N` | New task in list view; new dated task in calendar view |
| `/` | Focus search |
| `A` | Open analytics |
| `Cmd/Ctrl + K` | Open the command palette |
| `Esc` | Close the task sheet, day panel, settings, or palette |
| `Enter` | Add a task or run the highlighted command |

## If something goes wrong

**`npm: command not found`**

Node.js is not installed, or the terminal needs to be restarted after
installing it. Install Node.js from [nodejs.org](https://nodejs.org) and reopen
the terminal.

**The address does not open**

Make sure the terminal still shows the tasklight process running. Check the
address it printed; Vite uses `http://localhost:5173` unless that port is busy.
If it uses another port, open that address instead.

**Tasks disappeared**

Check that you are using the same browser and profile. If site data was cleared,
use **Settings → Import backup** with your latest export.

**The browser offers no install prompt**

tasklight includes a web app manifest and app icons, but browsers differ in when
they offer installation. Opening the local address in a normal browser tab is
the supported way to use the app.

## Development

```bash
npm install
npm run dev       # local app
npm run typecheck # TypeScript
npm run lint      # oxlint
npm run test      # vitest
npm run build     # production build
```

CI runs the same four checks on every push and pull request to `main`. See
[CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Privacy

tasklight has no accounts, remote analytics, telemetry, or remote task storage.
The Analytics view is computed locally from your own data. Everything runs in
your browser, and backups are files you control.
