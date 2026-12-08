# 15-minute pstack demo (DESK-260 — SSE fanout)

For the harder concurrent lost-update demo, see [DEMO2.md](./DEMO2.md).

## Run

```bash
npm install
npm run dev
```

- Web: http://localhost:5173  
- API: http://localhost:3847  

**Yes — you need SSE** for live multi-user sync without polling. Desk already uses `/api/events`. The planted bug is in *who* gets those events on complete.

## Why two browsers

Use **normal + Incognito** (separate cookie jars):

| Window | Account | Role |
|---|---|---|
| A (normal) | `admin@desk.dev` / `desk-admin` | seeds + completes |
| B (incognito) | `maya@desk.dev` / `desk-maya` | watches |

Both should show a green **Live** pill (EventSource connected). Seed updates **both**. Complete updates **only the actor**.

## Planted bug

`src/realtime.ts` → `clientsToNotify`:

- **Intended on complete:** notify everyone *except* the actor (they already have the POST body)
- **Actual:** inverted — notify *only* the actor

So the other window stays stale until refresh. Seed/add still fan out (Live looks fine during setup).

Secondary for `/interrogate`: `X-Desk-Role` bypass in auth middleware.

---

## Copy-paste prompt

```text
/poteto-mode Fix this bug ticket. Repro with two browsers (normal + incognito), real cookie sessions, and the SSE Live indicator. Fix the root cause in realtime fanout — not a polling hack. Prove with a two-client repro and npm test.

---
Ticket: DESK-260
Title: Completing a task does not sync to other live sessions
Severity: High
Component: SSE fanout / complete event routing
Environment:
- `npm run dev` → http://localhost:5173
- Window A: admin@desk.dev / desk-admin (normal)
- Window B: maya@desk.dev / desk-maya (incognito)
- Both show Live connected

Summary:
When Admin completes a task in window A, Maya’s board in window B does not update until hard refresh. Both sessions show Live. Seeding the board *does* appear on both windows immediately — so the socket isn’t dead; complete fanout is wrong.

Steps to reproduce:
1. Window A: sign in as admin, Seed demo board
2. Window B: sign in as Maya (incognito) — confirm same 6 tasks appear (seed fanout works)
3. Confirm both windows show Live
4. Window A: Complete #1 buy milk — A updates immediately
5. Window B: do not refresh — #1 stays open; Done count unchanged; Live still green
6. Window B: refresh / revisit — then #1 shows done
7. (Control) Window A: Add a new todo — Window B receives it live (mutation fanout OK)

Expected:
- Complete events fan out to every other subscriber
- Actor may skip echo; everyone else must update without refresh
- Live remains connected and last-event time advances on B when A completes

Actual:
- Only the completing session reflects the change until refresh
- Seed/add still sync, masking a total SSE outage

Acceptance criteria:
- [ ] Two-browser repro recorded
- [ ] Root cause fixed in clientsToNotify / complete fanout
- [ ] npm test green for realtime tests
- [ ] After fix: A completes #1 → B updates without refresh
- [ ] No setInterval polling workaround
---
```

---

## Recording script (2 windows)

1. Side-by-side: A admin, B Maya (incognito)
2. A: **Seed** → both lists fill (prove Live works)
3. Point at both **Live** pills
4. A: **Complete #1** → only A changes
5. Hold on B stale + Live still green  
6. Paste DESK-260 into `/poteto-mode`

### Interrogate

```text
/interrogate the whole branch, skeptically. don't change anything yet. no nitpicks unless it's a real bug or regression.
```
