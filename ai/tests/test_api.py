"""Uji endpoint FastAPI (api/main.py) dengan LLM tiruan. Tidak memanggil Gemini asli.

Jalankan dari folder ai/:  pytest tests/test_api.py -v
Butuh httpx:               pip install -r requirements-api-test.txt
"""
import pytest
from fastapi.testclient import TestClient

from api import main as api_main
from api.main import create_app, normalisasi_riwayat
from api.schemas import RiwayatItem
from sika import config
from sika.chat import ChatService
from sika.knowledge import load_kb
from sika.llm import LLMQuotaExceeded, LLMTimeout, LLMUnavailable
from sika.rag import RagAnswerer
from sika.retrieval import BM25Retriever
from test_sika_rag import FakeLLM   # LLM tiruan milik uji RAG

PERTANYAAN_RAG = 'Syarat daftarnya apa saja?'


@pytest.fixture()
def buat_client(router):
    """Pabrik TestClient: setiap tes boleh memilih LLM tiruannya sendiri."""
    def _buat(llm):
        bm25 = BM25Retriever(load_kb(), min_score=config.MIN_SCORE_BM25)
        app = create_app(ChatService(router, RagAnswerer(bm25, llm)))
        return TestClient(app, raise_server_exceptions=False)
    return _buat


@pytest.fixture()
def client(buat_client):
    return buat_client(FakeLLM())


def data(resp):
    assert resp.status_code == 200, resp.text
    assert resp.json()['status'] == 'success'
    return resp.json()['data']


# ---------- Jalur normal ----------
def test_health(client):
    r = client.get('/api/v1/health')
    assert r.status_code == 200 and r.json()['status'] == 'ok' and r.json()['model_loaded'] is True


def test_alias_tanpa_awalan_tetap_jalan(client):
    assert client.get('/health').status_code == 200
    assert client.post('/chat', json={'message': 'Halo'}).status_code == 200
    assert client.post('/intent/classify', json={'text': 'Halo'}).status_code == 200


def test_classify(client):
    d = data(client.post('/api/v1/intent/classify', json={'text': PERTANYAAN_RAG}))
    assert set(d) == {'intent', 'confidence', 'action'}
    assert d['intent'] == 'tanya_syarat_pendaftaran' and d['action'] == 'answer_with_rag'


@pytest.mark.parametrize('pesan,action,handoff', [
    ('makasih kak', 'greet', False),
    (PERTANYAAN_RAG, 'answer_with_rag', False),
    ('Cocoknya aku ambil jurusan apa?', 'redirect_quiz', False),
    ('Alamat lpk dimana', 'show_contact_whatsapp', False),
    ('Siapa presiden Indonesia?', 'refuse_politely', False),
])
def test_chat_per_action(client, pesan, action, handoff):
    d = data(client.post('/api/v1/chat', json={'message': pesan}))
    assert d['action'] == action and d['handoff'] is handoff and d['reply']
    assert d['intent_category'] == d['intent']      # nama field yang dibaca Back-End
    assert d['error'] is None


def test_chat_info_tidak_ada_di_kb_dialihkan_ke_admin(buat_client):
    llm = FakeLLM()
    d = data(buat_client(llm).post('/api/v1/chat', json={'message': 'Apakah ada kelas akhir pekan di sini?'}))
    if d['intent'] != 'di_luar_konteks':
        assert d['action'] == 'handoff_admin' and d['handoff'] and d['whatsapp_url']
        assert llm.calls == []          # Gemini tidak dipanggil


def test_chat_menerima_kiriman_persis_seperti_back_end(client):
    """Bentuk body yang dikirim chatController.js: ada visitor_key dan riwayat sender_type."""
    body = {'session_id': 'abc', 'visitor_key': 'visitor-1', 'message': PERTANYAAN_RAG,
            'history': [{'sender_type': 'user', 'message_text': PERTANYAAN_RAG}]}
    assert data(client.post('/api/v1/chat', json=body))['action'] == 'answer_with_rag'


# ---------- Riwayat ----------
def test_normalisasi_format_back_end_dan_buang_duplikat():
    riwayat = [RiwayatItem(sender_type='user', message_text='Halo'),
               RiwayatItem(sender_type='bot', message_text='Halo juga'),
               RiwayatItem(sender_type='user', message_text='Biayanya?')]
    assert normalisasi_riwayat(riwayat, 'Biayanya?') == [
        {'role': 'user', 'content': 'Halo'}, {'role': 'assistant', 'content': 'Halo juga'}]


def test_normalisasi_format_sika_dan_abaikan_yang_rusak():
    riwayat = [RiwayatItem(role='user', content='a'), RiwayatItem(role='robot', content='b'),
               RiwayatItem(role='user', content='  '), RiwayatItem()]
    assert normalisasi_riwayat(riwayat, 'z') == [{'role': 'user', 'content': 'a'}]


def test_riwayat_masuk_ke_prompt_tanpa_pesan_ganda(buat_client):
    llm = FakeLLM()
    body = {'message': PERTANYAAN_RAG, 'history': [
        {'sender_type': 'user', 'message_text': 'pesan-lama-satu'},
        {'sender_type': 'bot', 'message_text': 'jawaban-lama-dua'},
        {'sender_type': 'user', 'message_text': PERTANYAAN_RAG}]}
    assert buat_client(llm).post('/api/v1/chat', json=body).status_code == 200
    prompt = llm.calls[0][1]
    assert 'pesan-lama-satu' in prompt and 'jawaban-lama-dua' in prompt
    assert prompt.count(PERTANYAAN_RAG) == 1


# ---------- 400: input tidak valid ----------
@pytest.mark.parametrize('body', [
    {'message': ''}, {'message': '   '}, {'message': '???'}, {'message': '\U0001F600'},
    {}, {'message': None}, {'message': 123}, {'message': 'a' * 501},
    {'message': 'Halo', 'history': 'bukan list'},
    {'message': 'Halo', 'history': [{'role': 'user', 'content': 'x'}] * 21},
    ['bukan', 'objek'],
])
def test_chat_input_tidak_valid(client, body):
    r = client.post('/api/v1/chat', json=body)
    assert r.status_code == 400
    assert r.json()['status'] == 'error' and r.json()['code'] == 'INVALID_INPUT' and r.json()['message']


def test_chat_json_rusak(client):
    r = client.post('/api/v1/chat', content='{rusak', headers={'Content-Type': 'application/json'})
    assert r.status_code == 400 and r.json()['code'] == 'INVALID_INPUT'


@pytest.mark.parametrize('body', [{'text': ''}, {'text': '???'}, {}, {'text': 5}])
def test_classify_input_tidak_valid(client, body):
    r = client.post('/api/v1/intent/classify', json=body)
    assert r.status_code == 400 and r.json()['code'] == 'INVALID_INPUT'


# ---------- 503 dan 504: Gemini bermasalah ----------
@pytest.mark.parametrize('galat,status,kode', [
    (LLMTimeout('lambat'), 504, 'AI_TIMEOUT'),
    (LLMQuotaExceeded('kuota habis'), 503, 'AI_UNAVAILABLE'),
    (LLMUnavailable('layanan mati'), 503, 'AI_UNAVAILABLE'),
])
def test_gemini_gagal(buat_client, galat, status, kode):
    r = buat_client(FakeLLM(error=galat)).post('/api/v1/chat', json={'message': PERTANYAAN_RAG})
    assert r.status_code == status
    j = r.json()
    assert j['status'] == 'error' and j['code'] == kode
    # Balasan ramah dan tautan WhatsApp tetap ada supaya pengunjung punya jalan keluar
    assert j['data']['handoff'] is True and j['data']['action'] == 'handoff_admin'
    assert j['data']['whatsapp_url'].startswith('https://wa.me/') and 'WhatsApp' in j['data']['reply']
    assert j['data']['error']['code'] == status


def test_gemini_gagal_tidak_memengaruhi_jalur_tanpa_gemini(buat_client):
    client = buat_client(FakeLLM(error=LLMTimeout('lambat')))
    assert data(client.post('/api/v1/chat', json={'message': 'makasih kak'}))['action'] == 'greet'


# ---------- 500: bug tak terduga ----------
def test_error_tak_terduga_tidak_membocorkan_detail(buat_client):
    r = buat_client(FakeLLM(error=RuntimeError('rahasia-internal'))).post(
        '/api/v1/chat', json={'message': PERTANYAAN_RAG})
    assert r.status_code == 500 and r.json()['code'] == 'INTERNAL_ERROR'
    assert 'rahasia-internal' not in r.text


# ---------- Model belum dilatih ----------
def test_model_belum_ada_api_tetap_menyala(monkeypatch):
    def tanpa_model(*args, **kwargs):
        raise FileNotFoundError('Model tidak ditemukan. Latih dulu dengan: python -m sika.train')
    monkeypatch.setattr(api_main, 'IntentRouter', tanpa_model)
    with TestClient(create_app(), raise_server_exceptions=False) as c:   # 'with' menjalankan startup
        h = c.get('/api/v1/health').json()
        assert h['status'] == 'degraded' and h['model_loaded'] is False and h['detail']
        r = c.post('/api/v1/chat', json={'message': 'Halo'})
        assert r.status_code == 503 and r.json()['code'] == 'SERVICE_NOT_READY'
        assert c.get('/docs').status_code == 200


def test_gemini_belum_diatur_rag_dialihkan_ke_admin(router, monkeypatch):
    monkeypatch.setattr(config, 'GEMINI_API_KEY', '')
    monkeypatch.setattr(api_main, 'IntentRouter', lambda: router)
    with TestClient(create_app(), raise_server_exceptions=False) as c:
        assert c.get('/api/v1/health').json()['llm_configured'] is False
        assert c.post('/api/v1/chat', json={'message': 'Halo'}).status_code == 200
        r = c.post('/api/v1/chat', json={'message': PERTANYAAN_RAG})
        assert r.status_code == 503 and r.json()['data']['handoff'] is True


# ---------- Swagger dan rute lain ----------
def test_swagger_dan_openapi(client):
    assert client.get('/docs').status_code == 200
    skema = client.get('/openapi.json').json()
    assert {'/api/v1/health', '/api/v1/chat', '/api/v1/intent/classify'} <= set(skema['paths'])
    assert '/chat' not in skema['paths']                    # alias disembunyikan
    assert '422' not in skema['paths']['/api/v1/chat']['post']['responses']
    assert {'400', '503', '504'} <= set(skema['paths']['/api/v1/chat']['post']['responses'])


def test_rute_tidak_ada_memakai_format_error_yang_sama(client):
    r = client.get('/tidak-ada')
    assert r.status_code == 404 and r.json()['status'] == 'error'


# ---------- Kunci rahasia antar-layanan (X-Internal-Key) ----------
KUNCI = 'kunci-uji-123'


def test_tanpa_kunci_di_lingkungan_semua_rute_terbuka(client, monkeypatch):
    monkeypatch.delenv('INTERNAL_API_KEY', raising=False)
    assert client.post('/api/v1/chat', json={'message': 'Halo'}).status_code == 200


def test_kunci_aktif_tanpa_header_ditolak_401(client, monkeypatch):
    monkeypatch.setenv('INTERNAL_API_KEY', KUNCI)
    for rute, isi in [('/api/v1/chat', {'message': 'Halo'}),
                      ('/api/v1/intent/classify', {'text': 'Halo'}),
                      ('/chat', {'message': 'Halo'})]:          # alias tanpa awalan juga dijaga
        r = client.post(rute, json=isi)
        assert r.status_code == 401, rute
        assert r.json()['status'] == 'error' and r.json()['code'] == 'UNAUTHORIZED'
        assert 'data' not in r.json()


def test_kunci_salah_ditolak_dan_tidak_dibocorkan(client, monkeypatch):
    monkeypatch.setenv('INTERNAL_API_KEY', KUNCI)
    r = client.post('/api/v1/chat', json={'message': 'Halo'}, headers={'X-Internal-Key': 'salah'})
    assert r.status_code == 401
    assert KUNCI not in r.text


def test_kunci_benar_lolos(client, monkeypatch):
    monkeypatch.setenv('INTERNAL_API_KEY', KUNCI)
    r = client.post('/api/v1/chat', json={'message': 'Halo'}, headers={'X-Internal-Key': KUNCI})
    assert r.status_code == 200 and r.json()['status'] == 'success'
    r = client.post('/api/v1/intent/classify', json={'text': 'Halo'}, headers={'X-Internal-Key': KUNCI})
    assert r.status_code == 200


def test_kunci_diperiksa_sebelum_validasi_input(client, monkeypatch):
    monkeypatch.setenv('INTERNAL_API_KEY', KUNCI)
    # tanpa kunci + isi tidak valid: tetap 401, bukan 400 (tidak memberi petunjuk ke orang luar)
    assert client.post('/api/v1/chat', json={}).status_code == 401
    # dengan kunci + isi tidak valid: 400 seperti biasa
    r = client.post('/api/v1/chat', json={}, headers={'X-Internal-Key': KUNCI})
    assert r.status_code == 400 and r.json()['code'] == 'INVALID_INPUT'


def test_health_tetap_terbuka_saat_kunci_aktif(client, monkeypatch):
    monkeypatch.setenv('INTERNAL_API_KEY', KUNCI)
    assert client.get('/api/v1/health').status_code == 200
