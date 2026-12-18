# Dapur Mamoyy

Asisten dapur pribadi untuk Mamoyy: foto atau sebutkan bahan yang ada, lalu dapat ide masakan rumahan Indonesia.

Next.js 16 (App Router) + TypeScript + Tailwind CSS 4, AI dari Google Gemini lewat server, data disimpan di HP (localStorage).

## Struktur folder

```
dapur-mamoyy/
├── app/
│   ├── layout.tsx                      tahap 1
│   ├── globals.css                     tahap 1
│   ├── page.tsx                        beranda (tahap 3)
│   ├── kode-keluarga/page.tsx          tahap 3
│   ├── bahan/page.tsx                  tahap 3
│   ├── resep/page.tsx                  tahap 3
│   ├── resep/[id]/page.tsx             tahap 3
│   ├── favorit/page.tsx                tahap 3
│   └── api/
│       ├── identify-ingredients/route.ts   tahap 2
│       └── generate-recipes/route.ts       tahap 2
├── components/                         tahap 3
├── lib/
│   ├── types.ts                        tahap 2
│   ├── compress-image.ts               tahap 2
│   ├── storage.ts                      tahap 2
│   ├── api-client.ts                   tahap 2
│   └── server/
│       ├── gemini.ts                   tahap 2
│       ├── guard.ts                    tahap 2
│       ├── sanitize.ts                 tahap 2
│       └── rate-limit.ts               tahap 2
├── public/
│   ├── manifest.json
│   ├── robots.txt
│   ├── sw.js                           tahap 4
│   └── icons/
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── package.json
└── .env.example
```

Panduan jalan di lokal, isi env, deploy ke Vercel, dan pasang di HP ada di tahap 4.
