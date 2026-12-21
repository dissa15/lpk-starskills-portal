"""Bandingkan model intent SIKA: data lama saja vs data lama + data tambahan.

Cara pakai (dari folder ai/):
  python retrain_compare.py --lama data/intent_dataset.csv --v2 data/intent_dataset_v2.csv --cap 40

Catatan penting:
- Split data uji (test_size=0.2, random_state=42, stratify) diambil dari data LAMA, sehingga 45 data uji
  sama untuk semua skenario dan hasilnya bisa dibandingkan dengan laporan.
- Pipeline di bawah mengikuti deskripsi laporan (TF-IDF word 1-2 + char_wb 2-4, LR C=1, balanced).
  Kalau pipeline di repo-mu punya langkah normalisasi teks, ganti fungsi buat_model() dengan milikmu
  supaya angkanya sama dengan 0,7367 di laporan.
- Skrip ini TIDAK menyimpan model dan tidak mengubah file apa pun.
"""
import argparse, re, warnings
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import make_pipeline, make_union
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, accuracy_score, classification_report

warnings.filterwarnings("ignore")

# Pertanyaan nyata dari pengunjung web (dikirim pihak LPK, 21 Des 2026) yang sebelumnya salah dijawab.
REGRESI = {
    "Apa saja persyaratannya": "tanya_syarat_pendaftaran",
    "Bagaimana cara daftar": "tanya_syarat_pendaftaran",
    "Apa saja syaratnya": "tanya_syarat_pendaftaran",
    "cara daftar": "tanya_syarat_pendaftaran",
    "Persyaratan mendaftar apa saja": "tanya_syarat_pendaftaran",
}


def buat_model():
    return make_pipeline(
        make_union(
            TfidfVectorizer(ngram_range=(1, 2)),
            TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4)),
        ),
        LogisticRegression(C=1, class_weight="balanced", max_iter=2000),
    )


def norm(s):
    return re.sub(r"[^a-z0-9 ]", "", str(s).lower()).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lama", required=True)
    ap.add_argument("--v2", required=True)
    ap.add_argument("--cap", type=int, default=40, help="maks. data tambahan per intent (0 = semua)")
    ap.add_argument("--ambang", type=float, default=0.25)
    a = ap.parse_args()

    lama = pd.read_csv(a.lama)
    v2 = pd.read_csv(a.v2)
    tr, te = train_test_split(lama, test_size=0.2, random_state=42, stratify=lama.intent)
    ada = set(lama.text.map(norm))
    tambahan = v2[~v2.text.map(norm).isin(ada)]
    tambahan = tambahan[~tambahan.text.map(norm).isin(set(te.text.map(norm)))]  # cegah kebocoran ke data uji
    if a.cap:
        tambahan_cap = pd.concat([g.sample(min(len(g), a.cap), random_state=1) for _, g in tambahan.groupby("intent")])
    else:
        tambahan_cap = tambahan

    skenario = {
        "A. lama saja": tr[["text", "intent"]],
        "B. lama + semua tambahan": pd.concat([tr, tambahan])[["text", "intent"]],
        f"D. lama + tambahan maks {a.cap}/intent": pd.concat([tr, tambahan_cap])[["text", "intent"]],
    }
    kelas = sorted(lama.intent.unique())
    tabel, f1kelas = [], {}
    for nama, d in skenario.items():
        m = buat_model().fit(d.text, d.intent)
        P = m.predict_proba(te.text)
        pred = m.classes_[P.argmax(1)]
        terjawab = P.max(1) >= a.ambang
        tabel.append({
            "skenario": nama, "n_latih": len(d),
            "macro_F1": round(f1_score(te.intent, pred, average="macro"), 4),
            "akurasi": round(accuracy_score(te.intent, pred), 4),
            f"terjawab@{a.ambang}": f"{terjawab.mean()*100:.1f}%",
        })
        r = classification_report(te.intent, pred, output_dict=True, zero_division=0)
        f1kelas[nama[:1]] = {c: round(r[c]["f1-score"], 2) for c in kelas}
        # uji regresi
        print(f"\n[{nama}] uji pertanyaan nyata dari LPK")
        for q, harus in REGRESI.items():
            p = m.predict_proba([q])[0]
            i = p.argmax()
            tanda = "OK " if m.classes_[i] == harus and p[i] >= a.ambang else "GAGAL"
            print(f"  {tanda} {q!r:40} -> {m.classes_[i]} ({p[i]:.2f})")
    print("\n", pd.DataFrame(tabel).to_string(index=False))
    print("\nF1 per intent:\n", pd.DataFrame(f1kelas))


if __name__ == "__main__":
    main()
