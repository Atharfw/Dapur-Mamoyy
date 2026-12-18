# Dapur Mamoyy

Teman masak untuk Mamoyy di HP Android. Foto, sebutkan, atau ketik bahan yang ada di dapur, lalu dapat ide masakan rumahan Indonesia lengkap dengan langkah yang bisa dicentang dan dibacakan.

Dibuat dengan Next.js 16 (App Router), TypeScript, dan Tailwind CSS 4. AI memakai Google Gemini lewat server, jadi kunci API tidak pernah sampai ke HP. Semua data (bahan, favorit, kode keluarga) tersimpan di HP sendiri lewat localStorage, tanpa database dan tanpa akun.

## Struktur folder

```
.
├── app/
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx                         Beranda
│   ├── kode-keluarga/page.tsx           Isi kode keluarga
│   ├── bahan/page.tsx                   Cek & ubah bahan
│   ├── resep/page.tsx                   Ide masakan
│   ├── resep/lihat/                     Cara masak satu resep
│   ├── favorit/page.tsx                 Resep favorit
│   └── api/
│       ├── identify-ingredients/route.ts
│       └── generate-recipes/route.ts
├── components/
│   ├── AmbilBahan.tsx                   Foto, suara, rekam
│   ├── KartuResep.tsx
│   ├── Kabar.tsx                        Kotak status (ikon + teks)
│   ├── Judul.tsx
│   ├── Ikon.tsx
│   ├── DaftarSW.tsx
│   └── useSimpanan.ts
├── lib/
│   ├── compress-image.ts                Kompres foto di HP
│   ├── storage.ts                       Simpanan localStorage
│   ├── api-client.ts                    Panggil server + pesan ramah
│   ├── types.ts
│   └── server/
│       ├── gemini.ts                    Panggil Gemini (REST)
│       ├── guard.ts                     Cek kode, asal, ukuran, batas
│       ├── rate-limit.ts
│       └── sanitize.ts
├── public/
│   ├── manifest.json
│   ├── sw.js                            Supaya bisa dibuka tanpa internet
│   ├── robots.txt
│   └── icons/
├── next.config.ts                       Header keamanan
└── .env.local                           Isi sendiri, jangan di-upload
```

## Yang perlu disiapkan

- Node.js 20.9 atau lebih baru (cek dengan `node -v`).
- API key Gemini dari https://aistudio.google.com/apikey
- Akun GitHub dan akun Vercel (gratis).

## Jalan di komputer

1. Buka terminal di folder ini, lalu pasang paket:
   ```
   npm install
   ```
2. Buat file `.env.local` di folder ini berisi tiga baris berikut:
   ```
   GEMINI_API_KEY=...
   GEMINI_MODEL=...
   GEMINI_FALLBACK_MODEL=...
   FAMILY_ACCESS_CODE=...
   ```
   Penjelasannya:
   - `GEMINI_API_KEY`: API key dari Google AI Studio.
   - `GEMINI_MODEL`: nama model Gemini yang aktif di akun kamu, misalnya `gemini-3.8-flash`. Lihat daftar di Google AI Studio. Pilih model yang bisa membaca gambar dan audio.
   - `GEMINI_FALLBACK_MODEL` (boleh dikosongkan): model cadangan yang dipakai otomatis kalau model utama sedang penuh, misalnya `gemini-3.5-flash-lite`.
   - `FAMILY_ACCESS_CODE`: kode rahasia keluarga, minimal 12 karakter. Sebaiknya 16 karakter atau lebih yang acak, misalnya hasil dari `node -e "console.log(require('crypto').randomBytes(12).toString('base64url'))"`.
3. Jalankan:
   ```
   npm run dev
   ```
4. Buka http://localhost:3000, masukkan kode keluarga, lalu coba.

Kamera dan mikrofon di HP hanya jalan lewat https, jadi untuk tes di HP pakai hasil deploy Vercel.

## Deploy ke Vercel

1. Buat repository baru (private) di GitHub, lalu upload isi folder ini. File `.env` dan `.env.local` jangan ikut, keduanya sudah diabaikan oleh `.gitignore`.
2. Masuk ke https://vercel.com, pilih **Add New > Project**, lalu pilih repository tadi. Framework akan terdeteksi otomatis sebagai Next.js.
3. Di bagian **Environment Variables**, isi `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, dan `FAMILY_ACCESS_CODE` sama seperti di `.env.local`.
4. Tekan **Deploy**. Setelah selesai kamu dapat alamat seperti `https://dapur-mamoyy.vercel.app`.
5. Kalau nanti mengganti env var, lakukan **Redeploy** supaya nilainya terpakai.

### Pengamanan yang sudah ada

- Semua permintaan ke AI wajib membawa kode keluarga. Salah 5 kali dalam 15 menit dari satu alamat, alamat itu dikunci 30 menit.
- Batas permintaan: 8 per menit dan 150 per hari per alamat, 40 per menit untuk semua orang.
- Ukuran kiriman dibatasi (foto sekitar 2 MB, daftar bahan 16 KB) dan dicek sebelum dibaca semuanya.
- Permintaan dari situs lain ditolak. Header keamanan (CSP, HSTS, anti-iframe, nosniff, izin kamera/mikrofon hanya untuk situs sendiri) dipasang di `next.config.ts`.
- Kunci API hanya ada di server. Jawaban AI dicek dan dibersihkan sebelum dikirim ke HP.

Batas di atas disimpan di memori server, jadi di Vercel berlaku per instance. Untuk perlindungan tambahan dari serangan banjir permintaan, nyalakan **Vercel Firewall**: di dashboard project buka **Firewall**, aktifkan **Attack Challenge Mode** saat diserang, atau, kalau paket Vercel kamu mendukung, buat aturan **Rate Limit** untuk path `/api/`. Pasang juga batas pemakaian (quota) di Google AI Studio supaya tagihan tidak bisa membengkak.

## Pasang di HP Android Mamoyy

1. Buka alamat Vercel tadi di **Chrome** di HP.
2. Masukkan kode keluarga sekali, lalu tekan **Simpan Kode**.
3. Tekan menu titik tiga di kanan atas Chrome, pilih **Tambahkan ke Layar Utama** (atau **Instal aplikasi**), lalu **Tambahkan**.
4. Ikon cobek hijau "Dapur Mamoyy" muncul di layar utama. Buka dari situ, tampilannya penuh seperti aplikasi biasa.
5. Saat pertama memakai Foto Bahan atau Sebutkan Bahan, izinkan akses kamera dan mikrofon.

Resep favorit tetap bisa dibuka walau sinyal sedang hilang. Mencari bahan dan ide masakan baru tetap butuh internet.

## Kalau ada masalah

- **"Kode keluarganya belum cocok"**: cek isi `FAMILY_ACCESS_CODE` di Vercel, lalu ketik ulang di halaman Kode Keluarga.
- **Muncul "Lagi ramai nih" terus**: di terminal atau log Vercel ada `gemini_http 503 ... high demand`, artinya server Gemini untuk model itu sedang penuh. Isi `GEMINI_FALLBACK_MODEL` dengan model lain, atau ganti `GEMINI_MODEL`.
- **Selalu muncul "Ada yang belum lancar"**: biasanya `GEMINI_MODEL` salah tulis atau API key belum aktif. Lihat log di Vercel (menu **Logs**), cari baris `gemini_http`.
- **Sebutkan Bahan tidak mendengar**: aplikasi akan menawarkan Rekam Suara atau Ketik saja. Pastikan izin mikrofon untuk Chrome sudah diberikan.
