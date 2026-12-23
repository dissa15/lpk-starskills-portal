"""Jawaban siap pakai (tanpa Gemini) untuk pertanyaan basic. Isi jawaban: data/jawaban_template.csv.

Template hanya dipakai bila SEMUA kata di pertanyaan dikenal dan hanya menyebut satu topik.
Ada satu saja kata asing (typo, umur, nama jurusan, topik lain), pertanyaan diteruskan ke Gemini.
"""
from __future__ import annotations

import csv
from pathlib import Path
from typing import Dict, Optional

from . import config
from .knowledge import Entry
from .preprocess import preprocess

TOPIK: Dict[str, set] = {
    'syarat': {'syarat', 'syaratnya', 'persyaratan', 'persyaratannya'},
    'biaya': {'biaya', 'biayanya', 'bayar', 'bayarnya', 'gratis', 'harga', 'harganya', 'berbayar'},
    'sertifikat': {'sertifikat', 'sertifikatnya'},
    'fasilitas': {'fasilitas', 'fasilitasnya'},
    'program': {'program', 'programnya', 'jurusan', 'jurusannya'},
    'alamat': {'alamat', 'alamatnya', 'lokasi', 'lokasinya'},
}
DAFTAR = {'daftar', 'daftarnya', 'mendaftar', 'pendaftaran', 'pendaftarannya'}
CARA = {'cara', 'caranya', 'gimana', 'bagaimana', 'gmn', 'langkah', 'langkahnya', 'alur', 'alurnya',
        'prosedur', 'prosedurnya', 'mana', 'dimana'}
PENGISI = set('''apa saja apakah untuk buat dan di ke ini itu ya yah kak min admin dong sih nya ada yang
mau ingin saya aku ikut pelatihan pelatihannya peserta lpk sini star skills innovations tersedia
berapa dapat tolong info tanya halo hai permisi'''.split())
IDENTITAS = {'kamu siapa', 'siapa kamu', 'ini siapa', 'siapa ini', 'sika siapa', 'siapa sika', 'sika itu siapa',
             'sika itu apa', 'apa itu sika', 'kamu itu siapa', 'nama kamu siapa', 'siapa nama kamu', 'kamu bot',
             'kamu robot', 'ini bot'}


def pilih_topik(question: str) -> Optional[str]:
    teks = preprocess(question)
    kata = set(teks.split())
    if teks in IDENTITAS:
        return 'identitas'
    cocok = [t for t, kunci in TOPIK.items() if kata & kunci]
    sisa = kata - PENGISI - CARA - DAFTAR
    for t in cocok:
        sisa -= TOPIK[t]
    if sisa or len(cocok) > 1:
        return None
    ada_daftar, ada_cara = bool(kata & DAFTAR), bool(kata & CARA)
    if ada_daftar and ada_cara and cocok in ([], ['syarat'], ['program']):
        return 'daftar'                      # jawabannya juga memuat syarat
    return cocok[0] if cocok else None


def load_templates(path: Optional[Path] = None) -> Dict[str, dict]:
    with open(Path(path or config.TEMPLATE_PATH), newline='', encoding='utf-8') as f:
        return {r['topik']: {'judul': r['judul'], 'jawaban': r['jawaban'].strip(),
                             'sumber': [s for s in (r['sumber'] or '').split(';') if s]}
                for r in csv.DictReader(f)}


def as_entries(templates: Dict[str, dict]) -> list:
    """Template ikut dikirim ke Gemini supaya info di dua tempat tidak berbeda (misalnya cara daftar)."""
    return [Entry(f'T-{t}', 'template', v['judul'], v['jawaban'], 'terverifikasi') for t, v in templates.items()]
