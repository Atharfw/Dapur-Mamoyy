export default function Beranda() {
  return (
    <section className="flex flex-1 flex-col gap-6 pt-6">
      <h1>Dapur Mamoyy</h1>
      <p className="text-abu">Halaman beranda lengkap dibuat di tahap tiga.</p>
      <button type="button" className="tombol tombol-utama">Contoh tombol utama</button>
      <button type="button" className="tombol tombol-kedua">Contoh tombol kedua</button>
      <input className="kolom" placeholder="Contoh kolom isian" aria-label="Contoh kolom isian" />
      <div className="anyaman h-24 rounded-2xl" />
    </section>
  );
}
