import type { SortKey, StatusFilter } from "../types";

const statuses: StatusFilter[] = ["all", "open", "done", "overdue"];
const projects = ["all", "Demo", "Ops", "Personal"] as const;

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1.5 text-[0.82rem] font-semibold transition ${
        active
          ? "border-ink bg-ink text-[#f4faf7]"
          : "border-ink/10 text-ink-soft hover:border-ink hover:bg-ink hover:text-[#f4faf7]"
      }`}
    >
      {children}
    </button>
  );
}

export function Toolbar(props: {
  status: StatusFilter;
  project: string;
  q: string;
  sort: SortKey;
  onStatus: (v: StatusFilter) => void;
  onProject: (v: string) => void;
  onQuery: (v: string) => void;
  onSort: (v: SortKey) => void;
}) {
  return (
    <div className="mt-4 grid gap-2.5 border-t border-ink/10 pt-4">
      <div className="flex flex-wrap gap-1.5">
        {statuses.map((s) => (
          <Chip key={s} active={props.status === s} onClick={() => props.onStatus(s)}>
            {s === "all" ? "All" : s[0]!.toUpperCase() + s.slice(1)}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {projects.map((p) => (
          <Chip key={p} active={props.project === p} onClick={() => props.onProject(p)}>
            {p === "all" ? "Any project" : p}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-[1fr_auto]">
        <input
          type="search"
          value={props.q}
          onChange={(e) => props.onQuery(e.target.value)}
          placeholder="Search text or notes"
          className="w-full rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3.5 py-2.5 outline-none focus:border-accent/55 focus:shadow-[0_0_0_4px_rgba(11,107,82,0.12)]"
        />
        <label className="grid gap-1 text-xs font-semibold text-ink-soft">
          Sort
          <select
            value={props.sort}
            onChange={(e) => props.onSort(e.target.value as SortKey)}
            className="rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3 py-2.5 text-sm text-ink"
          >
            <option value="id">id</option>
            <option value="priority">priority</option>
            <option value="due">due</option>
            <option value="project">project</option>
          </select>
        </label>
      </div>
    </div>
  );
}
