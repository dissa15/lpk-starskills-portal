"""Layanan AI SIKA (FastAPI). Dipanggil oleh Back-End Express, tidak pernah oleh Front-End.

Jalankan dari folder ai/:   uvicorn api.main:app --reload
Swagger: http://localhost:8000/docs

Kode di sini hanya membungkus ChatService buatan Belinda (folder sika/). Isi sika/ tidak diubah.

ASUMSI yang perlu dikonfirmasi tim ada di api/API_CONTRACT.md.
"""
from __future__ import annotations

import hmac
import logging
import os
from contextlib import asynccontextmanager
from typing import List, Optional

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from sika import ChatService, IntentRouter, config
from sika.llm import GeminiClient, LLMUnavailable
from sika.rag import RagAnswerer, build_retriever

from .schemas import (ChatRequest, ChatResponse, ClassifyRequest, ClassifyResponse,
                      ErrorResponse, HealthResponse, MAKS_PESAN, RiwayatItem)

logger = logging.getLogger("sika.api")


# ---------- Kesalahan yang diubah menjadi respons JSON ----------
class ApiError(Exception):
    def __init__(self, status_code: int, code: str, message: str, data: Optional[dict] = None):
        self.status_code, self.code, self.message, self.data = status_code, code, message, data


# ---------- Menyiapkan ChatService ----------
class GeminiBelumDiatur:
    """Pengganti Gemini saat API key atau nama model belum diisi di .env.
    Pertanyaan yang butuh RAG otomatis dialihkan ke admin (503), API tetap menyala."""

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        raise LLMUnavailable("GEMINI_API_KEY atau GEMINI_MODEL belum diisi di .env")


def bangun_service():
    """Mengembalikan (ChatService atau None, info status untuk /health)."""
    info = {"model_loaded": False, "llm_configured": False,
            "retriever": config.RETRIEVER, "detail": []}
    try:
        router = IntentRouter()
        info["model_loaded"] = True
    except FileNotFoundError as e:
        info["detail"].append(str(e))
        return None, info
    try:
        llm = GeminiClient()
        info["llm_configured"] = True
    except ValueError as e:
        info["detail"].append(str(e))
        llm = GeminiBelumDiatur()
    service = ChatService(router, RagAnswerer(build_retriever(), llm))
    return service, info


def normalisasi_riwayat(riwayat: List[RiwayatItem], pesan_sekarang: str) -> List[dict]:
    """Ubah riwayat dari dua format ke format sika: [{"role", "content"}]."""
    hasil = []
    for item in riwayat:
        role = {"user": "user", "assistant": "assistant", "bot": "assistant"}.get(
            (item.role or item.sender_type or "").lower())
        isi = (item.content if item.content is not None else item.message_text) or ""
        if role and isi.strip():
            hasil.append({"role": role, "content": isi.strip()})
    # Back-End menyimpan pesan terbaru SEBELUM mengambil riwayat, jadi pesan yang sedang
    # ditanyakan ikut terkirim di akhir riwayat. Dibuang agar tidak muncul dua kali di prompt.
    if hasil and hasil[-1]["role"] == "user" and hasil[-1]["content"] == pesan_sekarang.strip():
        hasil.pop()
    return hasil


def _ambil_service(request: Request) -> ChatService:
    service = request.app.state.service
    if service is None:
        raise ApiError(503, "SERVICE_NOT_READY",
                       "Model intent belum tersedia. Latih dulu dengan: python -m sika.train")
    return service


def periksa_kunci(request: Request) -> None:
    """Kunci rahasia antar-layanan, dikirim Express lewat header X-Internal-Key.
    Jika INTERNAL_API_KEY kosong: mode dev (SIKA_ENV selain production) tidak memeriksa
    kunci supaya uji lokal mudah, tetapi mode production menolak semua permintaan (503)
    agar layanan tidak terbuka karena lupa mengisi kunci. /health tidak memeriksa kunci."""
    kunci = os.getenv("INTERNAL_API_KEY", "").strip()
    if not kunci:
        if os.getenv("SIKA_ENV", "dev").strip().lower() == "production":
            raise ApiError(503, "KEY_NOT_CONFIGURED",
                           "Kunci layanan belum dikonfigurasi di server.")
        return
    dikirim = request.headers.get("X-Internal-Key", "")
    if not hmac.compare_digest(dikirim.encode(), kunci.encode()):
        raise ApiError(401, "UNAUTHORIZED", "Kunci layanan tidak valid atau tidak dikirim.")

# ---------- Rute ----------
ERR_401 = {401: {"model": ErrorResponse, "description": "Header X-Internal-Key salah atau tidak ada"}}
ERR_400 = {400: {"model": ErrorResponse, "description": "Input tidak valid"}}
ERR_AI = {**ERR_400, **ERR_401,
          503: {"model": ErrorResponse, "description": "Layanan AI gagal, kuota habis, atau model belum siap"},
          504: {"model": ErrorResponse, "description": "Timeout"}}

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["Status"], summary="Cek status layanan")
def health(request: Request):
    info = request.app.state.info
    ok = info["model_loaded"] and info["llm_configured"]
    return {"status": "ok" if ok else "degraded", **info}


@router.post("/intent/classify", response_model=ClassifyResponse, responses=ERR_AI, tags=["Intent"],
             dependencies=[Depends(periksa_kunci)],
             summary="Klasifikasi intent satu kalimat (tanpa RAG dan tanpa Gemini)")
def intent_classify(body: ClassifyRequest, request: Request):
    hasil = _ambil_service(request).router.route(body.text)
    if hasil["action"] == "invalid_input":
        raise ApiError(400, "INVALID_INPUT", "Teks tidak boleh kosong atau hanya berisi tanda baca.")
    return {"status": "success", "data": hasil}


@router.post("/chat", response_model=ChatResponse, responses=ERR_AI, tags=["Chat"],
             dependencies=[Depends(periksa_kunci)],
             summary="Satu giliran chat SIKA")
def chat(body: ChatRequest, request: Request):
    # Fungsi biasa (bukan async) karena ChatService memanggil Gemini secara blocking.
    # FastAPI menjalankannya di thread terpisah sehingga permintaan lain tidak tertahan.
    service = _ambil_service(request)
    out = service.chat(body.message, normalisasi_riwayat(body.history, body.message))

    if out["action"] == "invalid_input":
        raise ApiError(400, "INVALID_INPUT", "Pesan tidak boleh kosong atau hanya berisi tanda baca.")

    data = {
        "reply": out["reply"], "intent": out["intent"], "intent_category": out["intent"],
        "action": out["action"], "confidence": out["confidence"], "handoff": out["handoff"],
        "whatsapp_url": out["whatsapp_url"], "sources": out["sources"],
        "needs_confirmation": out["needs_confirmation"], "error": out["error"],
        "ai_model": "sika-rag" if out["action"] == "answer_with_rag" else "sika-intent",
    }
    if out["error"]:
        # Gemini gagal: status 503 atau 504, tetapi balasan ramah + tautan WhatsApp tetap dikirim
        # di "data" supaya pemanggil bisa langsung menampilkannya.
        logger.warning("Gemini gagal (sesi %s): %s", body.session_id, out["error"])
        if out["error"]["code"] == 504:
            raise ApiError(504, "AI_TIMEOUT", out["error"]["message"], data)
        raise ApiError(503, "AI_UNAVAILABLE", out["error"]["message"], data)
    return {"status": "success", "data": data}


# ---------- Aplikasi ----------
def create_app(service: Optional[ChatService] = None) -> FastAPI:
    """`service` diisi hanya untuk pengujian (memakai LLM tiruan)."""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if app.state.service is None:
            app.state.service, app.state.info = bangun_service()
            for pesan in app.state.info["detail"]:
                logger.warning(pesan)
        yield

    app = FastAPI(title="SIKA AI Service", version="0.1.0", lifespan=lifespan,
                  description="Layanan AI chatbot SIKA (LPK Star Skills Innovations). "
                              "Hanya dipanggil oleh Back-End. DRAFT: lihat API_CONTRACT.md.")
    app.state.service = service
    app.state.info = {"model_loaded": service is not None, "llm_configured": service is not None,
                      "retriever": config.RETRIEVER, "detail": []}

    # Rute utama memakai awalan /api/v1 (sama dengan yang dipanggil chatController.js).
    # Alias tanpa awalan (/health, /chat, /intent/classify) disediakan tetapi disembunyikan dari Swagger.
    app.include_router(router, prefix="/api/v1")
    app.include_router(router, include_in_schema=False)

    def galat(status: int, code: str, message: str, data: Optional[dict] = None) -> JSONResponse:
        isi = {"status": "error", "code": code, "message": message}
        if data is not None:
            isi["data"] = data
        return JSONResponse(status_code=status, content=isi)

    @app.exception_handler(ApiError)
    async def _api_error(request: Request, exc: ApiError):
        return galat(exc.status_code, exc.code, exc.message, exc.data)

    @app.exception_handler(RequestValidationError)
    async def _input_tidak_valid(request: Request, exc: RequestValidationError):
        # Bawaan FastAPI adalah 422 berbahasa Inggris. Diubah ke 400 dan bahasa Indonesia.
        e = exc.errors()[0]
        lokasi = [str(x) for x in e["loc"] if x != "body"]
        nama = lokasi[0] if lokasi else "body"
        jenis = e["type"]
        if jenis == "json_invalid":
            pesan = "Format JSON tidak valid."
        elif jenis == "missing":
            pesan = f"Field '{nama}' wajib diisi."
        elif jenis == "string_too_long":
            pesan = f"Field '{nama}' terlalu panjang (maksimal {MAKS_PESAN} karakter untuk pesan)."
        elif jenis in ("string_type", "model_attributes_type", "list_type"):
            pesan = f"Field '{nama}' memiliki tipe yang salah."
        elif jenis == "value_error":
            pesan = f"Field '{nama}': {e['ctx']['error']}"
        else:
            pesan = f"Field '{nama}' tidak valid."
        return galat(400, "INVALID_INPUT", pesan)

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(request: Request, exc: StarletteHTTPException):
        return galat(exc.status_code, f"HTTP_{exc.status_code}", str(exc.detail))

    @app.exception_handler(Exception)
    async def _tak_terduga(request: Request, exc: Exception):
        logger.exception("Error tak terduga")   # detail hanya di log, tidak dikirim ke pemanggil
        return galat(500, "INTERNAL_ERROR", "Terjadi kesalahan pada layanan AI.")

    def _openapi():
        """Hapus respons 422 dari Swagger karena sudah diganti 400."""
        if not app.openapi_schema:
            skema = get_openapi(title=app.title, version=app.version,
                                description=app.description, routes=app.routes)
            for path in skema["paths"].values():
                for operasi in path.values():
                    operasi["responses"].pop("422", None)
            for nama in ("HTTPValidationError", "ValidationError"):
                skema["components"]["schemas"].pop(nama, None)
            app.openapi_schema = skema
        return app.openapi_schema

    app.openapi = _openapi
    return app


app = create_app()
