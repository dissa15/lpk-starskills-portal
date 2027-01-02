"""Alur hybrid (versi LPK): template -> model intent bila yakin -> Gemini dengan seluruh KB -> admin.

Model yang ragu TIDAK lagi menolak atau mengalihkan ke admin, tetapi meneruskan ke Gemini.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from . import config
from .intent import IntentRouter
from .knowledge import load_kb
from .llm import LLMClient, LLMError
from .preprocess import preprocess
from .prompts import NO_INFO_MARKER, SYSTEM_PROMPT, build_user_prompt
from .responses import static_reply, whatsapp_url
from .templates import as_entries, load_templates, pilih_topik

OFF_TOPIC_MARKER = '[[LUAR_TOPIK]]'
BUSY_REPLY = ('Maaf, aku lagi ada gangguan sebentar. Coba kirim lagi pertanyaanmu beberapa saat lagi, '
              'atau tanya langsung ke admin LPK lewat tombol WhatsApp di bawah ini.')
BULAN = ('Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember').split()

# Aksi yang boleh diputuskan model sendiri, dengan ambang dari validasi silang 5 lipat (224 data).
# refuse_politely sengaja tidak ada: keyakinan model untuk di_luar_konteks tidak pernah tinggi.
AMBANG_AKSI = {'greet': 0.45, 'show_contact_whatsapp': 0.45, 'redirect_quiz': 0.55}

HYBRID_PROMPT = SYSTEM_PROMPT + f"""
ATURAN TAMBAHAN
- Pengguna sering menulis singkat, tidak baku, atau salah ketik. Pahami maksudnya, lalu jawab langsung tanpa mengomentari ejaannya.
- Jika pesan bergantung pada percakapan sebelumnya, pakai riwayat untuk memahami maksudnya.
- Pilih hanya informasi KONTEKS yang menjawab pertanyaan, jangan menyebutkan semuanya.
- Jika pertanyaan tidak berkaitan dengan LPK, balas hanya dengan penanda {OFF_TOPIC_MARKER} tanpa kata lain. Jangan memakai {NO_INFO_MARKER} untuk kasus ini.
- Bandingkan setiap tanggal di KONTEKS dengan tanggal hari ini. Jangan menyebut tanggal yang sudah lewat sebagai jadwal pembukaan; katakan jadwal berikutnya perlu dicek di poster terbaru atau ke admin LPK.
- Jika pesan tidak bisa dipahami, minta pengguna menjelaskan ulang dengan ramah.
- Jika ditanya siapa kamu, jawab bahwa kamu SIKA, asisten virtual LPK. Jika ditanya siapa pembuatmu, katakan dengan sopan bahwa kamu tidak bisa membahas hal itu, lalu tawarkan bantuan seputar LPK.
"""


def tanggal_hari_ini() -> str:
    t = datetime.now(timezone(timedelta(hours=7)))      # WIB
    return f'{t.day} {BULAN[t.month - 1]} {t.year}'


def menyebut_admin(teks: str) -> bool:
    return bool(re.search(r'\badmin\b', teks.lower()))      # bukan "administrasi"


class HybridChatService:
    def __init__(self, router: IntentRouter, llm: LLMClient, entries=None, templates=None):
        self.router, self.llm = router, llm
        self.templates = templates or load_templates()
        self.entries = (entries or load_kb()) + as_entries(self.templates)

    def chat(self, message: str, history: Optional[List[dict]] = None) -> dict:
        r = self.router.route(message)
        out = {'reply': None, 'intent': r['intent'], 'confidence': r['confidence'], 'action': r['action'],
               'handoff': False, 'whatsapp_url': None, 'sources': [], 'needs_confirmation': False, 'error': None}

        if r['action'] == 'invalid_input':
            out['reply'] = static_reply('invalid_input')
            return out

        topik = pilih_topik(message)
        if topik == 'alamat':
            return self._static(out, 'show_contact_whatsapp')
        if topik in self.templates:
            t = self.templates[topik]
            out.update(action='answer_template', reply=t['jawaban'], sources=t['sumber'])
            if menyebut_admin(t['jawaban']):
                out['whatsapp_url'] = whatsapp_url()
            return out

        # Pesan seperti "makasih, terus syaratnya?" tidak boleh berhenti di sapaan.
        sapaan_panjang = r['action'] == 'greet' and len(preprocess(message).split()) > 4
        if r['confidence'] >= AMBANG_AKSI.get(r['action'], 2) and not sapaan_panjang:
            return self._static(out, r['action'])
        return self._gemini(out, message, history)

    @staticmethod
    def _static(out: dict, action: str) -> dict:
        out.update(action=action, reply=static_reply(action), handoff=action == 'handoff_admin')
        if action in ('handoff_admin', 'show_contact_whatsapp'):
            out['whatsapp_url'] = whatsapp_url()
        return out

    def _gemini(self, out: dict, message: str, history: Optional[List[dict]]) -> dict:
        recent = (history or [])[-2 * config.HISTORY_TURNS:] if config.HISTORY_TURNS > 0 else None
        system = f'{HYBRID_PROMPT}\nTANGGAL HARI INI: {tanggal_hari_ini()}\n'
        try:
            reply = self.llm.generate(system, build_user_prompt(message, self.entries, recent))
        except LLMError as e:
            out['error'] = {'code': e.code, 'message': str(e)}
            self._static(out, 'handoff_admin')
            out['reply'] = BUSY_REPLY
            return out
        if OFF_TOPIC_MARKER in reply:
            return self._static(out, 'refuse_politely')
        if NO_INFO_MARKER in reply:
            self._static(out, 'handoff_admin')
            out['reply'] = reply.replace(NO_INFO_MARKER, '').strip() or out['reply']
            return out
        out.update(action='answer_with_rag', reply=reply)
        if menyebut_admin(reply):
            out['whatsapp_url'] = whatsapp_url()        # jawaban menyuruh tanya admin: tombolnya ikut muncul
        return out
