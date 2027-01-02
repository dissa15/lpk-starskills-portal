"""Uji alur hybrid (SIKA_MODE=hybrid) dengan Gemini tiruan."""
import pytest
from fastapi.testclient import TestClient

from api.main import create_app
from sika import config
from sika.chat import ChatService, build_chat_service
from sika.hybrid import BUSY_REPLY, HybridChatService, tanggal_hari_ini
from sika.knowledge import load_kb
from sika.llm import LLMTimeout
from sika.templates import load_templates
from test_sika_rag import FakeLLM


def chat(router, text, reply='ok', error=None, history=None):
    llm = FakeLLM(reply, error)
    return HybridChatService(router, llm).chat(text, history), llm


@pytest.mark.parametrize('text,awal', [
    ('Apa saja persyaratannya', 'Syarat'), ('syaratnya apa', 'Syarat'), ('Bagaimana cara daftar', 'Cara daftar'),
    ('daftarnya di mana', 'Cara daftar'), ('biayanya berapa', 'Pelatihan'), ('kamu siapa', 'Aku SIKA')])
def test_basic_tanpa_gemini(router, text, awal):
    out, llm = chat(router, text)
    assert out['action'] == 'answer_template' and out['reply'].startswith(awal) and llm.calls == []


@pytest.mark.parametrize('text', [
    'sarat dftar ap aj', 'klo mau ikut gmn kak', 'umur 35 masih boleh daftar?', 'syarat jurusan AC apa',
    'cara daftar CPNS', 'syarat bikin SIM apa saja', 'makasih, terus syaratnya apa'])
def test_ragu_atau_spesifik_ke_gemini(router, text):
    out, llm = chat(router, text)
    assert out['action'] == 'answer_with_rag' and len(llm.calls) == 1
    prompt = llm.calls[0][1]
    assert all(f'[{e.id}]' in prompt for e in load_kb()) and '[T-daftar]' in prompt


def test_riwayat_ikut_dikirim(router):
    _, llm = chat(router, 'kalau yang listrik?', history=[{'role': 'user', 'content': 'durasi AC berapa'}])
    assert 'durasi AC berapa' in llm.calls[0][1]


def test_penanda(router):
    out, _ = chat(router, 'cara daftar CPNS', '[[LUAR_TOPIK]]')
    assert out['action'] == 'refuse_politely' and '[[' not in out['reply'] and not out['handoff']
    out, _ = chat(router, 'ada asrama nggak', '[[TIDAK_ADA]] Belum ada info asrama.')
    assert out['handoff'] and out['whatsapp_url'] and out['reply'] == 'Belum ada info asrama.'


def test_gemini_gagal_ke_admin(router):
    out, _ = chat(router, 'sarat dftar ap aj', error=LLMTimeout('lambat'))
    assert out['handoff'] and out['error']['code'] == 504 and out['whatsapp_url']
    assert out['reply'] == BUSY_REPLY


def test_tanggal_hari_ini_dikirim(router):
    _, llm = chat(router, 'kapan pendaftaran dibuka')
    assert f'TANGGAL HARI INI: {tanggal_hari_ini()}' in llm.calls[0][0]


def test_tombol_whatsapp_muncul_bila_menyebut_admin(router):
    assert chat(router, 'umur 35 masih boleh daftar?', 'Pastikan ke admin LPK ya.')[0]['whatsapp_url']
    assert chat(router, 'umur 35 masih boleh daftar?', 'Boleh.')[0]['whatsapp_url'] is None
    assert chat(router, 'ada jurusan apa aja')[0]['whatsapp_url'] is None     # "Administrasi" bukan admin


def test_lewat_api(router):
    c = TestClient(create_app(HybridChatService(router, FakeLLM())))
    r = c.post('/api/v1/chat', json={'message': 'syaratnya apa'})
    assert r.status_code == 200 and r.json()['data']['action'] == 'answer_template'


def test_pilihan_mode(router, monkeypatch):
    assert type(build_chat_service(router, FakeLLM())) is ChatService
    monkeypatch.setattr(config, 'MODE', 'hybrid')
    assert type(build_chat_service(router, FakeLLM())) is HybridChatService
    monkeypatch.setattr(config, 'MODE', 'salah')
    with pytest.raises(ValueError):
        build_chat_service(router, FakeLLM())


def test_sumber_template_ada_di_kb():
    ids = {e.id for e in load_kb()}
    assert all(set(t['sumber']) <= ids for t in load_templates().values())
