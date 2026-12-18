# Task Ledger

Static, browser-local to-do list used to validate a Pstack Fleet delivery. Serve the repository with `python3 -m http.server --bind 127.0.0.1` and open port 8000 locally. No accounts, backend, or network storage.

## Verification

Run `npm ci`, `npx playwright install chromium`, then `npm test`. On Linux hosts missing browser libraries, use `npx playwright install --with-deps chromium` where permitted. The test starts its own loopback server. GitHub Actions runs the same browser test on pull requests.

The Playwright tests in `tests/todo.spec.js` check the following behavior:

- You can add and complete tasks with the keyboard, reopen tasks, and delete them. Blank input triggers an error. Task changes persist after reload.
- **All**, **Active**, and **Completed** filter the list. The remaining count includes all active tasks, even in the **Completed** view. Reloading restores **All**.
- **Clear completed** removes completed tasks and keeps active tasks after reload. The button is disabled when no tasks are complete.
- You can set, edit, and clear a due date on an existing active task. Each change persists after reload.
- Only active tasks due before today show **Overdue**. The label updates at local midnight without moving focus. Completing an overdue task hides the label but keeps the date. Reopening the task restores the label. Clearing the date removes it.
