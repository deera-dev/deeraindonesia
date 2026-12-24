import PasswordInput from "@deera/shared/components/PasswordInput";
import { signIn } from "@deera/shared/features/auth/hooks";
import { type FormEvent, useState } from "react";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error: err } = await signIn(username, password);
    if (err) {
      setError("Username atau password salah.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-aurum-bg flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <p className="text-base tracking-[0.3em] text-aurum-text uppercase mb-3">Point of Sale</p>
          <h1 className="text-7xl text-aurum-accent leading-none font-display">DEERA</h1>
          <div className="w-14 h-0.5 mx-auto mt-5 bg-aurum-accent/40" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-base text-aurum-text tracking-[0.15em] uppercase font-medium">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              required
              className="bg-aurum-surface border-2 border-aurum-border text-aurum-text px-5 py-5 text-xl focus:outline-none focus:border-aurum-accent transition"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-base text-aurum-text tracking-[0.15em] uppercase font-medium">
              Password
            </label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="bg-aurum-surface border-2 border-aurum-border text-aurum-text px-5 py-5 text-xl focus:outline-none focus:border-aurum-accent transition"
            />
          </div>

          {error && (
            <div className="bg-aurum-danger-soft border border-aurum-danger/40 px-4 py-3">
              <p className="text-base text-aurum-danger">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-aurum-accent text-aurum-on-accent py-5 text-xl tracking-[0.2em] uppercase hover:bg-aurum-accent-hover transition disabled:opacity-50 font-medium"
          >
            {loading ? "Masuk..." : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
