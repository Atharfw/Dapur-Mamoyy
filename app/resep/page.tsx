"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Ikon } from "@/components/Ikon";
import { Judul } from "@/components/Judul";
import { Kabar } from "@/components/Kabar";
import { KartuResep } from "@/components/KartuResep";
import { FRIENDLY, generateRecipes } from "@/lib/api-client";
import {
  addShownTitles,
  getFilters,
  getIngredients,
  getLastRecipes,
  getShownTitles,
  isRecipe,
  setFilters,
  setLastRecipes,
} from "@/lib/storage";
import type { Recipe, RecipeFilters } from "@/lib/types";

const PILIHAN: { kunci: keyof RecipeFilters; label: string }[] = [
  { kunci: "tidakPedas", label: "Tidak Pedas" },
  { kunci: "tanpaSantan", label: "Tanpa Santan" },
  { kunci: "cepat", label: "Cepat (< 25 menit)" },
];

export default function IdeResep() {
  const [resep, setResep] = useState<Recipe[]>([]);
  const [filter, setFilter] = useState<RecipeFilters>({ tidakPedas: false, tanpaSantan: false, cepat: false });
  const [muat, setMuat] = useState(false);
  const [gagal, setGagal] = useState<{ pesan: string; kode: boolean } | null>(null);
  const [tanpaBahan, setTanpaBahan] = useState(false);
  const jalan = useRef(false);

  const cari = useCallback(async (f: RecipeFilters, lanjutan: boolean) => {
    if (jalan.current) return;
    const bahan = getIngredients();
    if (bahan.length === 0) {
      setTanpaBahan(true);
      return;
    }
    jalan.current = true;
    setMuat(true);
    setGagal(null);
    const hasil = await generateRecipes(bahan, f, lanjutan ? getShownTitles() : []);
    jalan.current = false;
    setMuat(false);
    if (!hasil.ok) {
      setGagal({ pesan: FRIENDLY[hasil.reason], kode: hasil.reason === "kode" });
      return;
    }
    const daftar = (hasil.data.recipes ?? []).filter(isRecipe);
    if (daftar.length === 0) {
      setGagal({ pesan: FRIENDLY.gagal, kode: false });
      return;
    }
    setResep(daftar);
    setLastRecipes(daftar);
    addShownTitles(daftar.map((r) => r.title));
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const f = getFilters();
    setFilter(f);
    const lama = getLastRecipes();
    if (lama.length) setResep(lama);
    else void cari(f, false);
  }, [cari]);

  function ganti(kunci: keyof RecipeFilters) {
    const f = { ...filter, [kunci]: !filter[kunci] };
    setFilter(f);
    setFilters(f);
    void cari(f, false);
  }

  return (
    <div className="flex flex-1 flex-col">
      <Judul judul="Ide Masakan" kembaliKe="/bahan" />

      <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-2" role="group" aria-label="Pilihan masakan">
        {PILIHAN.map(({ kunci, label }) => {
          const aktif = filter[kunci];
          return (
            <button
              key={kunci}
              type="button"
              aria-pressed={aktif}
              disabled={muat}
              onClick={() => ganti(kunci)}
              className={`flex min-h-14 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-lg font-bold ${
                aktif ? "border-daun bg-daun text-white" : "border-serat bg-white text-arang"
              }`}
            >
              {aktif && <Ikon nama="centang" className="size-6" />}
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-4">
        {tanpaBahan && (
          <Kabar jenis="info">
            <p>Daftar bahannya masih kosong.</p>
            <Link href="/bahan#ketik" className="font-bold text-daun-tua underline underline-offset-4">
              Isi bahan dulu
            </Link>
          </Kabar>
        )}
        {muat && <Kabar jenis="tunggu">Sebentar ya, lagi nyiapin ide masakan...</Kabar>}
        {gagal && (
          <Kabar jenis="awas">
            <p>{gagal.pesan}</p>
            {gagal.kode && (
              <Link href="/kode-keluarga" className="font-bold text-cabai underline underline-offset-4">
                Cek kode keluarga
              </Link>
            )}
          </Kabar>
        )}
      </div>

      {resep.length > 0 && (
        <ul className={`mt-4 flex flex-col gap-4 ${muat ? "opacity-40" : ""}`} aria-busy={muat}>
          {resep.map((r) => (
            <KartuResep key={r.id} resep={r} />
          ))}
        </ul>
      )}

      {!tanpaBahan && (
        <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-santan from-70% to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
          <button
            type="button"
            disabled={muat}
            onClick={() => cari(filter, true)}
            className="tombol tombol-utama w-full text-xl"
          >
            <Ikon nama="ulang" className="size-7" />
            {resep.length ? "Cari Ide Lain" : "Coba Cari Lagi"}
          </button>
        </div>
      )}
    </div>
  );
}
