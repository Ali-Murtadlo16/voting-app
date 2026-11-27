"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function BilikSuara() {
  const router = useRouter();
  const [kandidat, setKandidat] = useState<any[]>([]);
  const [sesi, setSesi] = useState<any>(null);
  const [pilihan, setPilihan] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");
  const [namaPemilih, setNamaPemilih] = useState("");

  async function muat() {
    const r = await fetch("/api/pemilih/hasil");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    setSesi(d.sesi);
    // Acak urutan kandidat
    const diacak = [...(d.kandidat ?? [])].sort(() => Math.random() - 0.5);
    setKandidat(diacak);
  }

  useEffect(() => { muat(); }, []);

  async function vote() {
    if (!pilihan) return;
    setLoading(true);
    const r = await fetch("/api/pemilih/vote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branding_id: pilihan }),
    });
    const d = await r.json();
    setLoading(false);
    if (d.ok) router.push("/pemilih/verifikasi");
    else setPesan(d.error ?? "Gagal memilih");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const now = new Date();
  const mulai = sesi?.mulai ? new Date(sesi.mulai) : null;
  const selesai = sesi?.selesai ? new Date(sesi.selesai) : null;
  const aktif = mulai && mulai <= now && (!selesai || selesai > now);

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Bilik Suara</h1>
            <span className="inline-block mt-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">🗳 Hak Suara Aktif</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => router.push("/pemilih/verifikasi")} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200">Verifikasi</button>
            <button onClick={logout} className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-200">Keluar</button>
          </div>
        </div>

        {/* Banner Status */}
        <div className={`rounded-xl p-3 text-sm font-medium ${aktif ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"}`}>
          {!mulai ? "⏳ Voting belum dimulai" : aktif ? "✅ Voting sedang berlangsung" : "🔒 Voting telah ditutup"}
          {selesai && aktif && <span className="ml-2 text-xs">s.d. {selesai.toLocaleString("id-ID")}</span>}
        </div>

        {/* Panduan */}
        <div className="rounded-xl bg-white p-4 shadow text-sm text-slate-600">
          <p className="font-medium mb-1">Panduan Pemilihan:</p>
          <ol className="list-decimal list-inside space-y-1 text-xs text-slate-500">
            <li>Pilih branding OSPEK kampus favoritmu</li>
            <li>Klik "Konfirmasi Pilihan" untuk menyimpan suara</li>
            {sesi?.boleh_ubah && <li>Kamu boleh mengubah pilihan selama voting berlangsung</li>}
          </ol>
        </div>

        {pesan && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{pesan}</p>}

        {/* Kartu Kandidat */}
        {kandidat.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">Belum ada kandidat yang disetujui.</p>
        ) : (
          <div className="space-y-3">
            {kandidat.map((k: any) => (
              <div key={k.id ?? k.nama}
                onClick={() => aktif && setPilihan(k.id ?? k.nama)}
                className={`rounded-2xl bg-white p-4 shadow cursor-pointer transition-all ${pilihan === (k.id ?? k.nama) ? "ring-2 ring-blue-500" : "hover:shadow-md"} ${!aktif ? "opacity-60 cursor-not-allowed" : ""}`}>
                <div className="flex items-center gap-3">
                  {k.logo_data && <img src={k.logo_data} alt="logo" className="h-14 w-14 rounded-lg object-contain border border-slate-200" />}
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{k.nama}</p>
                    <p className="text-xs text-slate-500">{k.asal_kampus}</p>
                    {k.tagline && <p className="text-xs text-slate-400 italic mt-0.5">"{k.tagline}"</p>}
                  </div>
                  {pilihan === (k.id ?? k.nama) && <span className="text-blue-500 text-xl">✓</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {pilihan && aktif && !konfirmasi && (
          <button onClick={() => setKonfirmasi(true)} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700">
            Konfirmasi Pilihan
          </button>
        )}

        {konfirmasi && (
          <div className="rounded-2xl bg-white p-5 shadow space-y-3 border-2 border-blue-200">
            <p className="font-semibold text-slate-900">Yakin dengan pilihanmu?</p>
            <p className="text-sm text-slate-600">Kamu memilih: <strong>{kandidat.find(k => (k.id ?? k.nama) === pilihan)?.nama}</strong></p>
            {sesi?.boleh_ubah && <p className="text-xs text-slate-400">Pilihan masih bisa diubah selama voting berlangsung.</p>}
            <div className="flex gap-3">
              <button onClick={vote} disabled={loading} className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                {loading ? "Menyimpan…" : "Ya, Konfirmasi"}
              </button>
              <button onClick={() => setKonfirmasi(false)} className="flex-1 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">Batal</button>
            </div>
          </div>
        )}

        <a href="/pemilih/hasil" className="block rounded-2xl bg-white p-4 shadow text-center text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700">
          Lihat Quick Count →
        </a>
      </div>
    </main>
  );
}