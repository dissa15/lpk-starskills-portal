"""Uji model intent pada dataset EKSTERNAL (ditulis orang lain), sebagai uji independen.

Model dilatih dari nol memakai SEMUA data utama (data/intent_dataset.csv), lalu diuji pada file lain
(misalnya data/intent_dataset_noven.csv). Karena kalimat uji ditulis penulis berbeda, skornya lebih jujur
daripada skor pada data uji yang berasal dari penulis yang sama dengan data latih.

Jalankan dari folder ai/:
    python -m sika.eval_external --data data/intent_dataset_noven.csv
"""
from __future__ import annotations

import argparse

import pandas as pd
from sklearn.metrics import accuracy_score, classification_report, f1_score

from . import config
from .preprocess import preprocess
from .train import build_pipeline


def evaluate(train_csv, test_csv) -> dict:
    train = pd.read_csv(train_csv)
    test = pd.read_csv(test_csv)
    for name, df in (('data latih', train), ('data uji', test)):
        missing = {'text', 'intent'} - set(df.columns)
        if missing:
            raise ValueError(f'Kolom {sorted(missing)} tidak ada di {name}')

    train['clean'] = train['text'].apply(preprocess)
    test['clean'] = test['text'].apply(preprocess)

    known = set(train['intent'])
    unknown = sorted(set(test['intent']) - known)            # label salah ketik atau kelas baru
    seen = set(train['clean'])
    duplicates = test[test['clean'].isin(seen)]              # kalimat uji yang sama dengan data latih
    clean_test = test[test['intent'].isin(known) & ~test['clean'].isin(seen)].copy()
    if clean_test.empty:
        raise ValueError('Tidak ada kalimat uji yang valid setelah label tidak dikenal dan duplikat dikeluarkan')

    model = build_pipeline().fit(train['clean'], train['intent'])
    pred = model.predict(clean_test['clean'])
    clean_test['prediksi'] = pred

    return {
        'n_train': len(train), 'n_test_total': len(test), 'n_test_used': len(clean_test),
        'unknown_labels': unknown, 'n_duplicates': len(duplicates),
        'class_counts': test['intent'].value_counts().to_dict(),
        'accuracy': float(accuracy_score(clean_test['intent'], pred)),
        'macro_f1': float(f1_score(clean_test['intent'], pred, average='macro')),
        'report': classification_report(clean_test['intent'], pred, digits=3, zero_division=0),
        'errors': clean_test[clean_test['intent'] != clean_test['prediksi']][['text', 'intent', 'prediksi']],
    }


def main() -> None:
    ap = argparse.ArgumentParser(description='Uji model intent pada dataset eksternal')
    ap.add_argument('--data', required=True, help='CSV uji eksternal (kolom: text, intent)')
    ap.add_argument('--train', default=str(config.DATA_PATH), help='CSV data latih utama')
    args = ap.parse_args()

    r = evaluate(args.train, args.data)
    print(f"Data latih: {r['n_train']} kalimat | data uji eksternal: {r['n_test_total']} kalimat")
    if r['unknown_labels']:
        print(f"PERINGATAN label intent tidak dikenal (periksa salah ketik), dikeluarkan dari uji: {r['unknown_labels']}")
    if r['n_duplicates']:
        print(f"PERINGATAN {r['n_duplicates']} kalimat uji identik dengan data latih, dikeluarkan dari uji")
    print(f"Kalimat yang dinilai: {r['n_test_used']}")
    print('Jumlah per intent (data uji):', r['class_counts'], '\n')
    print(f"Akurasi  : {r['accuracy']:.4f}")
    print(f"Macro-F1 : {r['macro_f1']:.4f}\n")
    print(r['report'])
    if len(r['errors']):
        print(f"Kalimat yang salah diprediksi ({len(r['errors'])}):")
        print(r['errors'].to_string(index=False))


if __name__ == '__main__':
    main()
