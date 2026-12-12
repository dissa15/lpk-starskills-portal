"""Skema request dan response layanan AI (Pydantic).

Bentuk respons mengikuti Back-End Express:
  sukses: {"status": "success", "data": {...}}
  gagal : {"status": "error", "message": "..."}  (di sini ditambah "code")
"""
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

# ASUMSI: batas ini belum disepakati dengan tim Full Stack
MAKS_PESAN = 500
MAKS_RIWAYAT = 20
MAKS_ID_SESI = 100


def _bersihkan(nilai: str) -> str:
    """Pangkas spasi di awal dan akhir, tolak teks kosong."""
    nilai = nilai.strip()
    if not nilai:
        raise ValueError("Teks tidak boleh kosong.")
    return nilai


class RiwayatItem(BaseModel):
    """Satu pesan riwayat. Dua format diterima:
    - format modul sika : {"role": "user" atau "assistant", "content": "..."}
    - format Back-End   : {"sender_type": "user" atau "bot", "message_text": "..."}
    """
    model_config = ConfigDict(extra="ignore")
    role: Optional[str] = Field(None, max_length=20)
    content: Optional[str] = Field(None, max_length=5000)
    sender_type: Optional[str] = Field(None, max_length=20)
    message_text: Optional[str] = Field(None, max_length=5000)


class ChatRequest(BaseModel):
    # Field lain dari Back-End (misalnya visitor_key) diabaikan, bukan ditolak
    model_config = ConfigDict(extra="ignore")
    session_id: Optional[str] = Field(None, max_length=MAKS_ID_SESI,
                                      description="ID sesi dari Back-End. Saat ini hanya dicatat di log.")
    message: str = Field(..., max_length=MAKS_PESAN, examples=["Syarat daftarnya apa saja?"])
    history: List[RiwayatItem] = Field(default_factory=list, max_length=MAKS_RIWAYAT,
                                       description="Riwayat sebelumnya, paling lama di urutan pertama.")

    _cek_pesan = field_validator("message")(_bersihkan)


class ClassifyRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    text: str = Field(..., max_length=MAKS_PESAN, examples=["Alamat lpk dimana"])

    _cek_teks = field_validator("text")(_bersihkan)


class ErrorInfo(BaseModel):
    code: int
    message: str


class ClassifyData(BaseModel):
    intent: str
    confidence: float = Field(..., ge=0, le=1)
    action: str


class ClassifyResponse(BaseModel):
    status: str = "success"
    data: ClassifyData


class ChatData(BaseModel):
    reply: str
    intent: Optional[str] = Field(None, description="Salah satu dari 8 intent di dataset.")
    intent_category: Optional[str] = Field(None, description="Sama dengan intent. Nama field yang dibaca Back-End.")
    action: str = Field(..., description="answer_with_rag, refuse_politely, redirect_quiz, "
                                         "show_contact_whatsapp, greet, atau handoff_admin.")
    confidence: float = Field(..., ge=0, le=1)
    handoff: bool = Field(..., description="True jika Front-End perlu mengarahkan ke admin.")
    whatsapp_url: Optional[str] = None
    sources: List[str] = Field(default_factory=list, description="ID entri Knowledge Base yang dipakai.")
    needs_confirmation: bool = Field(False, description="True jika ada info berstatus perlu_konfirmasi.")
    ai_model: str
    error: Optional[ErrorInfo] = Field(None, description="Terisi hanya jika Gemini gagal.")


class ChatResponse(BaseModel):
    status: str = "success"
    data: ChatData


class ErrorResponse(BaseModel):
    status: str = "error"
    code: str
    message: str
    data: Optional[ChatData] = Field(None, description="Hanya pada 503 dan 504 dari /chat: "
                                                       "balasan ramah dan tautan WhatsApp yang siap ditampilkan.")


class HealthResponse(BaseModel):
    status: str = Field(..., description="ok atau degraded")
    model_loaded: bool
    llm_configured: bool
    retriever: str
    detail: List[str] = Field(default_factory=list)
