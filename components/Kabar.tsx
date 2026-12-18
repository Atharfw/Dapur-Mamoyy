import { Ikon, type NamaIkon } from "./Ikon";

type Jenis = "tunggu" | "baik" | "awas" | "info";

const GAYA: Record<Jenis, { kelas: string; ikon: NamaIkon }> = {
  tunggu: { kelas: "bg-kunyit-muda border-kunyit", ikon: "wajan" },
  baik: { kelas: "bg-daun-muda border-daun", ikon: "centang" },
  awas: { kelas: "bg-cabai-muda border-cabai", ikon: "awas" },
  info: { kelas: "bg-tampah border-serat", ikon: "info" },
};

export function Kabar({ jenis, children }: { jenis: Jenis; children: React.ReactNode }) {
  const gaya = GAYA[jenis];
  return (
    <div
      role={jenis === "awas" ? "alert" : "status"}
      aria-live="polite"
      className={`flex items-start gap-3 rounded-2xl border-l-[6px] px-4 py-3.5 ${gaya.kelas}`}
    >
      <Ikon nama={gaya.ikon} className={`mt-0.5 size-7 ${jenis === "tunggu" ? "animate-goyang" : ""}`} />
      <div className="min-w-0 flex-1 text-lg leading-snug">{children}</div>
    </div>
  );
}
