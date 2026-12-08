import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import type { DemoAccount, PublicUser } from "../types";

export function Login({ onLogin }: { onLogin: (user: PublicUser) => void }) {
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [email, setEmail] = useState("maya@desk.dev");
  const [password, setPassword] = useState("desk-maya");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .accounts()
      .then((data) => setAccounts(data.accounts))
      .catch((err: Error) => setError(err.message));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api.login(email, password);
      onLogin(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative z-10 mx-auto flex min-h-screen w-[min(480px,calc(100%-2rem))] items-center py-16">
      <section className="w-full rounded-[1.25rem] border border-ink/10 bg-[rgba(244,251,247,0.9)] p-6 shadow-[0_24px_60px_rgba(16,36,31,0.14)] backdrop-blur">
        <p className="m-0 font-display text-5xl font-extrabold tracking-tight">Desk</p>
        <p className="mt-3 text-ink-soft">Sign in to the board. Roles gate mutations; sessions are HttpOnly cookies.</p>

        <form onSubmit={submit} className="mt-6 grid gap-3">
          <label className="grid gap-1 text-xs font-semibold text-ink-soft">
            Email
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3.5 py-3 text-sm text-ink outline-none focus:border-accent/55"
              autoComplete="username"
              required
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-ink-soft">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-[0.8rem] border border-ink/10 bg-[#fffef9] px-3.5 py-3 text-sm text-ink outline-none focus:border-accent/55"
              autoComplete="current-password"
              required
            />
          </label>
          {error ? <p className="m-0 font-mono text-xs text-flash">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="rounded-[0.8rem] bg-ink px-4 py-3 font-bold text-[#f6faf7] hover:bg-accent disabled:opacity-60"
          >
            Sign in
          </button>
        </form>

        <div className="mt-6 border-t border-ink/10 pt-4">
          <p className="m-0 text-xs font-semibold uppercase tracking-wide text-ink-soft">Demo accounts</p>
          <ul className="mt-2 grid list-none gap-2 p-0">
            {accounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  className="w-full rounded-xl border border-ink/10 bg-white/50 px-3 py-2 text-left hover:border-accent/40"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                >
                  <span className="block text-sm font-semibold">{account.name}</span>
                  <span className="font-mono text-[0.72rem] text-ink-soft">
                    {account.role} · {account.email} · {account.password}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
