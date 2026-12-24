# PRD Taman Ngobrol

Draf v2, 24 Desember 2026

## Ringkasan
Ruang obrolan virtual bergaya cozy untuk HP dan PC. Pemain berperan sebagai **kucing pixel** yang bisa berjalan bebas di taman luas dengan berbagai zona nongkrong, dan mengobrol lewat bubble sementara. Koneksi memakai konsep P2P (WebRTC/PeerJS) dengan salah satu pemain sebagai host, tanpa akun dan tanpa server penyimpanan pesan.

## Target Versi 1
- Teman bisa berkumpul lewat kode atau link, tanpa akun.
- Pesan dan posisi tidak disimpan di server milik aplikasi.
- Kustomisasi kucing yang menarik dan mudah ditambah.
- Pengalaman UI bersih, fokus ke layar permainan (*full-bleed canvas*), nyaman dan ringan di HP maupun PC.

## Fitur Utama

| Area | Kebutuhan |
| --- | --- |
| Lobby | Latar belakang *live* taman yang bergerak halus; isi nama, pilih **pola bulu, warna bulu, dan aksesori kucing**, lalu buat atau gabung room. |
| Avatar Kucing | Sprite pixel kucing dengan animasi jalan, ekor goyang, kedip mata, mode duduk/loaf, dan indikator sedang mengetik (`...`). |
| Gerak & Kamera | Peta luas (~960×640) dengan kamera halus mengikuti pemain; WASD/panah di PC, tap tujuan dengan penanda jejak kaki di HP. |
| Peta (Zona) | Satu taman besar dengan beberapa area: Alun-alun Air Mancur (spawn), Kolam Koi & Jembatan, Api Unggun, dan Area Piknik. |
| Minimap | Radar sudut kecil (bisa disembunyikan) yang menampilkan titik posisi pemain lain. |
| Chat & Emote | Bubble sementara di atas kucing, input melayang di bawah layar, tombol emote cepat (lambai, hati, tidur, duduk), dan panel riwayat geser (*slide-out drawer*). |
| Host & Moderasi | Undang lewat kode/link satu klik, bisukan (bisa juga *local mute* oleh tamu), keluarkan, kunci room. |
| QoL | Shortcut `/` atau `Enter` untuk chat, `Esc` untuk tutup chat/panel, notifikasi toast non-intrusif (tanpa `alert()`), spawn acak di sekitar air mancur agar tidak bertumpuk. |
| Penyimpanan | Nama, tampilan kucing, dan preferensi audio/UI disimpan di perangkat (`localStorage`). |

## Arsitektur
- Topologi bintang: semua pemain tersambung ke host, host memvalidasi posisi dan meneruskan pesan.
- PeerJS (WebRTC) untuk koneksi; server signaling hanya mempertemukan perangkat.
- Data yang dikirim: bergabung (nama, tampilan kucing), gerak (posisi, arah, status duduk/mengetik), emote, dan chat.
- Prototipe memakai HTML Canvas biasa dalam satu file (`index.html`).

## Batasan dan Aturan
- Maksimal 8 pemain per room.
- Chat maksimal 100 karakter, dengan jeda antarpesan (*rate limit*) untuk tamu.
- Room ditutup jika host keluar.
- Alamat IP bisa terlihat pada koneksi P2P, jadi kode hanya dibagikan ke orang tepercaya.
- Tanpa akun, pemain yang dikeluarkan bisa masuk lagi kecuali room dikunci.

## Status
Prototipe awal (`index (2).html`) sudah ada dengan avatar chibi manusia dan peta statis 320×224, belum diuji lintas jaringan. TURN server pribadi belum dipasang.

## Langkah Berikutnya
1. Finalisasi desain sprite kucing pixel (pola, warna, aksesori, animasi idle/jalan/duduk).
2. Perluas ukuran peta ke ~960×640 beserta sistem kamera dan minimap.
3. Rombak UI ke gaya *floating HUD* *full-canvas* + *toast notifications*.
4. Uji di dua tab, lalu di HP dan PC pada jaringan berbeda.
5. Pasang TURN server dan tambahkan alur sambung ulang yang rapi.
6. Pertimbangkan pindah host otomatis (*host migration*) dan efek suara ringan.

## Kriteria Selesai
- Dua perangkat di jaringan berbeda bisa bergabung, berjalan di peta luas dengan kamera halus, melihat indikator mengetik, dan chat.
- Bisukan, keluarkan, dan kunci room berfungsi tanpa popup `alert()` browser.
- Tampilan lobby dan in-game rapi, responsif, dan nyaman dipakai di HP maupun PC.