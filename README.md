# pstack demo — Desk

React + TypeScript + Tailwind client, Express API with cookie auth, RBAC, and **SSE live sync**.

Hero bug (**DESK-260**): completing a task only notifies the acting SSE subscriber — other live sessions stay stale. Seed still fans out, so Live looks healthy. See [DEMO.md](./DEMO.md).

```bash
npm install
npm run dev   # web :5173, API :3847
npm test
```

Demo with two browsers: normal (admin) + incognito (Maya).
