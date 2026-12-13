"""Uji model cadangan pada GeminiClient (tanpa jaringan)."""
import pytest
from google.genai import errors

from sika.llm import (GeminiClient, LLMAuthError, LLMQuotaExceeded, LLMTimeout, LLMUnavailable)


class Resp:
    def __init__(self, text):
        self.text = text


class ReadTimeout(Exception):          # namanya memuat 'timeout', seperti error httpx
    pass


def make_client(behaviors, fallbacks=('m2',)):
    """behaviors: {nama_model: 'ok' | kode_http | Exception}. Mengembalikan (client, daftar_model_yang_dipanggil)."""
    client = GeminiClient(api_key='kunci-palsu', model='m1', fallback_models=list(fallbacks))
    calls = []

    def fake(**kwargs):
        model = kwargs['model']
        calls.append(model)
        b = behaviors[model]
        if b == 'ok':
            return Resp(f'jawaban dari {model}')
        if isinstance(b, Exception):
            raise b
        cls = errors.ServerError if b >= 500 else errors.ClientError
        raise cls(b, {'error': {'message': 'x', 'status': 'X'}})

    client._client.models.generate_content = fake
    return client, calls


def test_fallback_used_when_primary_overloaded():
    client, calls = make_client({'m1': 503, 'm2': 'ok'})
    assert client.generate('s', 'u') == 'jawaban dari m2'
    assert calls == ['m1', 'm2'] and client.last_model == 'm2'


def test_primary_success_does_not_call_fallback():
    client, calls = make_client({'m1': 'ok', 'm2': 'ok'})
    assert client.generate('s', 'u') == 'jawaban dari m1'
    assert calls == ['m1']


@pytest.mark.parametrize('primary_failure,exc', [
    (429, LLMQuotaExceeded), (504, LLMTimeout), (ReadTimeout('lambat'), LLMTimeout)])
def test_fallback_on_quota_and_timeout(primary_failure, exc):
    client, calls = make_client({'m1': primary_failure, 'm2': 'ok'})
    assert client.generate('s', 'u') == 'jawaban dari m2'
    assert calls == ['m1', 'm2']


def test_model_not_found_tries_next():
    client, calls = make_client({'m1': 404, 'm2': 'ok'})
    assert client.generate('s', 'u') == 'jawaban dari m2'


def test_bad_key_is_not_retried():
    client, calls = make_client({'m1': 403, 'm2': 'ok'})
    with pytest.raises(LLMAuthError):
        client.generate('s', 'u')
    assert calls == ['m1']


def test_all_models_fail_reports_primary_error():
    client, calls = make_client({'m1': 503, 'm2': 429})
    with pytest.raises(LLMUnavailable):          # kegagalan model utama (503) yang dilaporkan
        client.generate('s', 'u')
    assert calls == ['m1', 'm2']


def test_no_fallback_configured_single_attempt():
    client, calls = make_client({'m1': 503}, fallbacks=())
    with pytest.raises(LLMUnavailable):
        client.generate('s', 'u')
    assert calls == ['m1']


def test_duplicate_fallback_name_ignored():
    client, calls = make_client({'m1': 503}, fallbacks=('m1',))
    with pytest.raises(LLMUnavailable):
        client.generate('s', 'u')
    assert calls == ['m1']
