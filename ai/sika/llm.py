"""Pembungkus Gemini API (SDK google-genai) dengan penanganan error dan model cadangan."""
from __future__ import annotations

import logging
from typing import List, Optional, Protocol

from . import config

log = logging.getLogger('sika.llm')


class LLMError(Exception):
    """Dasar semua kegagalan LLM. `code` dipetakan ke kode HTTP di API (lihat README)."""
    code = 503
    retry_next = True      # True: boleh dicoba dengan model cadangan


class LLMTimeout(LLMError):
    code = 504


class LLMQuotaExceeded(LLMError):
    code = 503


class LLMUnavailable(LLMError):
    code = 503


class LLMAuthError(LLMUnavailable):
    """Kunci API atau izin bermasalah. Berlaku untuk semua model, jadi tidak dicoba ulang.
    Turunan LLMUnavailable agar kode lama yang menangkap LLMUnavailable tetap bekerja."""
    code = 503
    retry_next = False


class LLMClient(Protocol):
    def generate(self, system_prompt: str, user_prompt: str) -> str: ...


class GeminiClient:
    """Memanggil Gemini lewat SDK `google-genai`.

    Kunci API dan nama model dibaca dari .env. Bila model utama gagal karena sibuk (503), kuota (429),
    timeout, atau modelnya tidak ditemukan (404), model cadangan (GEMINI_FALLBACK_MODEL) dicoba berurutan.
    Kunci tidak valid atau tidak punya izin (400/401/403) tidak dicoba ulang karena berlaku untuk semua model.

    Waktu terburuk = jumlah model x timeout. Backend Express menunggu 15 detik, jadi bila memakai
    cadangan atur SIKA_LLM_TIMEOUT_S (per percobaan) sekitar 6 detik.
    """

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None,
                 timeout_s: Optional[float] = None, fallback_models: Optional[List[str]] = None):
        self.api_key = api_key or config.GEMINI_API_KEY
        self.model = model or config.GEMINI_MODEL
        self.timeout_s = config.LLM_TIMEOUT_S if timeout_s is None else timeout_s
        if not self.api_key:
            raise ValueError('GEMINI_API_KEY belum diisi. Isi di file .env (jangan di kode).')
        if not self.model:
            raise ValueError('GEMINI_MODEL belum diisi. Pilih model Flash yang tersedia di Google AI Studio '
                             'lalu isi di file .env.')
        fallbacks = config.GEMINI_FALLBACK_MODELS if fallback_models is None else fallback_models
        self.models = [self.model] + [m for m in fallbacks if m and m != self.model]
        self.last_model: Optional[str] = None      # model yang berhasil menjawab (untuk log dan uji)

        from google import genai
        from google.genai import types
        self._types = types
        self._client = genai.Client(
            api_key=self.api_key,
            http_options=types.HttpOptions(timeout=int(self.timeout_s * 1000)),  # dalam milidetik
        )

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        first_error: Optional[LLMError] = None
        for model in self.models:
            try:
                text = self._call(model, system_prompt, user_prompt)
                self.last_model = model
                if first_error is not None:
                    log.warning('Model cadangan %s dipakai setelah model utama gagal: %s', model, first_error)
                return text
            except LLMError as e:
                log.warning('Gemini model %s gagal: %s', model, e)
                first_error = first_error or e
                if not e.retry_next:
                    raise
        raise first_error  # semua model gagal: laporkan kegagalan model utama

    def _call(self, model: str, system_prompt: str, user_prompt: str) -> str:
        from google.genai import errors
        try:
            resp = self._client.models.generate_content(
                model=model,
                contents=user_prompt,
                config=self._types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=config.LLM_TEMPERATURE,
                    max_output_tokens=config.LLM_MAX_OUTPUT_TOKENS,
                ),
            )
        except errors.APIError as e:
            code = getattr(e, 'code', None)
            if code == 429:
                raise LLMQuotaExceeded('Kuota atau batas permintaan Gemini tercapai.') from e
            if code in (408, 504):
                raise LLMTimeout('Gemini terlalu lama merespons.') from e
            if code in (400, 401, 403):
                raise LLMAuthError(f'Kunci API atau izin Gemini bermasalah (kode {code}).') from e
            raise LLMUnavailable(f'Layanan Gemini gagal (kode {code}).') from e
        except Exception as e:  # jaringan putus, timeout httpx, dan sebagainya
            if 'timeout' in type(e).__name__.lower():
                raise LLMTimeout('Gemini terlalu lama merespons.') from e
            raise LLMUnavailable('Tidak bisa terhubung ke layanan Gemini.') from e

        text = (getattr(resp, 'text', None) or '').strip()
        if not text:  # misalnya diblokir filter keamanan atau respons kosong
            raise LLMUnavailable('Gemini mengembalikan respons kosong.')
        return text
