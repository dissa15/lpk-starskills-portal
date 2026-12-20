# Catatan untuk tim DS — layanan rekomendasi jurusan

Form rekomendasi di website mengirim data kuesioner **dan CV (PDF)** langsung dari browser
pengunjung ke layanan DS:

```
POST https://lpk-rekomendasi-api-production.up.railway.app/predict-rekomendasi
```

Permintaan ini **tidak lewat backend Node** website, sehingga pembatasan di backend kita tidak
melindungi layanan DS. Pembatasan di sisi website (frontend) sudah dipasang — hanya PDF, maks.
2 MB — tetapi pembatasan di browser **bisa dilewati** oleh orang yang memanggil URL di atas
langsung (mis. lewat skrip). Karena itu, tolong pasang pembatasan yang sama **di server DS**
(`ds/main.py`, endpoint `/predict-rekomendasi`).

Saat ini endpoint membaca seluruh file (`await cv_file.read()`) tanpa batas ukuran, tidak
membatasi jumlah permintaan, dan CORS menerima semua situs (`allow_origins=["*"]`).

## 1. File CV: hanya PDF, maksimal 2 MB
- Tolak file **> 2 MB** dengan **HTTP 413** dan pesan jelas, mis.
  `{"detail": "Ukuran CV maksimal 2 MB"}`. Sebaiknya baca file bertahap dan berhenti begitu
  melewati 2 MB, jangan membaca seluruh file ke memori dulu.
- Tolak file **bukan PDF** dengan **HTTP 400**, mis. `{"detail": "CV harus berupa file PDF."}`.
  Cek ekstensi `.pdf`, `content_type` `application/pdf`, **dan** 5 byte pertama file `%PDF-`
  (agar file lain yang diganti nama tidak lolos).
- Website sudah menampilkan pesan dari `detail` dan pesan khusus untuk 413
  ("Ukuran CV maksimal 2 MB").

## 2. Batas permintaan per IP
- Maksimal **10 permintaan per menit** dan **50 permintaan per hari** per alamat IP.
- Bila terlampaui, balas **HTTP 429** (sertakan header `Retry-After` dalam detik).
- Website sudah menampilkan pesan "Terlalu banyak percobaan, coba lagi dalam 1 menit." untuk
  balasan 429.
- Bila layanan berjalan di balik proxy Railway, ambil IP pengunjung dari header
  `X-Forwarded-For` yang dipercaya (bukan IP proxy).
- Contoh referensi: backend website memakai pembatas sederhana di memori
  (`backend/src/middlewares/requestRateLimit.js`, 20/menit & 200/hari untuk chatbot);
  di FastAPI bisa memakai pola serupa atau pustaka seperti `slowapi`.

## 3. CORS setelah website punya domain
- Setelah website dipasang di hosting, ganti `allow_origins=["*"]` menjadi **hanya domain
  website resmi** (mis. `https://www.domain-lpk.id`), plus `http://localhost:5173` bila masih
  dibutuhkan untuk pengembangan.
- Domain hosting belum ditentukan; tim website akan mengabari setelah ada.

## Catatan lain
- CV hanya dipakai untuk analisis dan saat ini tidak disimpan oleh layanan DS (diproses di
  memori) — mohon dipertahankan. Bila opsi LLM dipakai, teks CV dikirim ke Groq; website sudah
  menampilkan pemberitahuan "CV diproses AI hanya untuk memberi rekomendasi jurusan."
- Perubahan di website tidak menyentuh kode di folder `ds/`.
