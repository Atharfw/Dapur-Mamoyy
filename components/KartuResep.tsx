import Link from "next/link";
import type { Recipe } from "@/lib/types";
import { Ikon } from "./Ikon";

export function KartuResep({ resep }: { resep: Recipe }) {
  const kurang = resep.missingIngredients.length;
  return (
    <li>
      <Link
        href={`/resep/lihat?id=${encodeURIComponent(resep.id)}`}
        className="block rounded-[1.5rem_0.5rem_1.5rem_0.5rem] border-2 border-serat bg-white px-5 py-4 active:bg-tampah"
      >
        <h2 className="text-[1.5rem] leading-tight">{resep.title}</h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg text-abu">
          <span className="flex items-center gap-1.5">
            <Ikon nama="jam" className="size-6" />
            {resep.durationMinutes} menit
          </span>
          <span className="flex items-center gap-1.5">
            <Ikon nama="wajan" className="size-6" />
            {resep.difficulty}
          </span>
        </p>
        <p className="mt-3 flex items-start gap-2 text-lg">
          <Ikon nama="centang" className="mt-0.5 size-6 text-daun" />
          <span>
            <strong>Sudah ada:</strong> {resep.ownedIngredients.join(", ") || "bumbu dapur saja"}
          </span>
        </p>
        <p className="mt-1.5 flex items-start gap-2 text-lg">
          <Ikon nama={kurang ? "tambah" : "centang"} className={`mt-0.5 size-6 ${kurang ? "text-kunyit-tua" : "text-daun"}`} />
          <span>
            <strong>Perlu tambahan:</strong> {kurang ? resep.missingIngredients.join(", ") : "tidak ada"}
          </span>
        </p>
        <span className="mt-4 flex min-h-12 items-center font-bold text-daun-tua underline underline-offset-4">
          Lihat cara masak
        </span>
      </Link>
    </li>
  );
}
