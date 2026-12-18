"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FRIENDLY, identifyFromAudio, identifyFromImage, identifyFromText, type ApiResult } from "@/lib/api-client";
import { blobToBase64Data, compressImage } from "@/lib/compress-image";
import { addIngredients } from "@/lib/storage";
import type { IdentifyResult } from "@/lib/types";
import { Ikon } from "./Ikon";
import { Kabar } from "./Kabar";

type Pengenal = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type Keadaan =
  | { tahap: "diam" }
  | { tahap: "proses"; pesan: string }
  | { tahap: "dengar"; teks: string }
  | { tahap: "rekam"; detik: number }
  | { tahap: "cadangan"; pesan: string }
  | { tahap: "gagal"; pesan: string; kodeSalah?: boolean };

const BATAS_REKAM = 25;

export type HasilAmbil = { jumlahBaru: number; catatan: string };

function buatPengenal(): Pengenal | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Pengenal; webkitSpeechRecognition?: new () => Pengenal };
  const Kelas = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Kelas ? new Kelas() : null;
}

function pilihFormatRekam(): string {
  const daftar = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return daftar.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

export function AmbilBahan({ tampilan, onSelesai }: { tampilan: "beranda" | "bahan"; onSelesai: (h: HasilAmbil) => void }) {
  const [keadaan, setKeadaan] = useState<Keadaan>({ tahap: "diam" });
  const inputFoto = useRef<HTMLInputElement>(null);
  const pengenal = useRef<Pengenal | null>(null);
  const teksDengar = useRef("");
  const perekam = useRef<MediaRecorder | null>(null);
  const pewaktu = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      pengenal.current?.abort();
      if (perekam.current?.state === "recording") perekam.current.stop();
      if (pewaktu.current) window.clearInterval(pewaktu.current);
    };
  }, []);

  const sibuk = keadaan.tahap === "proses" || keadaan.tahap === "dengar" || keadaan.tahap === "rekam";

  async function olahHasil(janji: Promise<ApiResult<IdentifyResult>>) {
    const hasil = await janji;
    if (!hasil.ok) {
      setKeadaan({ tahap: "gagal", pesan: FRIENDLY[hasil.reason], kodeSalah: hasil.reason === "kode" });
      return;
    }
    const bahan = Array.isArray(hasil.data.ingredients) ? hasil.data.ingredients.filter((x) => typeof x === "string") : [];
    const catatan = typeof hasil.data.note === "string" ? hasil.data.note : "";
    if (bahan.length === 0) {
      setKeadaan({
        tahap: "gagal",
        pesan: catatan || "Bahannya belum kelihatan jelas. Coba foto lagi di tempat yang lebih terang, ya.",
      });
      return;
    }
    const jumlahBaru = addIngredients(bahan);
    setKeadaan({ tahap: "diam" });
    onSelesai({ jumlahBaru, catatan });
  }

  async function saatPilihFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const berkas = e.target.files?.[0];
    e.target.value = "";
    if (!berkas) return;
    setKeadaan({ tahap: "proses", pesan: "Sebentar ya, lagi lihat bahan-bahannya..." });
    let data: string;
    try {
      data = await compressImage(berkas);
    } catch {
      setKeadaan({ tahap: "gagal", pesan: "Fotonya belum bisa dibuka. Coba ambil foto lagi, ya." });
      return;
    }
    await olahHasil(identifyFromImage(data));
  }

  function mulaiDengar() {
    const p = buatPengenal();
    if (!p) {
      setKeadaan({ tahap: "cadangan", pesan: "HP ini belum bisa langsung mendengar. Bisa rekam suara atau ketik saja, ya." });
      return;
    }
    pengenal.current = p;
    teksDengar.current = "";
    p.lang = "id-ID";
    p.interimResults = true;
    p.continuous = true;
    p.maxAlternatives = 1;
    let adaMasalah = "";
    p.onresult = (ev) => {
      let teks = "";
      for (let i = 0; i < ev.results.length; i++) teks += ev.results[i][0].transcript + " ";
      teksDengar.current = teks.trim();
      setKeadaan({ tahap: "dengar", teks: teksDengar.current });
    };
    p.onerror = (ev) => {
      adaMasalah = ev.error;
    };
    p.onend = () => {
      pengenal.current = null;
      const teks = teksDengar.current;
      if (teks) {
        setKeadaan({ tahap: "proses", pesan: "Sebentar ya, lagi catat bahan-bahannya..." });
        void olahHasil(identifyFromText(teks));
      } else if (adaMasalah === "not-allowed" || adaMasalah === "service-not-allowed") {
        setKeadaan({ tahap: "cadangan", pesan: "Mikrofonnya belum diizinkan. Bisa ketik saja, ya." });
      } else if (adaMasalah && adaMasalah !== "no-speech" && adaMasalah !== "aborted") {
        setKeadaan({ tahap: "cadangan", pesan: "Suaranya belum tertangkap. Coba rekam suara atau ketik saja, ya." });
      } else {
        setKeadaan({ tahap: "cadangan", pesan: "Belum ada suara yang terdengar. Mau coba lagi?" });
      }
    };
    try {
      p.start();
      setKeadaan({ tahap: "dengar", teks: "" });
    } catch {
      setKeadaan({ tahap: "cadangan", pesan: "Suaranya belum bisa didengar. Coba rekam suara atau ketik saja, ya." });
    }
  }

  function selesaiDengar() {
    pengenal.current?.stop();
  }

  async function mulaiRekam() {
    const format = pilihFormatRekam();
    if (!navigator.mediaDevices?.getUserMedia || !format) {
      setKeadaan({ tahap: "cadangan", pesan: "HP ini belum bisa merekam suara. Ketik saja bahannya, ya." });
      return;
    }
    let aliran: MediaStream;
    try {
      aliran = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setKeadaan({ tahap: "cadangan", pesan: "Mikrofonnya belum diizinkan. Ketik saja bahannya, ya." });
      return;
    }
    const potongan: Blob[] = [];
    const r = new MediaRecorder(aliran, { mimeType: format, audioBitsPerSecond: 32000 });
    perekam.current = r;
    r.ondataavailable = (ev) => {
      if (ev.data.size) potongan.push(ev.data);
    };
    r.onstop = async () => {
      aliran.getTracks().forEach((t) => t.stop());
      if (pewaktu.current) window.clearInterval(pewaktu.current);
      const blob = new Blob(potongan, { type: format });
      if (blob.size < 1000) {
        setKeadaan({ tahap: "cadangan", pesan: "Rekamannya terlalu pendek. Mau coba lagi?" });
        return;
      }
      setKeadaan({ tahap: "proses", pesan: "Sebentar ya, lagi dengarkan rekamannya..." });
      const data = await blobToBase64Data(blob);
      await olahHasil(identifyFromAudio(data, format.split(";")[0]));
    };
    r.start();
    let detik = 0;
    setKeadaan({ tahap: "rekam", detik });
    pewaktu.current = window.setInterval(() => {
      detik += 1;
      if (detik >= BATAS_REKAM) {
        r.stop();
        return;
      }
      setKeadaan({ tahap: "rekam", detik });
    }, 1000);
  }

  function selesaiRekam() {
    if (perekam.current?.state === "recording") perekam.current.stop();
  }

  const besar = tampilan === "beranda";

  return (
    <div className="flex flex-col gap-4">
      <input ref={inputFoto} type="file" accept="image/*" className="hidden" onChange={saatPilihFoto} />

      {keadaan.tahap === "proses" && <Kabar jenis="tunggu">{keadaan.pesan}</Kabar>}

      {keadaan.tahap === "gagal" && (
        <Kabar jenis="awas">
          <p>{keadaan.pesan}</p>
          {keadaan.kodeSalah && (
            <Link href="/kode-keluarga" className="mt-1 inline-block font-bold text-cabai underline underline-offset-4">
              Cek kode keluarga
            </Link>
          )}
        </Kabar>
      )}

      {keadaan.tahap === "dengar" && (
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-daun-muda px-5 py-6 text-center">
          <span className="animate-denyut flex size-20 items-center justify-center rounded-full bg-daun text-white">
            <Ikon nama="mik" className="size-10" />
          </span>
          <p className="text-xl font-bold">Silakan sebutkan bahannya</p>
          <p className="min-h-[3.2em] text-lg text-abu">
            {keadaan.teks || "Contoh: tempe, kangkung, telur, cabai"}
          </p>
          <button type="button" onClick={selesaiDengar} className="tombol tombol-utama w-full">
            <Ikon nama="centang" />
            Sudah, itu saja
          </button>
        </div>
      )}

      {keadaan.tahap === "rekam" && (
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-cabai-muda px-5 py-6 text-center">
          <span className="animate-denyut flex size-20 items-center justify-center rounded-full bg-cabai text-white">
            <Ikon nama="rekam" isi className="size-10" />
          </span>
          <p className="text-xl font-bold">Lagi merekam... {BATAS_REKAM - keadaan.detik} detik lagi</p>
          <p className="text-lg text-abu">Sebutkan bahan-bahannya pelan-pelan.</p>
          <button type="button" onClick={selesaiRekam} className="tombol tombol-utama w-full">
            <Ikon nama="berhenti" />
            Selesai merekam
          </button>
        </div>
      )}

      {keadaan.tahap === "cadangan" && (
        <div className="flex flex-col gap-3 rounded-3xl bg-tampah p-4">
          <Kabar jenis="info">{keadaan.pesan}</Kabar>
          <button type="button" onClick={mulaiDengar} className="tombol tombol-kedua">
            <Ikon nama="ulang" />
            Coba dengar lagi
          </button>
          <button type="button" onClick={mulaiRekam} className="tombol tombol-kedua">
            <Ikon nama="rekam" />
            Rekam suara
          </button>
          <Link href="/bahan#ketik" className="tombol tombol-kedua">
            <Ikon nama="pensil" />
            Ketik saja
          </Link>
        </div>
      )}

      {keadaan.tahap !== "dengar" && keadaan.tahap !== "rekam" && (
        <div className={besar ? "flex flex-col gap-4" : "grid grid-cols-2 gap-3"}>
          <button
            type="button"
            disabled={sibuk}
            onClick={() => inputFoto.current?.click()}
            className={besar ? "tombol tombol-utama min-h-24 justify-start gap-4 px-6 text-xl" : "tombol tombol-kedua gap-2 px-3"}
          >
            <Ikon nama="kamera" className={besar ? "size-10" : "size-7"} />
            <span className="text-left">
              {besar ? "Foto Bahan" : "Foto lagi"}
              {besar && <span className="block text-base font-normal opacity-90">Pakai kamera atau galeri</span>}
            </span>
          </button>
          <button
            type="button"
            disabled={sibuk}
            onClick={mulaiDengar}
            className={`tombol tombol-kedua ${besar ? "min-h-20 justify-start gap-4 px-6 text-xl" : "gap-2 px-3"}`}
          >
            <Ikon nama="mik" className={besar ? "size-9" : "size-7"} />
            {besar ? "Sebutkan Bahan" : "Sebut lagi"}
          </button>
          {besar && (
            <Link href="/bahan#ketik" className="tombol tombol-kedua min-h-20 justify-start gap-4 px-6 text-xl">
              <Ikon nama="pensil" className="size-9" />
              Ketik Bahan
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
