"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminAjukan() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoData, setLogoData] = useState<string | null>(null);
  const [logoError, setLogoError] = useState("");
  const [setuju, setSetuju] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");

  async function handleLogo(e: React.ChangeEvent<HTMLInputElement>) {
    setLogoError("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1 * 1024 * 1024) { setLogoError("Ukuran maks. 1 MB"); return; }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setLogoError("Format harus PNG/JPG/WEBP"); return; }

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width < 600 || img.height < 600) { setLogoError("Minimal 600×600 px"); return; }
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, Math.sqrt((300 * 1024) / file.size));
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      setLogoData(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = url;
  }

  async function kirim() {
    if (!nama || nama.length < 3 || nama.length > 60) { setPesan("Nama harus 3–60 karakter"); return; }
    if (!setuju) { setPesan("Centang pernyataan karya orisinal"); return; }
    setLoading(true);
    const r = await fetch("/api/admin/branding", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama, tagline, logo_data: logoData }),
    });
    const d = await r.json();
    setLoading(false);
    if (d.ok) router.push("/admin");
    else setPesan(d.error ?? "Gagal mengajukan");
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/admin")} className="text-sm text-blue-600 hover:underline">← Kembali</button>
          <h1 className="text-xl font-bold text-slate-900">Ajukan Branding Baru</h1>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow space-y-4">
          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">Nama Branding (3–60 karakter)</label>
            <input value={nama} onChange={e => setNama(e.target.value)} maxLength={60} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Nama branding OSPEK kampusmu" />
            <p className="mt-1 text-xs text-slate-400">{nama.length}/60 karakter</p>
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">Tagline (opsional)</label>
            <input value={tagline} onChange={e => setTagline(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Slogan singkat brandingmu" />
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-700">Logo (PNG/JPG/WEBP, min. 600×600 px, maks. 1 MB)</label>
            <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleLogo} className="w-full text-sm" />
            {logoError && <p className="mt-1 text-xs text-red-600">{logoError}</p>}
            {logoData && <img src={logoData} alt="preview" className="mt-2 h-24 w-24 rounded-lg object-contain border border-slate-200" />}
          </div>

          {/* Preview Kartu Bilik Suara */}
          {nama && (
            <div className="rounded-xl border-2 border-dashed border-blue-200 p-4">
              <p className="mb-2 text-xs text-slate-400">Preview Kartu Bilik Suara:</p>
              <div className="flex items-center gap-3">
                {logoData && <img src={logoData} alt="logo" className="h-12 w-12 rounded-lg object-contain" />}
                <div>
                  <p className="font-semibold text-slate-900">{nama}</p>
                  {tagline && <p className="text-xs text-slate-500 italic">{tagline}</p>}
                </div>
              </div>
            </div>
          )}

          <label className="flex items-start gap-2 cursor-pointer">
            <input type="checkbox" checked={setuju} onChange={e => setSetuju(e.target.checked)} className="mt-1 h-4 w-4" />
            <span className="text-sm text-slate-600">Saya menyatakan bahwa branding ini adalah karya orisinal dan saya bertanggung jawab atas keasliannya.</span>
          </label>

          {pesan && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{pesan}</p>}

          <button onClick={kirim} disabled={loading} className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            {loading ? "Mengajukan…" : "Ajukan Branding"}
          </button>
        </div>
      </div>
    </main>
  );
}