import { loadTodos, saveTodos } from "./store.ts";
import type { Todo } from "./todos.ts";

/**
 * DESK-318 demo plant: artificial gap between read and write.
 * Overlapping mutates both load the same snapshot; last saveTodos wins
 * and the earlier completion/add is silently discarded.
 *
 * Fix: serialize board writes (mutex / queue) and drop this window.
 * Override with DESK_RACE_MS=0 to hide the race during unrelated work.
 */
export const BOARD_RACE_WINDOW_MS = Number(process.env.DESK_RACE_MS ?? 300);

let raceWindowMs = BOARD_RACE_WINDOW_MS;

export function setBoardRaceWindowMs(ms: number): void {
  raceWindowMs = ms;
}

export function getBoardRaceWindowMs(): number {
  return raceWindowMs;
}

/**
 * Read-modify-write the board file. Intentionally not serialized —
 * concurrent callers can clobber each other (planted lost-update bug).
 */
export async function applyBoardMutation(
  mutate: (todos: Todo[]) => Todo[],
  path?: string,
): Promise<Todo[]> {
  const todos = loadTodos(path);
  if (raceWindowMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, raceWindowMs));
  }
  const next = mutate(todos);
  saveTodos(next, path);
  return next;
}
