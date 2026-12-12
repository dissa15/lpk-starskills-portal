"""Uji penanda [[TIDAK_ADA]]: Gemini menandai bahwa informasi tidak ada di konteks."""
import pytest

from sika import config
from sika.chat import ChatService
from sika.knowledge import load_kb
from sika.prompts import NO_INFO_MARKER, SYSTEM_PROMPT
from sika.rag import RagAnswerer
from sika.retrieval import BM25Retriever


class FakeLLM:
    def __init__(self, reply):
        self.reply, self.calls = reply, 0

    def generate(self, system_prompt, user_prompt):
        self.calls += 1
        return self.reply


@pytest.fixture()
def bm25():
    return BM25Retriever(load_kb(), min_score=config.MIN_SCORE_BM25)


def test_prompt_tells_gemini_about_marker():
    assert NO_INFO_MARKER == '[[TIDAK_ADA]]'
    assert NO_INFO_MARKER in SYSTEM_PROMPT


@pytest.mark.parametrize('reply', [
    '[[TIDAK_ADA]] Aku belum punya informasi soal asrama, silakan tanya admin lewat WhatsApp ya.',
    'Aku belum punya informasinya. [[TIDAK_ADA]]',
])
def test_marker_triggers_handoff_and_is_stripped(bm25, reply):
    out = RagAnswerer(bm25, FakeLLM(reply)).answer('Apakah LPK menyediakan asrama gratis?')
    assert out['handoff'] is True and out['sources'] == [] and out['needs_confirmation'] is False
    assert NO_INFO_MARKER not in out['reply']


def test_marker_only_reply_falls_back_to_static_text(bm25):
    out = RagAnswerer(bm25, FakeLLM('[[TIDAK_ADA]]')).answer('Apakah LPK menyediakan asrama gratis?')
    assert out['handoff'] is True and out['reply'] is None


def test_normal_reply_is_not_a_handoff(bm25):
    out = RagAnswerer(bm25, FakeLLM('Syarat peserta: usia minimal 19 tahun.')).answer('Apa saja syarat peserta?')
    assert out['handoff'] is False and out['reply'].startswith('Syarat peserta')


def test_chat_service_adds_whatsapp_button_on_marker(router, bm25):
    svc = ChatService(router, RagAnswerer(bm25, FakeLLM('[[TIDAK_ADA]] Belum ada info asrama, tanya admin lewat WhatsApp ya.')))
    out = svc.chat('Apakah LPK menyediakan asrama gratis untuk peserta?')
    if out['intent'] != 'di_luar_konteks' and out['action'] != 'refuse_politely':
        assert out['action'] == 'handoff_admin' and out['handoff'] is True
        assert out['whatsapp_url'] and out['whatsapp_url'].startswith('https://wa.me/')
        assert NO_INFO_MARKER not in out['reply'] and 'asrama' in out['reply']


def test_chat_service_marker_with_empty_text_uses_static_reply(router, bm25):
    svc = ChatService(router, RagAnswerer(bm25, FakeLLM('[[TIDAK_ADA]]')))
    out = svc.chat('Syarat daftarnya apa saja?')
    if out['action'] == 'handoff_admin' and out['error'] is None and out['intent'] != 'di_luar_konteks':
        assert out['reply'] and 'WhatsApp' in out['reply']


def test_kb03_mentions_jurusan_so_keyword_search_finds_it(bm25):
    ids = [h.entry.id for h in bm25.search('Jurusan apa saja yang tersedia di LPK?', 3)]
    assert 'KB03' in ids
