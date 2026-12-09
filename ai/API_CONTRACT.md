# API Contract SIKA AI Service (DRAFT)

> **Status: DRAFT, bahan diskusi dengan tim Full Stack (Rafi, Diana). Belum final sebelum disepakati.**
> Disusun dari kode `backend/src/controllers/chatController.js` dan `ai/sika/`. Implementasinya ada di `ai/api/`.

## Alur
Front-End (Vite) -> Back-End (Express) -> **AI Service (FastAPI)** -> Gemini (RAG)

Front-End tidak pernah memanggil AI Service. Riwayat chat disimpan Back-End di database.

- Alamat lokal: `http://127.0.0.1:8000` (sama dengan nilai bawaan `AI_SERVICE_URL` di Back-End)
- Awalan rute: `/api/v1` (sama dengan yang dipanggil `chatController.js`). Alias tanpa awalan (`/health`, `/chat`, `/intent/classify`) juga aktif tetapi tidak tampil di Swagger.
- Swagger: `/docs`, skema OpenAPI: `/openapi.json`
- Format: JSON, UTF-8. Autentikasi: header `X-Internal-Key` (opsional, lihat bagian *Keamanan*).

## Format respons
Mengikuti Back-End Express:

| Hasil | Bentuk |
|---|---|
| Sukses | `{"status": "success", "data": {...}}` |
| Gagal | `{"status": "error", "code": "KODE", "message": "..."}` (`code` tambahan dari AI Service) |

Pengecualian: `GET /health` memakai bentuk datar.

## GET /api/v1/health
Selalu 200. `status` bernilai `degraded` jika model intent belum dilatih atau Gemini belum dikonfigurasi.
```json
{"status": "ok", "model_loaded": true, "llm_configured": true, "retriever": "bm25", "detail": []}
```

## POST /api/v1/chat
Satu giliran chat.

| Field | Tipe | Wajib | Aturan |
|---|---|---|---|
| message | string | ya | tidak kosong setelah dipangkas, maksimal 500 karakter |
| session_id | string | tidak | maksimal 100 karakter. Saat ini hanya dicatat di log |
| history | array | tidak | maksimal 20 item, paling lama di urutan pertama |

Item `history` menerima dua format. Back-End cukup mengirim apa adanya dari tabel `chat_messages`:
```json
{"sender_type": "user", "message_text": "Halo"}
{"sender_type": "bot",  "message_text": "Halo juga"}
```
Format modul AI (`{"role": "user" atau "assistant", "content": "..."}`) juga diterima. Field lain yang dikirim Back-End (misalnya `visitor_key`) diabaikan.

Pesan yang sedang ditanyakan sudah masuk ke riwayat Back-End sebelum riwayat diambil. AI Service membuang duplikat itu otomatis jika berada di akhir riwayat.

Request:
```json
{
  "session_id": "b3f2c1a0-0000-0000-0000-000000000000",
  "message": "Syarat daftarnya apa saja?",
  "history": [{"sender_type": "user", "message_text": "Syarat daftarnya apa saja?"}]
}
```
Response 200 (jawaban RAG, teks `reply` di sini hanya contoh):
```json
{
  "status": "success",
  "data": {
    "reply": "Syarat peserta: KTP Sidoarjo atau Surabaya, usia minimal 19 tahun, ...",
    "intent": "tanya_syarat_pendaftaran",
    "intent_category": "tanya_syarat_pendaftaran",
    "action": "answer_with_rag",
    "confidence": 0.543,
    "handoff": false,
    "whatsapp_url": null,
    "sources": ["KB06", "KB10", "KB03"],
    "needs_confirmation": false,
    "ai_model": "sika-rag",
    "error": null
  }
}
```

| Field | Arti |
|---|---|
| reply | Teks untuk pengunjung. Bisa berisi baris baru dan emoji. Alamat WhatsApp ditulis polos di dalam teks pada beberapa aksi |
| intent | Salah satu dari 8 intent: `tanya_program`, `tanya_syarat_pendaftaran`, `tanya_jadwal_biaya`, `tanya_fasilitas_sertifikat`, `minta_rekomendasi_jurusan`, `tanya_kontak_lokasi`, `sapaan_penutup`, `di_luar_konteks` |
| intent_category | Isinya sama dengan `intent`. Disediakan karena Back-End membaca nama ini |
| action | Lihat tabel di bawah |
| confidence | 0 sampai 1. Di bawah 0,25 menjadi `handoff_admin` |
| handoff | `true` jika pengunjung perlu diarahkan ke admin |
| whatsapp_url | Tautan WhatsApp admin, atau `null` |
| sources | ID entri Knowledge Base yang dipakai menjawab |
| needs_confirmation | `true` jika ada entri berstatus `perlu_konfirmasi`. Jawabannya sudah mengingatkan agar memastikan ke admin |
| ai_model | `sika-rag` jika dijawab RAG, selain itu `sika-intent` |
| error | Terisi hanya saat Gemini gagal (lihat bagian Error) |

### Nilai action
| action | Kapan | handoff | Contoh `whatsapp_url` | Saran tampilan |
|---|---|---|---|---|
| answer_with_rag | Dalam topik dan ada di Knowledge Base | false | null | tampilkan reply |
| refuse_politely | Di luar konteks LPK | false | null | tampilkan reply |
| redirect_quiz | Minta rekomendasi jurusan | false | null | reply dan tombol menuju kuis |
| show_contact_whatsapp | Tanya kontak atau lokasi | false | terisi | reply dan tombol WhatsApp |
| greet | Sapaan atau penutup | false | null | tampilkan reply |
| handoff_admin | Tidak ada di KB, confidence rendah, atau Gemini gagal | true | terisi | reply dan tombol WhatsApp |

Catatan: `show_contact_whatsapp` memiliki `handoff = false` tetapi `whatsapp_url` terisi. Karena itu tombol WhatsApp sebaiknya ditentukan oleh `whatsapp_url != null`, bukan oleh `handoff`.

Contoh `handoff_admin` (info tidak ada di Knowledge Base, Gemini tidak dipanggil):
```json
{
  "status": "success",
  "data": {
    "reply": "Aku belum punya informasi yang pasti untuk pertanyaan itu, jadi supaya tidak keliru kamu bisa tanya langsung ke admin LPK lewat WhatsApp: https://wa.me/6281907035915?text=Halo%20admin%20...",
    "intent": "tanya_program",
    "intent_category": "tanya_program",
    "action": "handoff_admin",
    "confidence": 0.278,
    "handoff": true,
    "whatsapp_url": "https://wa.me/6281907035915?text=Halo%20admin%20LPK%20Star%20Skills%2C%20saya%20ingin%20bertanya%20lebih%20lanjut.",
    "sources": [],
    "needs_confirmation": false,
    "ai_model": "sika-intent",
    "error": null
  }
}
```

## POST /api/v1/intent/classify
Hanya klasifikasi intent, tanpa RAG dan tanpa Gemini. Berguna untuk uji dan analitik.

Request: `{"text": "Alamat lpk dimana"}` (aturan sama dengan `message`)

Response 200:
```json
{"status": "success", "data": {"intent": "tanya_kontak_lokasi", "confidence": 0.57, "action": "show_contact_whatsapp"}}
```

## Error
| HTTP | code | Penyebab | Saran penanganan Back-End |
|---|---|---|---|
| 401 | UNAUTHORIZED | `INTERNAL_API_KEY` diaktifkan di AI Service, tetapi header `X-Internal-Key` salah atau tidak ada | periksa nilai kunci di `.env` Back-End, jangan diulang |
| 400 | INVALID_INPUT | field hilang, tipe salah, kosong, hanya tanda baca, lebih dari 500 karakter, JSON rusak | jangan diulang |
| 503 | AI_UNAVAILABLE | Gemini gagal atau kuota habis | boleh coba ulang satu kali, lalu tampilkan balasan cadangan |
| 503 | SERVICE_NOT_READY | model intent belum dilatih di server AI | hubungi tim AI |
| 504 | AI_TIMEOUT | Gemini lebih dari 10 detik | boleh coba ulang satu kali |
| 500 | INTERNAL_ERROR | kesalahan tak terduga di AI Service | tampilkan balasan cadangan |

Pada **503 dan 504 dari `/chat`**, body tetap membawa `data` berisi balasan ramah dan tautan WhatsApp yang siap ditampilkan:
```json
{
  "status": "error",
  "code": "AI_TIMEOUT",
  "message": "Gemini terlalu lama merespons.",
  "data": {"reply": "Aku belum punya informasi yang pasti ... WhatsApp: https://wa.me/...", "action": "handoff_admin",
           "handoff": true, "whatsapp_url": "https://wa.me/...", "error": {"code": 504, "message": "Gemini terlalu lama merespons."}, "...": "..."}
}
```
Contoh 400:
```json
{"status": "error", "code": "INVALID_INPUT", "message": "Field 'message': Teks tidak boleh kosong."}
```
Pesan `message` sudah berbahasa Indonesia tetapi masih bersifat teknis, jadi sebaiknya tidak ditampilkan langsung ke pengunjung.

Saat ini AI Service tidak membedakan "kuota habis" dari "layanan gagal" pada `code`. Keduanya `AI_UNAVAILABLE`. Pembedaan butuh perubahan kecil di `sika/chat.py` (usulan untuk Belinda).

## Keamanan: header X-Internal-Key
Tanpa pengaman, siapa pun yang tahu alamat AI Service bisa memanggilnya langsung dan menghabiskan kuota Gemini. Pengamannya sederhana:

- Di AI Service (`.env` atau pengaturan hosting) isi `INTERNAL_API_KEY=<teks acak panjang>`. **Jangan masuk Git.** Kosong berarti tidak ada pemeriksaan, jadi pengembangan lokal tetap mudah.
- Express mengirim header yang sama di setiap panggilan: `X-Internal-Key: <nilai yang sama>`. Nilainya disimpan di `.env` Back-End, misalnya `AI_INTERNAL_KEY`.
- `POST /chat` dan `POST /intent/classify` (dan alias tanpa awalan) wajib membawa header itu jika kunci aktif. Tanpa header atau salah nilai: **401** `UNAUTHORIZED`. Pemeriksaan dilakukan sebelum validasi isi, jadi orang luar tidak mendapat petunjuk apa pun.
- `GET /health` tetap terbuka tanpa kunci (dipakai hosting untuk cek hidup dan untuk pemanasan).

Contoh di Back-End (axios):
```js
await axios.post(`${process.env.AI_SERVICE_URL}/api/v1/chat`, payload, {
  timeout: 15000,
  headers: { 'X-Internal-Key': process.env.AI_INTERNAL_KEY },
});
```
Buat nilai acak, misalnya: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Deploy
File `.joblib` model **tidak ada di Git**, jadi model harus dilatih saat build. Tanpa itu layanan menyala tetapi setiap `/chat` menjawab 503 `SERVICE_NOT_READY`.

| Pengaturan | Nilai |
|---|---|
| Folder kerja | `ai/` (atau akar repo jika isinya hanya folder `ai`) |
| Build command | `pip install -r requirements.txt && python -m sika.train` |
| Start command | `uvicorn api.main:app --host 0.0.0.0 --port $PORT` |
| Variabel lingkungan | `GEMINI_API_KEY`, `GEMINI_MODEL`, `INTERNAL_API_KEY`, `SIKA_WHATSAPP_NUMBER`, `SIKA_QUIZ_URL` |

Catatan nilai: `SIKA_QUIZ_URL` disesuaikan dengan rute kuis di Front-End (per pembaruan Full Stack: `/rekomendasi`). Nilai bawaan di kode masih `/rekomendasi-jurusan`, jadi **harus diisi** di lingkungan deploy. Setelah deploy, cek `GET /api/v1/health`: `model_loaded` harus `true`, dan `llm_configured` `true` jika kunci Gemini sudah terisi.

## Cold start di hosting gratis
Layanan di paket gratis biasanya **tidur** setelah beberapa menit tanpa lalu lintas, dan bangun lagi butuh puluhan detik (bisa lebih dari 15 detik, batas tunggu Back-End). Akibatnya, pesan pertama setelah lama sepi bisa jatuh ke balasan cadangan Back-End. Itu bukan kerusakan. Saran:

- Back-End memanggil `GET /api/v1/health` (tanpa kunci) sebagai **pemanasan**, misalnya saat server Express menyala, atau satu kali sebelum demo.
- Jika pesan pertama gagal karena timeout, boleh coba ulang satu kali.
- Untuk demo atau penilaian, pemanasan dilakukan beberapa menit sebelumnya.

## Temuan pada `chatController.js` (usulan, kode Back-End tidak diubah)
1. **Tombol WhatsApp tidak akan muncul.** Back-End hanya mengisi `whatsapp_url` jika `action === 'handoff_whatsapp'`, padahal AI Service tidak pernah mengirim nama itu (adanya `handoff_admin` dan `show_contact_whatsapp`). Usulan: pakai `aiData.whatsapp_url` dari AI Service, atau samakan nama action. Tautan WhatsApp tetap ada di dalam teks `reply`, jadi pengunjung tidak buntu.
2. **Dua sumber nomor WhatsApp.** Back-End memakai `site_settings.whatsapp_number` (di `seed.sql` bernilai `6281234567890`, tampak seperti placeholder), sedangkan AI Service memakai `6281907035915` dari profil LPK. Usulan: satu sumber saja.
3. **Kode 503 dan 504 belum dimanfaatkan.** Back-End menangkap semua kegagalan AI dan membuat balasan cadangan sendiri. Itu aman. Jika mau memakai balasan dari AI Service, datanya ada di `error.response.data.data`.
4. **Batas waktu:** Back-End menunggu 15 detik, Gemini dibatasi 10 detik. Selisih ini sengaja disisakan.
5. **Rute kuis.** Balasan `redirect_quiz` berisi alamat kuis sebagai teks. Nilai bawaan di kode `/rekomendasi-jurusan`, sedangkan rute Front-End menurut Full Stack `/rekomendasi`. Sesuaikan lewat `SIKA_QUIZ_URL` di `ai/.env` atau pengaturan hosting.

## Pertanyaan untuk tim Full Stack
1. Setuju nama field `intent_category` dan `ai_model` tetap disediakan AI Service?
2. Tombol WhatsApp ditentukan oleh `whatsapp_url != null` (usulan), `handoff`, atau nama action tertentu?
3. Nomor WhatsApp: diambil dari database atau dari AI Service?
4. Alamat rute kuis rekomendasi jurusan yang benar apa? Mau berupa tautan penuh atau hanya teks?
5. Header `X-Internal-Key` (lihat bagian *Keamanan*): setuju? Express perlu mengirimnya, dan nilainya disimpan di `.env`, bukan di Git.
6. Batas 500 karakter per pesan dan 20 item riwayat: cukup? Perlu divalidasi juga di Front-End atau Back-End?
7. Alamat dan port AI Service saat deploy (nilai `AI_SERVICE_URL`)?
8. `reply` berisi baris baru, emoji, dan alamat polos. Apakah Front-End mengubah alamat menjadi tautan yang bisa diklik?
