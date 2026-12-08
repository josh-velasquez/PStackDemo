# pstack demo — Desk

React + TypeScript + Tailwind client, Express API with cookie auth, RBAC, and **SSE live sync**.

## Demos

| Demo | Ticket | Bug |
|---|---|---|
| [DEMO.md](./DEMO.md) | DESK-260 | Completing a task only notifies the acting SSE subscriber — other live sessions stay stale |
| [DEMO2.md](./DEMO2.md) | DESK-318 | Concurrent completes **lose updates** (last writer wins on the board file) |

```bash
npm install
npm run dev   # web :5173, API :3847
npm test
```

Demo with two browsers: normal (admin) + incognito (Maya).
