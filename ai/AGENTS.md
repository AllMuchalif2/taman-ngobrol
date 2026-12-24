# AGENTS.md — Taman Ngobrol

File ini adalah aturan wajib untuk AI coding dan developer saat menulis atau mengubah kode **Taman Ngobrol**.

## 1. Struktur & Arsitektur Kode
- **Single-file app:** Pertahankan seluruh aplikasi dalam satu file `index.html` kecuali diminta sebaliknya.
- **Zero extra dependencies:** Jangan menambahkan library/framework eksternal (tanpa React, Tailwind, Phaser, jQuery). Hanya gunakan **PeerJS** via CDN.
- **Pemisahan section yang jelas:** Kelompokkan JavaScript dengan komentar pembatas yang rapi:
  1. `// === CONFIG & CONSTANTS ===` (palet warna, ukuran peta, daftar zona & collision)
  2. `// === STATE ===` (data pemain, koneksi, input, kamera, partikel)
  3. `// === NETWORK (PeerJS) ===` (host/guest logic, validasi pesan, rate limit)
  4. `// === INPUT & QOL ===` (keyboard, pointer/tap-to-move, shortcuts)
  5. `// === SPRITE & MAP RENDER ===` (fungsi gambar kucing, tile/zona, bubble, minimap)
  6. `// === UI & TOASTS ===` (binding DOM, drawer chat, toast notification)
  7. `// === MAIN LOOP ===` (update fisika/kamera + render via `requestAnimationFrame`)

## 2. Gaya Penulisan Kode
- Gunakan penamaan yang jelas dan singkat dalam Bahasa Inggris atau Indonesia secara konsisten (`camelCase` untuk fungsi/variabel, `UPPER_SNAKE_CASE` untuk konstanta).
- Hindari duplikasi logika; buat helper kecil untuk hal yang berulang (mis. `rect()`, `clamp()`, `toast()`).
- Jangan menulis komentar basa-basi. Komentar hanya untuk menjelaskan alasan logika non-obvious (mis. rumus offset kamera atau collision).
- Jangan meninggalkan *dead code*, variabel tak terpakai, atau `console.log` sisa debugging.

## 3. Performa & Jaringan (Wajib Ringan)
- **Target 60 FPS di HP menengah ke bawah.**
- **Jangan manipulasi DOM di dalam `requestAnimationFrame`.** Update DOM hanya saat ada event (chat masuk, pemain join/leave, tombol diklik).
- Gunakan `ctx.imageSmoothingEnabled = false` dan `Math.round()` pada koordinat render agar pixel art tetap tajam.
- **Throttle pengiriman posisi:** Kirim paket `move` maksimal setiap ~80–100 ms dan hanya jika posisi atau status benar-benar berubah.
- Gunakan `delta time` yang di-clamp (`Math.min(dt, 50)`) agar kecepatan gerak sama di semua refresh rate layar.
- Batasi jumlah riwayat chat di DOM (maks. 100 baris) dan jumlah partikel aktif (daun jatuh, riak air).

## 4. Aturan QoL & Error Handling
- **Dilarang menggunakan `alert()`, `confirm()`, atau `prompt()`.** Gunakan *toast notification* atau panel inline.
- Validasi semua input dari jaringan di sisi host (`clean()`, batas karakter, cek collision `free()`).
- Jangan biarkan error jaringan membuat layar macet; tampilkan pesan jelas dan opsi coba lagi.