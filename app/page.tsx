"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AmbilBahan } from "@/components/AmbilBahan";
import { Ikon } from "@/components/Ikon";
import { useSimpanan } from "@/components/useSimpanan";
import { getFamilyCode, getIngredients, setPendingNote } from "@/lib/storage";

function sapaan(jam: number) {
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
}

export default function Beranda() {
  const router = useRouter();
  const [salam, setSalam] = useState("Halo");
  const [bahan] = useSimpanan(getIngredients, []);

  useEffect(() => {
    if (!getFamilyCode()) router.replace("/kode-keluarga");
    setSalam(sapaan(new Date().getHours()));
  }, [router]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-3">
        <img src="/icons/icon.svg" alt="" className="size-11" />
        <span className="text-lg font-bold text-daun-tua">Dapur Mamoyy</span>
      </div>

      <h1 className="mt-8 text-[2.125rem] leading-[1.12]">
        {salam}, Mamoyy.
      </h1>
      <p className="mt-3 text-abu">Hari ini mau masak apa? Kasih tahu dulu bahan yang ada di dapur.</p>

      <div className="mt-7">
        <AmbilBahan
          tampilan="beranda"
          onSelesai={({ catatan }) => {
            setPendingNote(catatan);
            router.push("/bahan");
          }}
        />
      </div>

      {bahan.length > 0 && (
        <Link
          href="/bahan"
          className="anyaman mt-6 flex min-h-16 items-center justify-between gap-3 rounded-2xl px-5 py-3 font-bold"
        >
          <span>Ada {bahan.length} bahan di catatan</span>
          <span className="text-daun-tua underline underline-offset-4">Lihat</span>
        </Link>
      )}

      <div className="mt-auto flex flex-col gap-2 pt-10">
        <Link href="/favorit" className="tombol justify-start gap-4 rounded-2xl bg-white/60 px-5 text-left">
          <Ikon nama="hati" className="size-8 text-cabai" isi />
          Resep Favorit
        </Link>
        <Link href="/kode-keluarga" className="flex min-h-14 items-center gap-3 px-5 text-base text-abu">
          <Ikon nama="kunci" className="size-6" />
          Ubah kode keluarga
        </Link>
      </div>
    </div>
  );
}
