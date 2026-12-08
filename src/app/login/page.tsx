"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Vote, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [identitas, setIdentitas] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!identitas.trim() || !password) {
      setError("ID / NIM dan kata sandi wajib diisi.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identitas: identitas.trim(), password }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error ?? "Login gagal");
        return;
      }

      if (data.peran === "super_admin") router.push("/sa");
      else if (data.peran === "admin") router.push("/admin");
      else router.push("/pemilih");
    } catch {
      setLoading(false);
      setError("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    }
  }

  return (
    <main className="min-h-screen flex flex-col justify-center items-center bg-gradient-to-b from-white via-blue-50/40 to-slate-100 p-4">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 mb-4 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>

        <form
          onSubmit={handleLogin}
          className="rounded-2xl bg-white p-7 sm:p-8 shadow-lg border border-slate-200/80"
        >
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Vote className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-tight">
                {process.env.NEXT_PUBLIC_APP_NAME ?? "BrandVote OSPEK"}
              </h1>
              <p className="text-xs text-slate-500">
                Masuk dengan ID / NIM dan kata sandi
              </p>
            </div>
          </div>

          <label className="mb-1 block text-xs font-semibold text-slate-700">
            ID / NIM
          </label>
          <input
            className="mb-4 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            value={identitas}
            onChange={(e) => setIdentitas(e.target.value)}
            placeholder="Masukkan NIM atau ID akun"
            autoComplete="username"
          />

          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Kata Sandi
          </label>
          <div className="relative mb-6">
            <input
              type={showPass ? "text" : "password"}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Tampilkan sandi"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {error && (
            <p className="mb-4 rounded-xl bg-red-50 border border-red-100 px-3.5 py-2.5 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 shadow-sm transition-all"
          >
            {loading ? "Memproses…" : "Masuk ke Sistem"}
          </button>
        </form>
      </div>
    </main>
  );
}