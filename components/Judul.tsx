import Link from "next/link";
import { Ikon } from "./Ikon";

export function Judul({ judul, kembaliKe = "/", utama = true }: { judul: string; kembaliKe?: string; utama?: boolean }) {
  const Tag = utama ? "h1" : "p";
  return (
    <header className="mb-5 flex items-center gap-2">
      <Link
        href={kembaliKe}
        className="-ml-2 flex min-h-14 items-center gap-1 rounded-xl px-2 font-bold text-daun-tua"
      >
        <Ikon nama="kembali" />
        <span>Kembali</span>
      </Link>
      <Tag className="ml-auto text-right text-xl font-extrabold">{judul}</Tag>
    </header>
  );
}
