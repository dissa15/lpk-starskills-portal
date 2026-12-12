"""Uji skrip evaluasi eksternal dengan data buatan kecil (bukan data sebenarnya)."""
import pandas as pd
import pytest

from sika import config
from sika.eval_external import evaluate


def test_evaluate_on_external_csv(tmp_path):
    main = pd.read_csv(config.DATA_PATH)
    ext = pd.DataFrame({
        'text': ['Berapa biaya untuk ikut pelatihan di sini?',
                 'Boleh tahu alamat kantornya?',
                 'Halo selamat pagi',
                 main['text'].iloc[0],            # duplikat dari data latih, harus dikeluarkan
                 'Kalimat dengan label salah ketik'],
        'intent': ['tanya_jadwal_biaya', 'tanya_kontak_lokasi', 'sapaan_penutup',
                   main['intent'].iloc[0], 'intent_tidak_ada'],
    })
    path = tmp_path / 'ext.csv'
    ext.to_csv(path, index=False)

    r = evaluate(config.DATA_PATH, path)
    assert r['n_test_total'] == 5 and r['n_test_used'] == 3
    assert r['unknown_labels'] == ['intent_tidak_ada']
    assert r['n_duplicates'] == 1
    assert 0.0 <= r['macro_f1'] <= 1.0 and 0.0 <= r['accuracy'] <= 1.0


def test_missing_columns_rejected(tmp_path):
    path = tmp_path / 'salah.csv'
    pd.DataFrame({'kalimat': ['a'], 'label': ['b']}).to_csv(path, index=False)
    with pytest.raises(ValueError):
        evaluate(config.DATA_PATH, path)


def test_no_valid_rows_rejected(tmp_path):
    path = tmp_path / 'kosong.csv'
    pd.DataFrame({'text': ['x y z'], 'intent': ['intent_tidak_ada']}).to_csv(path, index=False)
    with pytest.raises(ValueError):
        evaluate(config.DATA_PATH, path)
