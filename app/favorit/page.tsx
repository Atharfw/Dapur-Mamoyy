"use client";

import Link from "next/link";
import { Ikon } from "@/components/Ikon";
import { Judul } from "@/components/Judul";
import { KartuResep } from "@/components/KartuResep";
import { useSimpanan } from "@/components/useSimpanan";
import { getFavorites } from "@/lib/storage";

export default function Favorit() {
  const [favorit, siap] = useSimpanan(getFavorites, []);

  return (
    <div className="flex flex-1 flex-col">
      <Judul judul="Resep Favorit" />
      {siap && favorit.length === 0 && (
        <div className="anyaman mt-4 flex flex-col items-center gap-4 rounded-[1.75rem] px-6 py-10 text-center">
          <Ikon nama="hati" className="size-12 text-cabai" />
          <p className="text-xl font-bold">Belum ada resep favorit.</p>
          <p className="text-abu">Kalau ada resep yang cocok, tekan &quot;Simpan ke Favorit&quot; supaya bisa dibuka lagi di sini.</p>
          <Link href="/" className="tombol tombol-utama mt-2 w-full">
            Cari ide masakan
          </Link>
        </div>
      )}
      {favorit.length > 0 && (
        <ul className="flex flex-col gap-4">
          {favorit.map((r) => (
            <KartuResep key={r.id} resep={r} />
          ))}
        </ul>
      )}
    </div>
  );
}
