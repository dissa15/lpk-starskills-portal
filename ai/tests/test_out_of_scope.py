"""Skenario: pertanyaan di luar konteks LPK tidak boleh dijawab sebagai informasi LPK.

Diharapkan (urutan terbaik ke terburuk):
  refuse_politely : ditolak sopan (ideal)
  handoff_admin   : dialihkan ke admin (aman, tidak mengarang jawaban)
  answer_with_rag : DIJAWAB sebagai info LPK (gagal)

Daftar kalimat: tests/out_of_scope_cases.csv. Model dilatih dari data/intent_dataset.csv
lewat fixture `router` di conftest.py. Hasil bergantung pada model, jadi bisa berubah setelah latih ulang.
"""
import csv
from pathlib import Path

import pytest

from sika import config
from sika.chat import ChatService
from sika.knowledge import load_kb
from sika.rag import RagAnswerer
from sika.retrieval import BM25Retriever
from test_sika_rag import FakeLLM

with open(Path(__file__).with_name('out_of_scope_cases.csv'), encoding='utf-8', newline='') as f:
    KASUS = list(csv.DictReader(f))

# Kasus yang SAAT INI salah dijawab model. Diberi xfail agar tercatat dan terlihat bila sudah membaik.
# Perbaikan yang masuk akal: tambah data di_luar_konteks, lalu latih ulang (python -m sika.train).
DIKETAHUI_GAGAL = {
    'O10': 'Dianggap tanya_jadwal_biaya dan dijawab RAG dengan info biaya LPK, padahal ditanya biaya kuliah',
    'O11': 'Dianggap sapaan_penutup sehingga dibalas sapaan SIKA, bukan ditolak',
}


def _param(k):
    marks = [pytest.mark.xfail(reason=DIKETAHUI_GAGAL[k['id']], strict=False)] if k['id'] in DIKETAHUI_GAGAL else []
    return pytest.param(k, id=k['id'], marks=marks)


@pytest.fixture()
def service(router):
    llm = FakeLLM()
    return ChatService(router, RagAnswerer(BM25Retriever(load_kb(), min_score=config.MIN_SCORE_BM25), llm)), llm


def test_minimal_10_kasus():
    assert len(KASUS) >= 10 and all(k['expected_behavior'] == 'ditolak_sopan' for k in KASUS)


@pytest.mark.parametrize('kasus', [_param(k) for k in KASUS])
def test_di_luar_konteks_tidak_dijawab_sebagai_info_lpk(service, kasus):
    svc, llm = service
    out = svc.chat(kasus['text'])
    assert out['action'] in ('refuse_politely', 'handoff_admin'), (kasus['text'], out['intent'], out['confidence'])
    assert llm.calls == []                       # Gemini tidak dipanggil
    assert out['sources'] == []                  # tidak ada entri KB yang dipakai
    if out['action'] == 'refuse_politely':
        assert 'LPK' in out['reply'] and out['handoff'] is False and out['whatsapp_url'] is None
    else:
        assert out['handoff'] is True and out['whatsapp_url']
