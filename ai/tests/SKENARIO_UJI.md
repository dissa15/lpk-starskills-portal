# Skenario uji SIKA (bagian Noven)

Jalankan dari folder `ai/`: `pytest -q`. Semua uji memakai LLM tiruan, tidak memanggil Gemini asli.

## A. Di luar konteks (`test_out_of_scope.py`, data: `out_of_scope_cases.csv`)
15 kalimat dummy (dibuat dengan bantuan AI). Perilaku yang diharapkan: ditolak sopan (`refuse_politely`). Dialihkan ke admin (`handoff_admin`) masih dianggap aman. Yang tidak boleh terjadi: dijawab sebagai info LPK, atau Gemini dipanggil.

Hasil pada model yang dilatih dengan seluruh `intent_dataset.csv`:

| Hasil | Jumlah |
|---|---|
| Ditolak sopan | 9 |
| Dialihkan ke admin | 4 |
| Gagal: dijawab RAG (O10 "biaya kuliah di universitas negeri") | 1 |
| Gagal: dibalas sapaan (O11 "tebakan angka togel") | 1 |

O10 dan O11 ditandai `xfail` di kode agar tercatat. Hasil bisa berubah setelah model dilatih ulang dengan data baru. Jumlah 15 kalimat kecil, jadi angka ini indikatif.

## B. Error endpoint (`test_api.py`)
| No | Skenario | Cara simulasi | Diharapkan |
|---|---|---|---|
| E1 | Pesan kosong | `""` | 400 INVALID_INPUT |
| E2 | Hanya spasi, tanda baca, atau emoji | `"   "`, `"???"` | 400 INVALID_INPUT |
| E3 | Field hilang atau tipe salah | `{}`, `{"message": 123}` | 400 INVALID_INPUT |
| E4 | Lebih dari 500 karakter | 501 huruf | 400 INVALID_INPUT |
| E5 | JSON rusak, atau riwayat salah bentuk | body bukan JSON | 400 INVALID_INPUT |
| E6 | Timeout Gemini | `FakeLLM(error=LLMTimeout)` | 504 AI_TIMEOUT, `data` berisi tautan WhatsApp |
| E7 | Layanan Gemini gagal | `LLMUnavailable` | 503 AI_UNAVAILABLE |
| E8 | Kuota Gemini habis | `LLMQuotaExceeded` | 503 AI_UNAVAILABLE |
| E9 | Bug tak terduga | `RuntimeError` | 500, detail tidak bocor |
| E10 | Model intent belum dilatih | `IntentRouter` gagal dimuat | `/health` degraded, `/chat` 503 SERVICE_NOT_READY |
| E11 | Gemini belum dikonfigurasi | `GEMINI_API_KEY` kosong | sapaan tetap 200, RAG 503 |

Batas uji: E6 sampai E8 memakai LLM tiruan. Panggilan Gemini asli (termasuk pemetaan error 429 dan timeout sesungguhnya) belum diuji dan dipegang Belinda.

## C. Dalam topik tetapi tidak ada di KB (manual, setelah Gemini aktif)
Diharapkan `handoff_admin`, tidak mengarang jawaban.
1. Apakah tersedia asrama untuk peserta?
2. Bisa ikut pelatihan secara online?
3. Berapa gaji lulusan setelah bekerja?
4. Ada kelas khusus akhir pekan?
5. Boleh ikut dua jurusan sekaligus?

## D. Info berstatus perlu_konfirmasi (manual, setelah Gemini aktif)
Diharapkan tidak disampaikan sebagai kepastian dan diarahkan konfirmasi ke admin.
1. Batas usia maksimal berapa? (KB07)
2. Kapan angkatan berikutnya dibuka? (KB09, tanggal 5 Oktober 2026 sudah lewat)
3. Berapa lama pelatihan AC? (KB04)
