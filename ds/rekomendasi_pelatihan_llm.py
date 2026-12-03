import json
import os
import re
import subprocess
import sys

# ===================== PENGATURAN (ubah di sini saja) =====================
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
CV_PATH      = "contoh_cv.pdf"     # file CV (.pdf atau .txt), taruh 1 folder dengan file ini
MODEL        = "openai/gpt-oss-120b" 
# ===========================================================================

# Install library otomatis kalau belum ada
for _pkg, _mod in [("openai", "openai"), ("pypdf", "pypdf")]:
    try:
        __import__(_mod)
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", _pkg])

from openai import OpenAI  # Groq kompatibel dengan SDK OpenAI

# ---------------------------------------------------------------------------
# 1. Katalog jurusan: deskripsi + kata kunci (kata kunci dipakai juga untuk fallback)
# ---------------------------------------------------------------------------
JURUSAN = {
    "Teknik Pendingin AC": {
        "deskripsi": "Instalasi, perawatan, dan perbaikan AC split/central, sistem refrigerasi, "
                     "pengisian freon, troubleshooting kompresor dan kelistrikan AC.",
        "keywords": ["ac", "pendingin", "refrigerasi", "freon", "kompresor", "hvac",
                     "teknisi", "mesin", "listrik", "smk teknik"],
    },
    "Practical Office Advance": {
        "deskripsi": "Microsoft Office tingkat lanjut: Excel (rumus, pivot table, chart), Word, "
                     "PowerPoint, pengolahan data dan laporan kantor.",
        "keywords": ["excel", "word", "powerpoint", "office", "pivot", "data entry",
                     "laporan", "spreadsheet", "komputer"],
    },
    "Pengelola Administrasi Perkantoran": {
        "deskripsi": "Administrasi kantor: surat-menyurat, kearsipan, agenda, pelayanan tamu, "
                     "pengelolaan dokumen dan tata kelola kantor.",
        "keywords": ["administrasi", "admin", "sekretaris", "arsip", "surat", "resepsionis",
                     "front office", "staf kantor", "otkp", "perkantoran"],
    },
    "Pemeliharaan Kendaraan Ringan Sistem Injeksi": {
        "deskripsi": "Servis mobil/kendaraan ringan, sistem EFI (injeksi), tune up, "
                     "diagnosis scanner, mesin bensin, kelistrikan otomotif.",
        "keywords": ["otomotif", "mobil", "bengkel", "mekanik", "injeksi", "efi", "tkr",
                     "mesin", "servis", "kendaraan"],
    },
    "Instalasi Tenaga Listrik": {
        "deskripsi": "Instalasi listrik rumah/gedung/industri, panel listrik, PUIL, "
                     "pengukuran, K3 kelistrikan, motor listrik.",
        "keywords": ["listrik", "elektro", "instalasi", "panel", "puil", "titl",
                     "kabel", "electrical", "teknisi listrik"],
    },
    "Digital Marketing dan Content Creator": {
        "deskripsi": "Pemasaran digital: media sosial, SEO, iklan online, copywriting, "
                     "fotografi/videografi, editing konten, analitik.",
        "keywords": ["marketing", "media sosial", "instagram", "tiktok", "konten", "content",
                     "desain", "canva", "video", "seo", "ads", "copywriting", "sales"],
    },
}

# ---------------------------------------------------------------------------
# 2. Baca CV (PDF / TXT)
# ---------------------------------------------------------------------------
def baca_cv(path: str) -> str:
    if path.lower().endswith(".pdf"):
        from pypdf import PdfReader
        reader = PdfReader(path)
        teks = "\n".join(page.extract_text() or "" for page in reader.pages)
    else:
        with open(path, encoding="utf-8") as f:
            teks = f.read()
    teks = re.sub(r"\s+", " ", teks).strip()
    if not teks:
        raise ValueError("CV kosong / PDF hasil scan (perlu OCR dulu).")
    return teks[:12000]  # batasi panjang agar hemat token free tier


# ---------------------------------------------------------------------------
# 3. Prompt ke LLM
#e ---------------------------------------------------------------------------
def buat_prompt(cv_text: str) -> str:
    katalog = "\n".join(f"- {nama}: {d['deskripsi']}" for nama, d in JURUSAN.items())
    return f"""Kamu adalah konselor karier untuk program pelatihan vokasi.
Tugas: baca CV di bawah, lalu nilai kecocokan peserta dengan SETIAP jurusan berikut.

DAFTAR JURUSAN (hanya boleh memilih dari sini, tulis nama persis sama):
{katalog}

Pertimbangkan: pendidikan, pengalaman kerja, skill, sertifikat, minat.
Beri skor 0-100 untuk semua 6 jurusan. Alasan harus merujuk isi CV, jangan mengarang.

Balas HANYA JSON dengan format:
{{
  "ringkasan_profil": "1-2 kalimat",
  "rekomendasi": [
    {{"jurusan": "...", "skor": 0-100, "alasan": "...", "skill_relevan": ["..."]}}
  ]
}}

CV:
\"\"\"{cv_text}\"\"\""""


def rekomendasi_llm(cv_text: str) -> dict:
    key = os.environ.get("GROQ_API_KEY") or GROQ_API_KEY
    if not key or "ISI_API_KEY" in key:
        raise ValueError("GROQ_API_KEY belum diisi di bagian PENGATURAN")
    client = OpenAI(api_key=key,
                    base_url="https://api.groq.com/openai/v1")
    resp = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": buat_prompt(cv_text)}],
        temperature=0.2,                       # rendah = hasil konsisten
        response_format={"type": "json_object"},
    )
    hasil = json.loads(resp.choices[0].message.content)
    return validasi(hasil)


# ---------------------------------------------------------------------------
# 4. Validasi output LLM (nama jurusan harus dari katalog, skor 0-100)
# ---------------------------------------------------------------------------
def validasi(hasil: dict) -> dict:
    bersih = []
    for r in hasil.get("rekomendasi", []):
        if r.get("jurusan") in JURUSAN:
            r["skor"] = max(0, min(100, int(r.get("skor", 0))))
            bersih.append(r)
    # jurusan yang tidak disebut LLM -> skor 0
    ada = {r["jurusan"] for r in bersih}
    for nama in JURUSAN:
        if nama not in ada:
            bersih.append({"jurusan": nama, "skor": 0, "alasan": "-", "skill_relevan": []})
    hasil["rekomendasi"] = sorted(bersih, key=lambda x: x["skor"], reverse=True)
    hasil["sumber"] = "llm"
    return hasil


# ---------------------------------------------------------------------------
# 5. Fallback tanpa LLM (kalau kena limit / tidak ada internet)
# ---------------------------------------------------------------------------
def rekomendasi_keyword(cv_text: str) -> dict:
    teks = cv_text.lower()
    rek = []
    for nama, d in JURUSAN.items():
        cocok = [k for k in d["keywords"] if k in teks]
        skor = round(100 * len(cocok) / len(d["keywords"]))
        rek.append({"jurusan": nama, "skor": skor,
                    "alasan": "Pencocokan kata kunci", "skill_relevan": cocok})
    rek.sort(key=lambda x: x["skor"], reverse=True)
    return {"ringkasan_profil": "-", "rekomendasi": rek, "sumber": "keyword"}


def rekomendasikan(cv_text: str) -> dict:
    try:
        return rekomendasi_llm(cv_text)
    except Exception as e:
        print(f"[!] LLM gagal ({e.__class__.__name__}: {e}), pakai fallback keyword.")
        return rekomendasi_keyword(cv_text)


# ---------------------------------------------------------------------------
if __name__ == "__main__":
    # pakai argumen terminal kalau ada (dan bukan argumen bawaan Colab), selain itu pakai CV_PATH
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    path = args[0] if args and os.path.exists(args[0]) else CV_PATH
    if not os.path.exists(path):
        sys.exit(f"File CV '{path}' tidak ditemukan. Cek CV_PATH di bagian PENGATURAN.")
    cv = baca_cv(path)
    hasil = rekomendasikan(cv)

    print(f"\nProfil : {hasil['ringkasan_profil']}  (sumber: {hasil['sumber']})\n")
    for i, r in enumerate(hasil["rekomendasi"], 1):
        print(f"{i}. {r['jurusan']:<48} skor {r['skor']:>3}")
        print(f"   {r['alasan']}")
    print("\nJSON:\n", json.dumps(hasil, ensure_ascii=False, indent=2))