# Demo 2 — lost update under concurrent edits (DESK-318)

Companion to [DEMO.md](./DEMO.md) (SSE fanout). This one is a **classic multi-user CRUD race**, not a wrong filter.

## Run

```bash
npm install
npm run dev
```

- Web: http://localhost:5173  
- API: http://localhost:3847  

Default plant widens the read→write gap by **300ms** (`DESK_RACE_MS`). Set `DESK_RACE_MS=0` only if you need to hide the race while working on something else.

## What the bug does

Board mutates are **read → modify → write** on `.todos.json` with **no lock / queue / version check**.

When two completes (or complete + add, etc.) overlap:

1. Window A loads snapshot S  
2. Window B loads the same snapshot S  
3. A marks task #1 done, saves  
4. B marks task #2 done from the *old* snapshot, saves  

B’s write **clobbers** A. Task #1 flips back to open. Done count jumps backwards. Live can still look green — the *losing* write’s broadcast is what everyone last received. Refresh often still shows the lost state because the file itself is wrong.

## Why it’s hard

| Trap | Why it misleads |
|---|---|
| **Timing-dependent** | One-at-a-time edits always work. Ticket says “sometimes.” |
| **Looks like sync** | SSE/Live is fine; the *persisted* board is wrong. |
| **Looks like UI** | Actor sees Done from the POST, then a later event/refresh brings Open back. |
| **Wrong rabbit holes** | Easy to blame cookies, EventSource, React state, or “stale client” and add polling. |
| **Vague reports** | Real tickets rarely say “lost update” — they say completes don’t stick. |

Demo 1 fails every time with the right two accounts. Demo 2 needs **overlapping** mutates — that’s why the plant adds a short race window.

## Planted bug

`src/board.ts` → `applyBoardMutation`:

- Loads todos, **awaits a race window**, then mutates and `saveTodos`
- Server mutates (complete, add, reopen, …) all go through this helper
- **Intended:** overlapping completes of different todos both persist  
- **Actual:** last writer wins; earlier mutation discarded  

Failing proof: `src/board.race.test.ts` (`npm test`).

## Two-browser repro (force the race)

| Window | Account |
|---|---|
| A (normal) | `admin@desk.dev` / `desk-admin` |
| B (incognito) | `maya@desk.dev` / `desk-maya` |

1. A: **Seed demo board**  
2. Both: confirm Live + same open tasks  
3. On a count of three: A completes **#1 buy milk**, B completes **#3 write slides** *in the same moment* (both clicks during the ~300ms window)  
4. One of those tasks usually snaps back to open; Done count is short by one  
5. Refresh both — the lost complete is still gone (file was clobbered)  
6. Control: complete two tasks **slowly, one after the other** — both stick  

Optional scripted smash (same race, no click timing):

```bash
# after seed + login cookies — or just use the vitest race test
npm test -- src/board.race.test.ts
```

## Recording script

1. Side-by-side A admin / B Maya  
2. Seed → both see the board  
3. Explain “works fine when people take turns”  
4. Simultaneous completes → one flips back / count wrong  
5. Refresh → still wrong (not just a live glitch)  
6. Paste: `Fix this bug ticket <issue-url>` into `/poteto-mode`

### Interrogate

```text
/interrogate the whole branch, skeptically. don't change anything yet. no nitpicks unless it's a real bug or regression.
```

## Demo prompt

```text
Fix this bug ticket https://github.com/josh-velasquez/PStackDemo/issues/3
```

Issue is intentionally vague (steps / expected / actual only). Full spoilers stay in this file.

## Acceptance (for you / for the agent after the fix)

- [ ] Race repro documented  
- [ ] Concurrent completes of different todos both persist  
- [ ] `npm test` green including `board.race.test.ts`  
- [ ] Race window removed; board writes serialized (mutex/queue) — not “refetch harder”  
- [ ] Live UI still updates; no setInterval polling workaround  
