# DESIGN.md — Taman Ngobrol

Panduan visual agar tampilan **Taman Ngobrol** terasa hangat, niat, bersih (*no slop*), dan konsisten di HP maupun PC.

## 1. Arah Visual
- **Tema:** *Cozy pixel-art park* (terinspirasi *Stardew Valley* — hangat, organik, tidak neon).
- **Canvas penuh (100dvh × 100vw):** Peta selalu mengisi seluruh layar di belakang UI, termasuk saat berada di layar Lobby.

## 2. Palet Warna
- **Dunia / Peta:**
  - Rumput dasar: `#78ad58` (aksen rumput gelap `#67984b`)
  - Jalan setapak / batu: `#d8be8d` / `#c2a878`
  - Air kolam: `#4f9fc9` (tepi batu `#cfc6b0`, riak `#8ad0eb`)
  - Kayu (bangku, jembatan, batang): `#8a5a32` / `#643e22`
- **UI (Floating Panels):**
  - Latar panel gelap hangat: `rgba(34, 27, 23, 0.86)`
  - Latar panel terang / bubble chat: `#f7f0e1`
  - Teks utama (di panel gelap): `#f7f0e1`
  - Teks utama (di panel terang / bubble): `#2b211b`
  - Aksen tombol utama (CTA): `#f2be54` (border `#a87323`, teks `#2b211b`)
  - Border UI halus: `rgba(247, 240, 225, 0.25)` atau `2px solid #2b211b`

## 3. Tipografi
- Gunakan font sistem yang bersih dan mudah dibaca (`system-ui, -apple-system, sans-serif`) untuk teks chat, daftar pemain, dan tombol.
- Gunakan ukuran teks minimal `14px` untuk input & chat agar tidak memicu *auto-zoom* di browser HP (iOS Safari).
- Teks nama pemain di canvas menggunakan outline/shadow tipis gelap agar selalu terbaca di atas rumput maupun batu.

## 4. Aturan Komponen UI (No Slop)
- **Tidak ada bar header/footer kaku** yang memotong area canvas. Semua kontrol berupa *floating pill* atau ikon di sudut layar.
- **Lobby:** Kartu kompak di tengah layar dengan preview kucing pixel yang besar, pemilih pola/warna/aksesori yang ringkas (ikon/chip, bukan tumpukan tombol teks panjang).
- **In-Game HUD:**
  - Kiri atas: Pill kode room (sekali klik untuk salin) + jumlah pemain (`3/8`).
  - Kanan atas: Tombol ikon minimal (Minimap, Chat Drawer + badge belum dibaca, Host Settings).
  - Bawah tengah: Input chat melayang (semi-transparan sampai difokuskan) + baris kecil tombol emote cepat.
- **Drawer Samping:** Riwayat chat dan daftar pemain tersembunyi di *slide-out drawer* agar tidak memenuhi layar HP.
- **Hindari:** Gradient neon, *drop shadow* kabur berlebihan, tombol warna-warni acak, atau teks instruksi panjang di layar utama.

## 5. Animasi & Umpan Balik
- **Penanda gerak:** Lingkaran/jejak kaki tipis yang memudar saat pemain tap/klik tujuan di peta.
- **Status kucing:** Bubble `...` kecil saat mengetik, animasi ekor goyang saat diam, dan posisi *loaf* saat duduk.
- **Toast notification:** Muncul di atas tengah selama ~2.5 detik untuk info sistem (bergabung, keluar, link tersalin, error), lalu menghilang halus.