"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Ikon } from "@/components/Ikon";
import { Judul } from "@/components/Judul";
import { Kabar } from "@/components/Kabar";
import { useSimpanan } from "@/components/useSimpanan";
import { findRecipe, getFavorites, removeFavorite, saveFavorite } from "@/lib/storage";
import type { Recipe } from "@/lib/types";

function pilihSuara(): SpeechSynthesisVoice | null {
  const semua = window.speechSynthesis.getVoices();
  return semua.find((v) => v.lang === "id-ID") ?? semua.find((v) => v.lang.toLowerCase().startsWith("id")) ?? null;
}

export default function DetailResep() {
  const id = useSearchParams().get("id") ?? "";
  const [resep, setResep] = useState<Recipe | null>(null);
  const [siap, setSiap] = useState(false);
  const [selesai, setSelesai] = useState<boolean[]>([]);
  const [dibaca, setDibaca] = useState<number | null>(null);
  const [bisaBaca, setBisaBaca] = useState(false);
  const [favorit] = useSimpanan(getFavorites, []);
  const tersimpan = resep ? favorit.some((r) => r.id === resep.id) : false;

  useEffect(() => {
    const r = findRecipe(id);
    setResep(r);
    setSelesai(r ? r.steps.map(() => false) : []);
    setSiap(true);
    setBisaBaca(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [id]);

  const berhenti = useCallback(() => {
    window.speechSynthesis.cancel();
    setDibaca(null);
  }, []);

  function bacakan() {
    if (!resep) return;
    const sintesis = window.speechSynthesis;
    sintesis.cancel();
    const mulai = Math.max(0, selesai.findIndex((x) => !x));
    const suara = pilihSuara();
    resep.steps.slice(mulai).forEach((langkah, i) => {
      const nomor = mulai + i;
      const ucap = new SpeechSynthesisUtterance(`Langkah ${nomor + 1}. ${langkah}`);
      ucap.lang = "id-ID";
      ucap.rate = 0.9;
      if (suara) ucap.voice = suara;
      ucap.onstart = () => setDibaca(nomor);
      ucap.onend = () => {
        if (nomor === resep.steps.length - 1) setDibaca(null);
      };
      ucap.onerror = () => setDibaca(null);
      sintesis.speak(ucap);
    });
  }

  if (!siap) return null;

  if (!resep) {
    return (
      <div className="flex flex-1 flex-col">
        <Judul judul="Resep" kembaliKe="/resep" />
        <Kabar jenis="info">
          <p>Resepnya sudah tidak ada di HP ini.</p>
          <Link href="/" className="font-bold text-daun-tua underline underline-offset-4">
            Kembali ke beranda
          </Link>
        </Kabar>
      </div>
    );
  }

  const sudahSemua = selesai.length > 0 && selesai.every(Boolean);

  return (
    <div className="flex flex-1 flex-col">
      <Judul judul="Cara Masak" kembaliKe={tersimpan ? "/favorit" : "/resep"} utama={false} />

      <h1 className="text-[2rem] leading-tight">{resep.title}</h1>
      <p className="mt-2 flex flex-wrap gap-x-5 text-lg text-abu">
        <span className="flex items-center gap-1.5">
          <Ikon nama="jam" className="size-6" />
          {resep.durationMinutes} menit
        </span>
        <span className="flex items-center gap-1.5">
          <Ikon nama="wajan" className="size-6" />
          {resep.difficulty}
        </span>
      </p>

      <button
        type="button"
        onClick={() => (tersimpan ? removeFavorite(resep.id) : saveFavorite(resep))}
        aria-pressed={tersimpan}
        className={`tombol mt-5 rounded-[0.875rem] border-2 ${
          tersimpan ? "border-cabai bg-cabai-muda text-cabai" : "border-serat bg-white text-arang"
        }`}
      >
        <Ikon nama="hati" isi={tersimpan} className="size-7 text-cabai" />
        {tersimpan ? "Hapus dari Favorit" : "Simpan ke Favorit"}
      </button>

      <section className="mt-7">
        <h2>Sudah Ada di Dapur</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {resep.ownedIngredients.length === 0 && <li className="text-abu">Cukup bumbu dapur.</li>}
          {resep.ownedIngredients.map((b) => (
            <li key={b} className="flex items-center gap-3 text-xl">
              <Ikon nama="centang" className="size-7 text-daun" />
              <span className="capitalize">{b}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="anyaman -mx-2 mt-6 rounded-[1.5rem] px-5 py-4">
        <h2>Tambahan / Bumbu</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {resep.missingIngredients.map((b) => (
            <li key={b} className="flex items-center gap-3 text-xl font-bold">
              <Ikon nama="tambah" className="size-7 text-kunyit-tua" />
              <span>
                <span className="capitalize">{b}</span>
                <span className="ml-2 text-base font-normal text-abu">(perlu disiapkan)</span>
              </span>
            </li>
          ))}
          {resep.basicSeasonings.map((b) => (
            <li key={b} className="flex items-center gap-3 text-xl">
              <Ikon nama="centang" className="size-7 text-abu" />
              <span className="capitalize">{b}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2>Langkah Masak</h2>
          <span className="text-lg text-abu">
            {selesai.filter(Boolean).length} dari {resep.steps.length}
          </span>
        </div>

        {bisaBaca && (
          <div className="mt-4">
            {dibaca === null ? (
              <button type="button" onClick={bacakan} className="tombol tombol-kedua w-full">
                <Ikon nama="suara" />
                Bacain Langkah
              </button>
            ) : (
              <button type="button" onClick={berhenti} className="tombol tombol-bahaya w-full">
                <Ikon nama="berhenti" />
                Berhenti Membaca
              </button>
            )}
          </div>
        )}

        <ol className="mt-4 flex flex-col gap-3">
          {resep.steps.map((langkah, i) => {
            const centang = selesai[i];
            return (
              <li key={i}>
                <label
                  className={`flex cursor-pointer gap-4 rounded-2xl border-2 p-4 ${
                    dibaca === i ? "border-kunyit bg-kunyit-muda" : centang ? "border-transparent bg-daun-muda" : "border-serat bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={centang}
                    onChange={() => setSelesai((s) => s.map((v, j) => (j === i ? !v : v)))}
                  />
                  <span
                    className={`flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-extrabold peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-kunyit ${
                      centang ? "bg-daun text-white" : "border-[3px] border-daun text-daun-tua"
                    }`}
                  >
                    {centang ? <Ikon nama="centang" className="size-7" /> : i + 1}
                  </span>
                  <span className={`pt-1.5 text-[1.375rem] leading-snug ${centang ? "text-abu line-through decoration-2" : ""}`}>
                    {langkah}
                    {centang && <span className="sr-only"> (sudah)</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ol>

        {sudahSemua && (
          <div className="mt-5">
            <Kabar jenis="baik">Semua langkah sudah selesai. Selamat menikmati!</Kabar>
          </div>
        )}
      </section>
    </div>
  );
}
