# 15-minute pstack demo

## Run

```bash
npm install
npm run dev
```

- Web (React + Tailwind): http://localhost:5173  
- API (Node/Express): http://localhost:3847  

## Planted bugs

1. **Hero** — `completeTodo` / `deleteTodo` treat ids as **0-based array indexes**
2. **Second** — `isOverdue` treats **due today** as overdue (`<=` instead of `<`)

---

## Copy-paste prompt (bug ticket)

Paste this into a new Agent chat (prefer Option+Enter on `/poteto-mode` so it stays as a Custom Mode):

```text
/poteto-mode Fix this bug ticket against the Desk app in this repo (React + TypeScript + Tailwind client under client/, Node/Express API under src/server.ts, shared domain in src/todos.ts + src/query.ts). Repro on the real UI and API first. Fix the root cause. Prove it with the UI, curl if useful, and `npm test`. Don't stop at a green build.

---
Ticket: DESK-184
Title: Completing a task marks the wrong row
Severity: High
Component: Task completion (API + shared domain)
Environment:
- macOS, Node 22+
- `npm run dev` → web http://localhost:5173 , API http://localhost:3847
- Seeded demo board (6 tasks)

Summary:
From the Desk board, clicking Complete on task #1 ("buy milk") marks a different task complete instead. Summary counts and SSE refresh make the wrong row flash. This is customer-visible and blocks the demo.

Steps to reproduce:
1. From repo root, run `npm run dev` and open http://localhost:5173
2. Click "Seed demo board"
3. Confirm the board shows #1 buy milk, #2 walk dog, #3 write slides (plus Ops/Personal rows)
4. Optionally filter to project "Personal" so #1 and #2 are easy to see
5. Click Complete on #1 buy milk
6. Observe which row is marked done and read the status line under the filters
7. (Related) Click Delete on #1 and note whether the removed row is the one labeled #1
8. (Related) Check the Overdue summary / Overdue filter for tasks whose due date is today

Expected:
- Completing #1 marks only #1 done
- Status indicates Completed #1
- Delete #1 removes only the todo with id 1
- Tasks due today are NOT overdue; only due date < today

Actual:
- Completing #1 marks #2 walk dog done; status: "Asked for #1, marked #2 instead"
- Delete by id appears to target by list index, not Todo.id
- Overdue count includes tasks due today

Acceptance criteria:
- [ ] Repro captured with UI evidence (and/or API: POST /api/seed then POST /api/todos/1/done)
- [ ] Root cause fixed in shared domain (not a UI-only workaround)
- [ ] Same class of bug on delete addressed if present
- [ ] `npm test` passes for complete/delete/overdue expectations
- [ ] After Seed, Complete #1 in the React UI marks buy milk only
---
```

---

## Minute-by-minute

| Time | Move |
|---|---|
| 0–1 | Frame pstack; show `npm run dev` / React board |
| 1–2.5 | Seed → Complete #1 → wrong row |
| 2.5–9 | Paste ticket above with `/poteto-mode` |
| 9–13 | `/interrogate` the branch (overdue / delete leftovers) |
| 13–15 | Show fixed UI + tests |

### Interrogate follow-up

```text
/interrogate the whole branch, skeptically. don't change anything yet. no nitpicks unless it's a real bug or regression.
```
