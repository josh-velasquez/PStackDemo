import type { BoardSummary } from "../types";

const cells: { key: keyof BoardSummary; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "overdue", label: "Overdue" },
  { key: "highOpen", label: "High" },
  { key: "done", label: "Done" },
];

export function Summary({ summary }: { summary: BoardSummary | null }) {
  if (!summary) return null;
  return (
    <dl className="grid min-w-[min(100%,22rem)] grid-cols-4 gap-2.5">
      {cells.map(({ key, label }) => (
        <div key={key} className="rounded-[0.85rem] border border-ink/10 bg-white/45 px-3 py-2.5">
          <dt className="text-[0.72rem] font-semibold uppercase tracking-wide text-ink-soft">{label}</dt>
          <dd className="mt-0.5 font-mono text-xl font-medium">{summary[key]}</dd>
        </div>
      ))}
    </dl>
  );
}
