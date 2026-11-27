"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function UbahPilihan() {
  const router = useRouter();
  const [kandidat, setKandidat] = useState<any[]>([]);
  const [pilihan, setPilihan] = useState<string | null>(null);
  const [setuju, setSetuju] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    fetch("/api/pemilih/hasil").then(r => {
      if (r.status === 401) { router.push("/login"); return; }
      return r.json();
    }).then(d => {
      if (!d?.sesi?.boleh_ubah) { router.push("/pemilih"); return; }
      setKandidat([...(d.kandidat ?? [])].sort(() => Math.random() - 0.5));
    });
  }, []);

  async function ubah() {
    if (!pilihan || !setuju) return;
    setLoading(true);
    const r = await fetch("/api/pemilih/vote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branding_id: pilihan }),
    });
    const d = await r.json();
    setLoading(false);
    if (d.ok) router.push("/pemilih/verifikasi");
    else setPesan(d.error ?? "Gagal mengubah pilihan");
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/pemilih/verifikasi")} className="text-sm text-blue-600 hover:underline">← Verifikasi</button>
          <h1 className="text-xl font-bold text-slate-900">Ubah Pilihan Suara</h1>
        </div>

        <div className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-700">
          ⚠️ Mengubah pilihan akan mengganti suaramu dan menerbitkan kode tanda terima baru.
        </div>

        {pesan && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{pesan}</p>}

        <div className="space-y-3">
          {kandidat.map((k: any) => (
            <div key={k.id ?? k.nama}
              onClick={() => setPilihan(k.id ?? k.nama)}
              className={`rounded-2xl bg-white p-4 shadow cursor-pointer ${pilihan === (k.id ?? k.nama) ? "ring-2 ring-blue-500" : "hover:shadow-md"}`}>
              <div className="flex items-center gap-3">
                {k.logo_data && <img src={k.logo_data} alt="logo" className="h-12 w-12 rounded-lg object-contain border border-slate-200" />}
                <div className="flex-1">
                  <p className="font-semibold text-slate-900">{k.nama}</p>
                  <p className="text-xs text-slate-500">{k.asal_kampus}</p>
                </div>
                {pilihan === (k.id ?? k.nama) && <span className="text-blue-500 text-xl">✓</span>}
              </div>
            </div>
          ))}
        </div>

        {pilihan && (
          <div className="rounded-2xl bg-white p-5 shadow space-y-3">
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={setuju} onChange={e => setSetuju(e.target.checked)} className="mt-1 h-4 w-4" />
              <span className="text-sm text-slate-600">Saya sadar bahwa saya sedang mengubah pilihan suara saya dan tindakan ini tidak dapat dibatalkan.</span>
            </label>
            <button onClick={ubah} disabled={loading || !setuju} className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              {loading ? "Menyimpan…" : "Simpan Pilihan Baru"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}