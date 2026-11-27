"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SaAkun() {
  const router = useRouter();
  const [akun, setAkun] = useState<any[]>([]);
  const [cari, setCari] = useState("");
  const [pesan, setPesan] = useState("");
  const [form, setForm] = useState({ identitas: "", nama: "", peran: "pemilih", asal_kampus: "" });
  const [csvHasil, setCsvHasil] = useState<any[]>([]);

  async function muat() {
    const r = await fetch("/api/sa/akun");
    if (r.status === 401) { router.push("/login"); return; }
    setAkun(await r.json());
  }

  useEffect(() => { muat(); }, []);

  async function tambah() {
    const r = await fetch("/api/sa/akun", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi: "tambah", ...form }) });
    const d = await r.json();
    if (d.ok) { setPesan(`✓ Akun dibuat. Password: ${d.password}`); muat(); setForm({ identitas: "", nama: "", peran: "pemilih", asal_kampus: "" }); }
    else setPesan(d.error ?? "Gagal");
  }

  async function reset(id: string) {
    const r = await fetch("/api/sa/akun", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi: "reset", id }) });
    const d = await r.json();
    if (d.ok) setPesan(`✓ Password baru: ${d.password}`);
  }

  async function toggle(id: string) {
    await fetch("/api/sa/akun", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi: "toggle", id }) });
    muat();
  }

  async function imporCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const teks = await file.text();
    const baris = teks.trim().split("\n").slice(1).map(b => {
      const [identitas, nama, peran, asal_kampus] = b.split(",").map(s => s.trim().replace(/^"|"$/g, ""));
      return { identitas, nama, peran, asal_kampus };
    });
    const r = await fetch("/api/sa/akun", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi: "impor", baris }) });
    const d = await r.json();
    setCsvHasil(d.hasil ?? []);
    setPesan(`✓ Impor selesai: ${d.hasil?.length ?? 0} akun diproses`);
    muat();
  }

  function unduhTemplat() {
    const csv = "identitas,nama,peran,asal_kampus\n2406351001,Mahasiswa Satu,pemilih,Fakultas Teknik";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "templat-akun.csv";
    a.click();
  }

  function unduhHasil() {
    const header = "identitas,nama,peran,password\n";
    const isi = csvHasil.map(h => `"${h.identitas}","${h.nama}","${h.peran}","${h.password ?? ""}"`).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([header + isi], { type: "text/csv" }));
    a.download = "hasil-impor.csv";
    a.click();
  }

  const tampil = akun.filter(a => a.identitas.includes(cari) || a.nama.toLowerCase().includes(cari.toLowerCase()));

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/sa")} className="text-sm text-blue-600 hover:underline">← Dashboard</button>
          <h1 className="text-xl font-bold text-slate-900">Kelola Akun</h1>
        </div>

        {pesan && (
          <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800 flex justify-between">
            <span>{pesan}</span>
            <button onClick={() => setPesan("")} className="text-blue-400 hover:text-blue-600">✕</button>
          </div>
        )}

        <div className="rounded-2xl bg-white p-5 shadow space-y-3">
          <h2 className="font-semibold text-slate-700">Tambah 1 Akun</h2>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Identitas / NIM" value={form.identitas} onChange={e => setForm({ ...form, identitas: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input placeholder="Nama Lengkap" value={form.nama} onChange={e => setForm({ ...form, nama: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <select value={form.peran} onChange={e => setForm({ ...form, peran: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="pemilih">Pemilih</option>
              <option value="admin">Admin Biasa</option>
              <option value="super_admin">Super Admin</option>
            </select>
            <input placeholder="Asal Kampus (opsional)" value={form.asal_kampus} onChange={e => setForm({ ...form, asal_kampus: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button onClick={tambah} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Tambah Akun</button>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow space-y-3">
          <h2 className="font-semibold text-slate-700">Impor Akun CSV Massal</h2>
          <p className="text-xs text-slate-500">Format: identitas,nama,peran,asal_kampus — maks. 2 MB / 5.000 baris</p>
          <div className="flex gap-3 flex-wrap">
            <button onClick={unduhTemplat} className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700 hover:bg-slate-200">Unduh Templat CSV</button>
            <label className="cursor-pointer rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700">
              Pilih File CSV
              <input type="file" accept=".csv" onChange={imporCSV} className="hidden" />
            </label>
            {csvHasil.length > 0 && (
              <button onClick={unduhHasil} className="rounded-lg bg-blue-100 px-3 py-2 text-sm text-blue-700 hover:bg-blue-200">Unduh Hasil + Password</button>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow">
          <input placeholder="Cari nama / identitas…" value={cari} onChange={e => setCari(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <p className="mb-2 text-xs text-slate-400">{tampil.length} akun</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="pb-2 pr-4">Identitas</th>
                  <th className="pb-2 pr-4">Nama</th>
                  <th className="pb-2 pr-4">Peran</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tampil.map(a => (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{a.identitas}</td>
                    <td className="py-2 pr-4">{a.nama}</td>
                    <td className="py-2 pr-4 capitalize text-xs">{a.peran.replace("_", " ")}</td>
                    <td className="py-2 pr-4">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${a.aktif ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                        {a.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="py-2 flex gap-2">
                      <button onClick={() => reset(a.id)} className="text-xs text-blue-600 hover:underline">Reset Sandi</button>
                      {a.peran !== "super_admin" && (
                        <button onClick={() => toggle(a.id)} className="text-xs text-slate-500 hover:underline">
                          {a.aktif ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}