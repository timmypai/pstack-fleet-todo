# Task Ledger

Static, browser-local to-do list used to validate a Pstack Fleet delivery. Serve the repository with `python3 -m http.server --bind 127.0.0.1` and open port 8000 locally. No accounts, backend, or network storage.

## Verification

Run `npm ci`, `npx playwright install chromium`, then `npm test`. On Linux hosts missing browser libraries, use `npx playwright install --with-deps chromium` where permitted. The test starts its own loopback server. GitHub Actions runs the same browser test on pull requests.

The baseline covers adding, completing, undoing, deleting, keyboard operation, rejecting blank input, and persistence after refresh. Filtering and the remaining-task count are deliberately left to the feature PR.
