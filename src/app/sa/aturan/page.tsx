"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Aturan = {
  jumlah_suara: number;
  boleh_ubah: boolean;
  tampil_hasil: "realtime" | "setelah_tutup";
  batas_pengajuan: number;
  mulai: string | null;
  selesai: string | null;
};

function toWibInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 16);
}

function fromWibInput(val: string): string | null {
  if (!val) return null;
  return new Date(`${val}:00+07:00`).toISOString();
}

export default function AturanPage() {
  const router = useRouter();
  const [aturan, setAturan] = useState<Aturan | null>(null);
  const [saving, setSaving] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    fetch("/api/sa/aturan")
      .then((r) => {
        if (r.status === 401 || r.status === 403) {
          router.push("/login");
          return null;
        }
        return r.json();
      })
      .then(
        (d) =>
          d &&
          setAturan({
            ...d,
            mulai: toWibInput(d.mulai),
            selesai: toWibInput(d.selesai),
          })
      );
  }, [router]);

  function tambahWaktu(menit: number) {
    if (!aturan) return;
    const baseIso = fromWibInput(aturan.selesai ?? "") ?? new Date().toISOString();
    const nextDate = new Date(new Date(baseIso).getTime() + menit * 60 * 1000);
    setAturan({ ...aturan, selesai: toWibInput(nextDate.toISOString()) });
  }

  async function simpan() {
    if (!aturan) return;
    setSaving(true);
    setPesan("");
    const r = await fetch("/api/sa/aturan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...aturan,
        mulai: fromWibInput(aturan.mulai ?? ""),
        selesai: fromWibInput(aturan.selesai ?? ""),
      }),
    });
    const d = await r.json();
    setSaving(false);
    setPesan(r.ok ? "✓ Aturan & jadwal WIB disimpan." : d.error ?? "Gagal menyimpan.");
  }

  if (!aturan) return <p className="p-8 text-slate-500">Memuat…</p>;

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/sa")}
            className="text-sm text-blue-600 hover:underline"
          >
            ← Dashboard
          </button>
          <h1 className="text-xl font-bold text-slate-900">Aturan Voting &amp; Jadwal</h1>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow space-y-5">
          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">
              Jumlah Suara per Pemilih (1–5)
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={aturan.jumlah_suara}
              onChange={(e) =>
                setAturan({ ...aturan, jumlah_suara: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">
              Batas Pengajuan per Admin (1–3)
            </label>
            <input
              type="number"
              min={1}
              max={3}
              value={aturan.batas_pengajuan}
              onChange={(e) =>
                setAturan({ ...aturan, batas_pengajuan: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={aturan.boleh_ubah}
              onChange={(e) => setAturan({ ...aturan, boleh_ubah: e.target.checked })}
              className="h-4 w-4"
            />
            <span className="text-sm text-slate-700">Pemilih boleh ubah pilihan</span>
          </label>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">
              Tampil Hasil
            </label>
            <select
              value={aturan.tampil_hasil}
              onChange={(e) =>
                setAturan({ ...aturan, tampil_hasil: e.target.value as any })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="realtime">Realtime (selama voting)</option>
              <option value="setelah_tutup">Setelah voting ditutup</option>
            </select>
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">
              Jadwal Mulai (WIB)
            </label>
            <input
              type="datetime-local"
              value={aturan.mulai ?? ""}
              onChange={(e) => setAturan({ ...aturan, mulai: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">
              Jadwal Selesai (WIB)
            </label>
            <input
              type="datetime-local"
              value={aturan.selesai ?? ""}
              onChange={(e) => setAturan({ ...aturan, selesai: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="mt-2 flex gap-2 flex-wrap">
              {[5, 10, 30, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => tambahWaktu(m)}
                  className="rounded-lg bg-slate-100 px-3 py-1 text-xs text-slate-700 hover:bg-slate-200"
                >
                  +{m < 60 ? `${m}m` : "1 Jam"}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 leading-relaxed">
            Dengan menyimpan aturan ini, panitia menyatakan bahwa proses voting
            dilaksanakan secara jujur, transparan, dan tanpa tekanan terhadap peserta.
          </div>

          {pesan && <p className="text-sm font-medium text-blue-600">{pesan}</p>}

          <button
            onClick={simpan}
            disabled={saving}
            className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Menyimpan…" : "Simpan Aturan"}
          </button>
        </div>
      </div>
    </main>
  );
}