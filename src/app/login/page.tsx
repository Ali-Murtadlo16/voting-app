"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [identitas, setIdentitas] = useState("");
  const [password, setPassword]   = useState("");
  const [error, setError]         = useState("");
  const [loading, setLoading]     = useState(false);

  async function handleLogin() {
    setError("");
    setLoading(true);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identitas, password }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Login gagal");
      return;
    }

    // Arahkan sesuai peran
    if (data.peran === "super_admin") router.push("/sa");
    else if (data.peran === "admin")  router.push("/admin");
    else                              router.push("/pemilih");
  }

  return (
    <main className="min-h-screen grid place-items-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-1 text-2xl font-bold text-slate-900">BrandVote</h1>
        <p className="mb-6 text-sm text-slate-500">
          Masuk dengan ID / NIM dan kata sandi
        </p>

        <label className="mb-1 block text-sm font-medium text-slate-700">
          ID / NIM
        </label>
        <input
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          value={identitas}
          onChange={(e) => setIdentitas(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          placeholder="superadmin"
          autoComplete="username"
        />

        <label className="mb-1 block text-sm font-medium text-slate-700">
          Kata Sandi
        </label>
        <input
          type="password"
          className="mb-6 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          placeholder="••••••••"
          autoComplete="current-password"
        />

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Memproses…" : "Masuk"}
        </button>
      </div>
    </main>
  );
}