# API layanan AI SIKA

Pembungkus FastAPI untuk `sika.ChatService`. Isi `sika/` tidak diubah.
Kontrak endpoint: `ai/API_CONTRACT.md` (DRAFT).

## Menjalankan (dari folder ai/)
```bash
python -m venv .venv
.venv\Scripts\Activate.ps1            # Windows PowerShell. Mac/Linux: source .venv/bin/activate
pip install -r requirements-api-test.txt
python -m sika.train                  # membuat models/intent_classifier.joblib
uvicorn api.main:app --reload
```
Buka http://localhost:8000/docs. Cek status di http://localhost:8000/api/v1/health.

- Tanpa `ai/.env` (Gemini belum diisi) API tetap menyala. Pertanyaan yang butuh RAG dialihkan ke admin dengan status 503, sedangkan sapaan, penolakan, kontak, dan kuis tetap berjalan.
- Tanpa model hasil `python -m sika.train`, `/health` melapor `degraded` dan `/chat` membalas 503 `SERVICE_NOT_READY`.
- Mengaktifkan Gemini: lihat `ai/README.md` (isi `GEMINI_API_KEY` dan `GEMINI_MODEL` di `ai/.env`, jangan di-commit).

## Menguji
```bash
pytest -q                 # seluruh uji, tidak memanggil Gemini asli
pytest tests/test_api.py -v
```

## Berkas
| Berkas | Isi |
|---|---|
| `main.py` | Aplikasi, rute, penanganan error |
| `schemas.py` | Skema request dan response (Pydantic) |
