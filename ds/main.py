from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from typing import Literal
from pypdf import PdfReader
import joblib
import pandas as pd
import numpy as np
import io
import re

from rekomendasi_pelatihan_llm import JURUSAN, rekomendasikan, rekomendasi_keyword

app = FastAPI(title="API Sistem Rekomendasi Program LPK Starts Inovation")
@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse(url="/docs")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = joblib.load("model_rf_lpk.joblib")

MBTI_JURUSAN = {
    "Teknik Pendingin AC": ["ISTP", "ESTP", "ISTJ", "INTP"],
    "Practical Office Advance": ["ISTJ", "ISFJ", "ESTJ", "INTJ", "ENTJ"],
    "Pengelola Administrasi Perkantoran": ["ISFJ", "ESFJ", "ISTJ", "ESTJ", "INFJ"],
    "Pemeliharaan Kendaraan Ringan Sistem Injeksi": ["ISTP", "ESTP", "ISTJ", "ESTJ"],
    "Instalasi Tenaga Listrik": ["ISTP", "ISTJ", "ESTP", "INTP", "ENTP"],
    "Digital Marketing dan Content Creator": ["ENFP", "ENTP", "ESFP", "ESTP", "ENFJ", "INFP"],
}

def ekstrak_teks_dari_upload(file_bytes: bytes, filename: str) -> str:
    if filename.lower().endswith(".pdf"):
        reader = PdfReader(io.BytesIO(file_bytes))
        teks = "\n".join(page.extract_text() or "" for page in reader.pages)
    else:
        teks = file_bytes.decode("utf-8", errors="ignore")
    return re.sub(r"\s+", " ", teks).strip()[:12000]

@app.post("/predict-rekomendasi")
async def predict_rekomendasi(
    Age: float = Form(...),
    Gender: Literal["Female", "Male"] = Form(...),
    Education: int = Form(..., description="0 = Nonpascasarjana, 1 = Pascasarjana"),
    Introversion_Score: float = Form(...),
    Sensing_Score: float = Form(...),
    Thinking_Score: float = Form(...),
    Judging_Score: float = Form(...),
    Interest: Literal["Arts", "Others", "Sports", "Technology", "Unknown"] = Form(...),
    cv_file: UploadFile = File(...),
    pakai_llm: bool = Form(False)
):
    try:
        # 6 kolom numerik dipastikan float, 2 kolom kategorikal tetap string
        df = pd.DataFrame([{
            "Age": float(Age),
            "Gender": str(Gender),
            "Education": int(Education),
            "Introversion Score": float(Introversion_Score),
            "Sensing Score": float(Sensing_Score),
            "Thinking Score": float(Thinking_Score),
            "Judging Score": float(Judging_Score),
            "Interest": str(Interest)
        }])

        probs = model.predict_proba(df)[0]
        classes = model.classes_
        prob_mbti = dict(zip(classes, probs))
        mbti_teratas = str(classes[np.argmax(probs)])

        cv_bytes = await cv_file.read()
        teks_cv = ekstrak_teks_dari_upload(cv_bytes, cv_file.filename)
        if not teks_cv:
            raise ValueError("Teks CV kosong atau PDF berupa hasil scan.")

        hasil_cv = rekomendasikan(teks_cv) if pakai_llm else rekomendasi_keyword(teks_cv)
        skor_cv_dict = {r["jurusan"]: r for r in hasil_cv["rekomendasi"]}

        gabungan = []
        for nama_jurusan in JURUSAN.keys():
            skor_rf = sum(prob_mbti.get(m, 0.0) for m in MBTI_JURUSAN[nama_jurusan]) * 100
            data_cv = skor_cv_dict.get(nama_jurusan, {})
            skor_cv = float(data_cv.get("skor", 0))

            skor_akhir = round((0.3 * skor_rf) + (0.7 * skor_cv), 2)
            gabungan.append({
                "program": nama_jurusan,
                "skor_akhir": skor_akhir,
                "skor_kuesioner_rf": round(skor_rf, 2),
                "skor_cv": skor_cv,
                "skill_relevan_cv": data_cv.get("skill_relevan", []),
                "alasan_cv": data_cv.get("alasan", "-")
            })

        top3 = sorted(gabungan, key=lambda x: x["skor_akhir"], reverse=True)[:3]
        for idx, item in enumerate(top3, 1):
            item["peringkat"] = idx

        return {
            "status": "success",
            "profil_mbti": mbti_teratas,
            "metode_cv": hasil_cv["sumber"],
            "ringkasan_cv": hasil_cv["ringkasan_profil"],
            "rekomendasi_teratas": top3
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
