"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AmbilBahan } from "@/components/AmbilBahan";
import { Ikon } from "@/components/Ikon";
import { Judul } from "@/components/Judul";
import { Kabar } from "@/components/Kabar";
import { useSimpanan } from "@/components/useSimpanan";
import {
  addIngredients,
  clearShownTitles,
  getIngredients,
  normalizeIngredient,
  removeIngredient,
  renameIngredient,
  setLastRecipes,
  takePendingNote,
} from "@/lib/storage";

function BarisBahan({ nama }: { nama: string }) {
  const [ubah, setUbah] = useState(false);
  const [teks, setTeks] = useState(nama);
  const kolom = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ubah) kolom.current?.focus();
  }, [ubah]);

  if (ubah) {
    return (
      <li className="rounded-2xl bg-white p-3 shadow-[0_2px_0_var(--color-serat)]">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (normalizeIngredient(teks)) renameIngredient(nama, teks);
            setUbah(false);
          }}
        >
          <label className="sr-only" htmlFor={`ubah-${nama}`}>
            Ubah nama bahan
          </label>
          <input
            id={`ubah-${nama}`}
            ref={kolom}
            className="kolom"
            value={teks}
            maxLength={60}
            onChange={(e) => setTeks(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="tombol tombol-kedua" onClick={() => { setTeks(nama); setUbah(false); }}>
              Batal
            </button>
            <button type="submit" className="tombol rounded-[0.875rem] bg-daun text-white">
              <Ikon nama="centang" />
              Simpan
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2 rounded-2xl bg-white py-2 pl-5 pr-2 shadow-[0_2px_0_var(--color-serat)]">
      <span className="min-w-0 flex-1 break-words text-xl font-bold capitalize">{nama}</span>
      <button type="button" onClick={() => setUbah(true)} className="tombol min-w-14 flex-col gap-0 px-2 text-sm text-daun-tua">
        <Ikon nama="pensil" className="size-6" />
        Ubah
      </button>
      <button type="button" onClick={() => removeIngredient(nama)} className="tombol min-w-14 flex-col gap-0 px-2 text-sm text-cabai">
        <Ikon nama="sampah" className="size-6" />
        Hapus
      </button>
    </li>
  );
}

export default function HalamanBahan() {
  const router = useRouter();
  const [bahan, siap] = useSimpanan(getIngredients, []);
  const [baru, setBaru] = useState("");
  const [kabar, setKabar] = useState<{ jenis: "baik" | "info"; pesan: string } | null>(null);
  const kolomBaru = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const catatan = takePendingNote();
    if (catatan) setKabar({ jenis: "baik", pesan: catatan });
    if (window.location.hash === "#ketik") {
      kolomBaru.current?.focus();
      kolomBaru.current?.scrollIntoView({ block: "center" });
    }
  }, []);

  function tambah(e: React.FormEvent) {
    e.preventDefault();
    const nama = normalizeIngredient(baru);
    if (!nama) return;
    const masuk = addIngredients(nama.split(/\s*,\s*/));
    setKabar(masuk > 0 ? null : { jenis: "info", pesan: `"${nama}" sudah ada di daftar.` });
    setBaru("");
    kolomBaru.current?.focus();
  }

  function carikanResep() {
    setLastRecipes([]);
    clearShownTitles();
    router.push("/resep");
  }

  return (
    <div className="flex flex-1 flex-col">
      <Judul judul="Bahan di Dapur" />

      {kabar && (
        <div className="mb-4">
          <Kabar jenis={kabar.jenis}>{kabar.pesan}</Kabar>
        </div>
      )}

      <section className="anyaman -mx-2 rounded-[1.75rem] p-3">
        {siap && bahan.length === 0 ? (
          <p className="px-3 py-6 text-center text-abu">
            Belum ada bahan. Ketik di bawah, atau foto bahannya.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5" aria-label="Daftar bahan">
            {bahan.map((nama) => (
              <BarisBahan key={nama} nama={nama} />
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={tambah} className="mt-6 flex flex-col gap-3" id="ketik">
        <label htmlFor="bahan-baru" className="text-lg font-bold">
          Tambah bahan
        </label>
        <div className="flex gap-2">
          <input
            id="bahan-baru"
            ref={kolomBaru}
            className="kolom flex-1"
            placeholder="Misal: tahu"
            value={baru}
            maxLength={60}
            enterKeyHint="done"
            onChange={(e) => setBaru(e.target.value)}
          />
          <button type="submit" className="tombol rounded-[0.875rem] bg-daun px-4 text-white" aria-label="Tambahkan bahan">
            <Ikon nama="tambah" />
          </button>
        </div>
      </form>

      <div className="mt-4">
        <AmbilBahan tampilan="bahan" onSelesai={({ jumlahBaru, catatan }) =>
          setKabar({ jenis: "baik", pesan: catatan || `${jumlahBaru} bahan baru ditambahkan.` })
        } />
      </div>

      <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-santan from-70% to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
        <button type="button" onClick={carikanResep} disabled={bahan.length === 0} className="tombol tombol-utama w-full text-xl">
          <Ikon nama="wajan" className="size-8" />
          Carikan Resep
        </button>
      </div>
    </div>
  );
}
