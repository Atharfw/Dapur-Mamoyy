"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Ikon } from "@/components/Ikon";
import { Kabar } from "@/components/Kabar";
import { checkFamilyCode, FRIENDLY } from "@/lib/api-client";
import { clearFamilyCode, getFamilyCode, setFamilyCode } from "@/lib/storage";

export default function KodeKeluarga() {
  const router = useRouter();
  const [kode, setKode] = useState("");
  const [lihat, setLihat] = useState(false);
  const [sudahAda, setSudahAda] = useState(false);
  const [status, setStatus] = useState<{ jenis: "tunggu" | "awas" | "baik"; pesan: string } | null>(null);

  useEffect(() => {
    const lama = getFamilyCode();
    setSudahAda(Boolean(lama));
    setKode(lama);
  }, []);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    const bersih = kode.trim();
    if (!bersih) {
      setStatus({ jenis: "awas", pesan: "Kodenya diisi dulu, ya." });
      return;
    }
    setStatus({ jenis: "tunggu", pesan: "Sebentar ya, lagi dicek kodenya..." });
    const lama = getFamilyCode();
    setFamilyCode(bersih);
    const hasil = await checkFamilyCode();
    if (hasil.ok) {
      setStatus({ jenis: "baik", pesan: "Kodenya cocok. Yuk mulai masak!" });
      window.setTimeout(() => router.replace("/"), 900);
      return;
    }
    if (lama) setFamilyCode(lama);
    else clearFamilyCode();
    setStatus({ jenis: "awas", pesan: FRIENDLY[hasil.reason] });
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="mt-6 flex size-16 items-center justify-center rounded-2xl bg-daun text-white">
        <Ikon nama="kunci" className="size-9" />
      </div>
      <h1 className="mt-6">Kode Keluarga</h1>
      <p className="mt-3 text-abu">
        Masukkan kode yang dikasih anak Mamoyy. Cukup sekali, nanti HP ini akan ingat sendiri.
      </p>

      <form onSubmit={simpan} className="mt-8 flex flex-col gap-4">
        <label htmlFor="kode" className="text-lg font-bold">
          Kode keluarga
        </label>
        <div className="flex gap-2">
          <input
            id="kode"
            className="kolom flex-1 tracking-wide"
            type={lihat ? "text" : "password"}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={128}
            value={kode}
            onChange={(e) => setKode(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            className="tombol tombol-kedua px-4 text-base"
            aria-pressed={lihat}
          >
            {lihat ? "Tutup" : "Lihat"}
          </button>
        </div>

        {status && <Kabar jenis={status.jenis}>{status.pesan}</Kabar>}

        <button type="submit" disabled={status?.jenis === "tunggu"} className="tombol tombol-utama mt-2">
          <Ikon nama="centang" />
          Simpan Kode
        </button>
        {sudahAda && (
          <button type="button" onClick={() => router.replace("/")} className="tombol text-daun-tua">
            Batal, kembali ke beranda
          </button>
        )}
      </form>
    </div>
  );
}
