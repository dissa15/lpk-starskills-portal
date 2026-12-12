# Dokumentasi AI: Intent Classifier SIKA (DRAF)

Capstone Asah 2026, tim A26-CS127, LPK Star Skills Innovations.

> **Status: draf.** Ditulis oleh Noven dengan bantuan AI assistant (Claude). Isinya memuat masalah, sumber data, preprocessing, perbandingan model, dan hasil evaluasi untuk **intent classifier**. Bagian retrieval, RAG, Gemini, dan prompt SIKA ditulis oleh Belinda di dokumen lain. Semua angka di sini berasal dari `notebooks/intent_classifier_sika.ipynb`, `notebooks/intent_cnn_noven.ipynb`, dan hasil `pytest`, dan dapat diulang dengan langkah di bagian 7.

## 1. Masalah dan tujuan

LPK Star Skills Innovations menerima banyak pertanyaan berulang dari calon peserta (jadwal, syarat, program) yang sering terlambat dijawab di luar jam operasional karena masih ditangani admin secara manual. Asisten virtual **SIKA** dibuat untuk menjawab pertanyaan itu setiap saat.

Sebelum menjawab, SIKA perlu tahu **jenis pertanyaannya**, karena tiap jenis ditangani berbeda: dijawab dari Knowledge Base, ditolak, diarahkan ke kuis, atau dialihkan ke admin. Tugas model ini adalah mengklasifikasikan satu kalimat pengunjung ke salah satu dari 8 intent, lalu `IntentRouter` menentukan aksinya.

| Intent | Aksi (`action`) |
|---|---|
| tanya_program, tanya_syarat_pendaftaran, tanya_jadwal_biaya, tanya_fasilitas_sertifikat | answer_with_rag |
| minta_rekomendasi_jurusan | redirect_quiz |
| tanya_kontak_lokasi | show_contact_whatsapp |
| sapaan_penutup | greet |
| di_luar_konteks | refuse_politely |
| confidence di bawah 0,25 (intent apa pun) | handoff_admin |

Batasan SIKA: tidak mendaftarkan peserta, tidak merekomendasikan jurusan sendiri (diarahkan ke kuis tim Data Science), dan tidak menjawab informasi yang belum terverifikasi dari sumber resmi LPK.

Model intent **dibuat dan dilatih sendiri dari data tim**, tanpa model pretrained. Model siap pakai (embedding, LLM) hanya dipakai untuk fitur tambahan RAG.

## 2. Sumber data

Seluruh data adalah **data dummy**. Belum ada pertanyaan pengunjung asli.

| Berkas | Jumlah | Kolom `source` | Cara pembuatan |
|---|---|---|---|
| `data/intent_dataset.csv` | 224 kalimat, 8 intent, masing-masing 28 | `dummy-manual` | Ditulis manual oleh tim berdasarkan profil resmi LPK. Gaya bahasa cenderung seragam |
| `data/intent_dataset_noven.csv` | 144 kalimat, 8 intent, masing-masing 18 | `dummy-manual-2` | Ditulis dengan bantuan AI (Claude) atas permintaan Noven, meniru gaya formal, santai, singkatan, dan salah ketik ringan. **Belum ditinjau manusia** dan **tidak dipakai** untuk model utama. Penjelasan lengkap di `data/README_data_noven.md` |
| `data/knowledge_base.csv` | 17 entri | tidak ada | Disusun dari profil resmi LPK, dipakai untuk RAG (bukan untuk melatih intent) |

Pembagian data model utama: **stratified 80/20** dengan `random_state=42`, menghasilkan **179 data latih** dan **45 data uji**. Data uji tidak disentuh sampai evaluasi akhir.

## 3. Preprocessing

Dilakukan oleh `sika/preprocess.py` (harus sama persis antara saat melatih dan saat melayani).

1. Huruf kecil.
2. Hapus tanda baca (hanya huruf, angka, dan spasi yang dipertahankan).
3. Normalisasi singkatan dan kata gaul umum, misalnya `nggak` menjadi `tidak`, `aja` menjadi `saja`, `wa` menjadi `whatsapp`, `makasih` menjadi `terima kasih`.
4. Rapikan spasi.

Kata sapaan seperti "kak" sengaja tidak dibuang karena menjadi petunjuk intent `sapaan_penutup`. Pesan yang kosong setelah preprocessing dianggap `invalid_input`.

**Fitur:** TF-IDF di dalam pipeline (kosakata hanya dipelajari dari data latih, sehingga tidak ada kebocoran data), gabungan **n-gram kata (1,2)** dan **n-gram karakter `char_wb` (2,4)**. N-gram karakter dipilih karena kalimat pendek, ada salah ketik, dan bahasa campur santai dan formal.

## 4. Perbandingan model

Metrik yang sama untuk semua model: **macro-F1** (dan akurasi), pada data latih yang sama, dengan split dan `random_state=42`.

### 4.1 Konfigurasi TF-IDF (validasi silang 5-fold x3 pada 179 data latih)

| Model | CV macro-F1 | Std | CV akurasi |
|---|---|---|---|
| TF-IDF kata+karakter + Linear SVM | 0,7184 | 0,0796 | 0,7263 |
| TF-IDF karakter + Linear SVM | 0,7148 | 0,0622 | 0,7226 |
| TF-IDF kata+karakter + Logistic Regression | 0,7068 | 0,0790 | 0,7170 |
| TF-IDF karakter + Logistic Regression | 0,6940 | 0,0737 | 0,7038 |
| TF-IDF kata + Linear SVM | 0,6656 | 0,0889 | 0,6779 |
| TF-IDF kata + Logistic Regression | 0,6604 | 0,0884 | 0,6723 |
| TF-IDF kata + Multinomial NB | 0,6443 | 0,0778 | 0,6556 |

Fitur gabungan kata dan karakter konsisten lebih baik daripada fitur kata saja. Selisih antar model teratas kecil dibanding simpangan bakunya (sekitar 0,06 sampai 0,08), jadi urutan tiga teratas tidak boleh dianggap pasti.

### 4.2 Tuning (GridSearchCV pada Logistic Regression kata+karakter)

Ruang pencarian: n-gram karakter (2,4), (2,5), (3,5); C = 1, 5, 10, 50, 100; `class_weight` = None atau balanced.
Hasil terbaik: **C=1, class_weight=balanced, n-gram karakter (2,4)** dengan **CV macro-F1 0,7203**, naik 0,0136 dari 0,7068 sebelum tuning.

Logistic Regression dipilih sebagai model utama, bukan Linear SVM, karena selisih skornya kecil dan Logistic Regression memberi **probabilitas**, yang dibutuhkan aturan "confidence rendah dialihkan ke admin".

### 4.3 Model pembanding dari nol: CNN teks

Dua jaringan saraf dilatih dari nol (embedding acak, tanpa pretrained) di `notebooks/intent_cnn_noven.ipynb`, memakai data, preprocessing, split, dan CV yang sama.

Arsitektur: Embedding (48) lalu tiga Conv1D paralel (48 filter; ukuran kernel 2, 3, 4 untuk karakter dan 1, 2, 3 untuk kata), global max pooling, Dropout 0,4, Dense 64 (ReLU), Dropout 0,3, softmax 8 kelas. Optimizer Adam (0,003), 40 epoch, batch 16, seed 42. Panjang urutan 80 (karakter) dan 16 (kata).

| Model | CV macro-F1 | Std | Uji macro-F1 | Uji akurasi |
|---|---|---|---|---|
| TF-IDF + Logistic Regression (model utama) | 0,7203 | 0,0750 | 0,7367 | 0,7333 |
| CNN kata (dari nol) | 0,6364 | 0,0671 | 0,7249 | 0,7333 |
| CNN karakter (dari nol) | 0,5669 | 0,0910 | 0,5441 | 0,5556 |

CNN kata hampir menyamai model utama di data uji, tetapi lebih rendah di validasi silang (0,636 dibanding 0,720). Dengan hanya 45 data uji, selisih 0,012 itu setara kurang dari satu prediksi, jadi tidak cukup untuk menyimpulkan bahwa keduanya setara.

### 4.4 Keputusan

Model utama tetap **TF-IDF kata+karakter + Logistic Regression (C=1, balanced, n-gram karakter (2,4))**: skor validasi silang tertinggi di antara model yang dibandingkan, dapat memberi probabilitas, ringan untuk dilayani, dan cepat dilatih ulang.

### 4.5 Eksperimen tambahan: ditambah data baru (jangan dipakai sebagai klaim peningkatan)

Data latih ditambah `intent_dataset_noven.csv` (323 data latih), data uji tetap 45 kalimat yang sama.

| Model | Uji macro-F1 |
|---|---|
| TF-IDF + Logistic Regression | 0,7744 |
| CNN kata | 0,7986 |
| CNN karakter | 0,6283 |

Data tambahan dibuat dengan bantuan AI yang sudah melihat seluruh dataset lama, termasuk kalimat yang menjadi data uji. Kenaikan ini bisa terlalu optimis dan perlu diuji dengan pertanyaan pengunjung asli.

## 5. Hasil evaluasi

### 5.1 Data uji model utama (45 kalimat)

**Akurasi 0,7333, macro-F1 0,7367.**

| Intent | Precision | Recall | F1 | Jumlah |
|---|---|---|---|---|
| di_luar_konteks | 1,000 | 0,600 | 0,750 | 5 |
| minta_rekomendasi_jurusan | 0,556 | 1,000 | 0,714 | 5 |
| sapaan_penutup | 1,000 | 0,833 | 0,909 | 6 |
| tanya_fasilitas_sertifikat | 0,667 | 0,333 | 0,444 | 6 |
| tanya_jadwal_biaya | 0,833 | 0,833 | 0,833 | 6 |
| tanya_kontak_lokasi | 0,800 | 0,800 | 0,800 | 5 |
| tanya_program | 0,444 | 0,667 | 0,533 | 6 |
| tanya_syarat_pendaftaran | 1,000 | 0,833 | 0,909 | 6 |

### 5.2 Analisis kesalahan

Dari 45 kalimat uji, 12 salah diprediksi. Pola yang terlihat:
- **Fasilitas dan sertifikat sering dianggap tanya_program.** Empat dari enam kalimat `tanya_fasilitas_sertifikat` diprediksi `tanya_program` (instruktur, fasilitas, pelatihan CV, dan manfaat pelatihan). Akibatnya recall kelas ini hanya 0,333 dan precision `tanya_program` rendah (0,444). Kedua intent memang sama-sama menanyakan hal tentang pelatihan dan batasnya tipis.
- **Kalimat sangat pendek rawan salah**, misalnya "Permisi, mau tanya" (seharusnya sapaan) diprediksi `tanya_kontak_lokasi`.
- **Pertanyaan di luar konteks yang memakai kata mirip kosakata LPK** ikut salah: "Obat sakit kepala yang bagus apa?" dan "Ceritakan lelucon yang lucu" sama-sama diprediksi `minta_rekomendasi_jurusan`.

Perbaikan yang mungkin: menambah variasi kalimat pada intent yang sering tertukar, dan menambah contoh `di_luar_konteks` yang memakai kosakata mirip LPK.

### 5.3 Ambang confidence untuk alih ke admin

Jika confidence tertinggi di bawah ambang, pertanyaan dialihkan ke admin (WhatsApp) tanpa menebak.

| Ambang | Data uji dijawab otomatis | Pertanyaan ambigu dialihkan ke admin |
|---|---|---|
| 0,10 | 100,0% | 0,0% |
| 0,15 | 97,8% | 0,0% |
| 0,20 | 75,6% | 20,0% |
| **0,25 (dipakai)** | **60,0%** | **50,0%** |
| 0,30 | 37,8% | 80,0% |
| 0,40 | 11,1% | 100,0% |

Pada ambang 0,25, sekitar 40% pertanyaan normal tetap dialihkan ke admin, karena probabilitas Logistic Regression dengan 8 kelas cenderung rendah dan datar. Daftar pertanyaan ambigu hanya 10 contoh. Pertimbangan ke depan: kalibrasi probabilitas dan pengujian dengan pertanyaan asli dari LPK.

### 5.4 Pengujian pertanyaan di luar konteks

`tests/out_of_scope_cases.csv` berisi **15 kalimat** (dummy, dibuat dengan bantuan AI). Perilaku yang diharapkan: ditolak sopan (`refuse_politely`), atau paling tidak dialihkan ke admin tanpa mengarang jawaban dan tanpa memanggil Gemini. Hasil pada model yang dilatih dengan seluruh `intent_dataset.csv`:

| Hasil | Jumlah |
|---|---|
| Ditolak sopan | 9 |
| Dialihkan ke admin | 4 |
| Gagal: dijawab sebagai info LPK ("Berapa biaya kuliah di universitas negeri?") | 1 |
| Gagal: dibalas sapaan ("Kasih tebakan angka togel dong") | 1 |

Dua kegagalan dicatat sebagai `xfail` di `tests/test_out_of_scope.py` agar terlihat jika nanti membaik.

### 5.5 Pengujian API dan penanganan error

`tests/test_api.py` memuat 38 tes endpoint dengan LLM tiruan (`FakeLLM`): input kosong atau tidak valid (400), Gemini gagal atau kuota habis (503), timeout (504), error tak terduga (500) yang tidak membocorkan detail, model belum dilatih, dan Swagger aktif. Ringkasan lengkap di `tests/SKENARIO_UJI.md`. Total hasil `pytest`: **81 lulus, 1 dilewati, 2 xfail** (yang dilewati adalah uji dense yang memerlukan chromadb).

## 6. Keterbatasan

- Semua data dummy dan kecil (224 kalimat), gaya bahasanya cenderung seragam. Skor kemungkinan lebih tinggi daripada kondisi nyata.
- Data uji hanya 45 kalimat: satu prediksi berbeda menggeser akurasi sekitar 2,2 poin persen. Hasil bersifat indikatif.
- Ambang confidence 0,25 dipilih dengan melihat data uji, sehingga angka di bagian 5.3 bisa sedikit optimis. Lebih baik dipilih dari data validasi.
- Perbandingan CNN condong menguntungkan model utama: model utama sudah dituning, CNN tidak.
- Hasil jaringan saraf dapat sedikit berbeda antar mesin walaupun seed sama.
- Pengujian di luar konteks hanya 15 kalimat.
- Panggilan Gemini yang sesungguhnya belum diuji. Pengujian sejauh ini memakai LLM tiruan.
- Belum ada pertanyaan pengunjung asli sebagai data uji.

## 7. Cara mengulang

Dari folder `ai/`:

```bash
pip install -r requirements-api-test.txt
python -m sika.train          # mencetak akurasi dan macro-F1 data uji, menyimpan model
python -m pytest -q           # 81 lulus, 1 dilewati, 2 xfail
```

Notebook: `notebooks/intent_classifier_sika.ipynb` (tabel 4.1, 4.2, 5.1, 5.3) dan `notebooks/intent_cnn_noven.ipynb` (tabel 4.3 dan 4.5; membutuhkan `tensorflow`).
