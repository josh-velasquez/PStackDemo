import { useState, type FormEvent } from "react";
import type { AddTodoInput, Priority, Project } from "../types";

export function Composer({ onAdd }: { onAdd: (input: AddTodoInput) => Promise<void> }) {
  const [text, setText] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [project, setProject] = useState<Project>("Demo");
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await onAdd({
        text: text.trim(),
        notes: notes.trim(),
        priority,
        project,
        due: due || null,
      });
      setText("");
      setNotes("");
      setPriority("medium");
      setProject("Demo");
      setDue("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-2.5">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What needs doing?"
        required
        className="w-full rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3.5 py-3 outline-none focus:border-accent/55 focus:shadow-[0_0_0_4px_rgba(11,107,82,0.12)]"
      />
      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes (optional)"
        className="w-full rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3.5 py-3 outline-none focus:border-accent/55 focus:shadow-[0_0_0_4px_rgba(11,107,82,0.12)]"
      />
      <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <label className="grid gap-1 text-xs font-semibold text-ink-soft">
          Priority
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3 py-2.5 text-sm text-ink"
          >
            <option value="high">high</option>
            <option value="medium">medium</option>
            <option value="low">low</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-ink-soft">
          Project
          <select
            value={project}
            onChange={(e) => setProject(e.target.value as Project)}
            className="rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3 py-2.5 text-sm text-ink"
          >
            <option value="Demo">Demo</option>
            <option value="Ops">Ops</option>
            <option value="Personal">Personal</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-ink-soft">
          Due
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3 py-2.5 text-sm text-ink"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-[0.8rem] bg-ink px-4 py-2.5 font-bold text-[#f6faf7] transition hover:bg-accent disabled:opacity-60"
        >
          Add
        </button>
      </div>
    </form>
  );
}
