import PasswordInput from "@deera/shared/components/PasswordInput";
import { signIn, useAuth } from "@deera/shared/features/auth/hooks";
import { useNavigate } from "@tanstack/react-router";
import { type ChangeEvent, type FormEvent, useState } from "react";

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!authLoading && user) {
    navigate({ to: "/", replace: true });
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error: err } = await signIn(username, password);
    if (err) {
      setError("Username atau password salah.");
      setLoading(false);
    } else {
      navigate({ to: "/", replace: true });
    }
  }

  return (
    <main className="min-h-screen bg-skin-page flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <p className="font-editorial tracking-[0.3em] text-skin-text3 text-sm uppercase mb-3">
            Finance
          </p>
          <h1 className="font-headline text-skin-accent-text text-6xl leading-none">DEERA</h1>
          <div className="w-12 h-px mx-auto mt-5 bg-skin-accent/40" />
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="font-editorial text-skin-text2 text-sm tracking-[0.2em] uppercase">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              required
              className="bg-skin-card border-2 border-skin-bdr text-skin-text px-4 py-3.5 font-editorial text-base rounded-none outline-none focus:border-skin-accent transition"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="font-editorial text-skin-text2 text-sm tracking-[0.2em] uppercase">
              Password
            </label>
            <PasswordInput
              value={password}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="bg-skin-card border-2 border-skin-bdr text-skin-text px-4 py-3.5 font-editorial text-base rounded-none outline-none focus:border-skin-accent transition"
            />
          </div>
          {error && <p className="font-editorial text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading || authLoading}
            className="mt-2 bg-skin-accent text-skin-on-accent py-4 font-editorial text-base tracking-[0.25em] uppercase hover:bg-skin-accent-hover transition disabled:opacity-50"
          >
            {loading ? "Masuk..." : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
