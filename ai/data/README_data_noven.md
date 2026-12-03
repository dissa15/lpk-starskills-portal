# intent_dataset_noven.csv

- **Jenis data:** DUMMY, bukan pertanyaan pengunjung asli.
- **Cara pembuatan:** kalimat ditulis dengan bantuan AI (Claude) atas permintaan Noven, dengan meniru gaya formal, santai, singkatan, dan salah ketik ringan. AI sudah melihat seluruh `intent_dataset.csv`, termasuk kalimat yang menjadi data uji. Belum ditinjau manusia sampai kotak di bawah dicentang.
- **Isi:** 144 baris, 8 intent, 18 kalimat per intent. Pemisah koma (sama dengan `intent_dataset.csv`), id N001 sampai N144.
- **Kolom source:** `dummy-manual-2` sesuai rencana awal. Nama ini mengandung kata "manual" padahal dibantu AI. Usulan: ganti menjadi `dummy-ai-assisted`, atau tulis ulang kalimatnya sendiri.
- **Pengecekan otomatis:** tidak ada kalimat yang sama (setelah huruf kecil dan tanpa tanda baca) dengan `intent_dataset.csv`, dan tidak ada duplikat di dalam berkas ini.

- [ ] Sudah ditinjau Noven
- [ ] Sudah ditinjau Belinda

## Hal yang perlu disepakati
- Durasi pelatihan: di data lama ada di `tanya_program` (D013 sampai D015) dan di `tanya_jadwal_biaya` (D071).
- Uang transport dan uang saku dimasukkan ke `tanya_fasilitas_sertifikat`. Profil LPK menyebut uang transport, tetapi KB12 belum memuatnya.
- Berkas ini belum dipakai oleh `sika/train.py`. Untuk melatih ulang, gabungkan dulu dengan `intent_dataset.csv` (usulan, tidak dilakukan otomatis).
