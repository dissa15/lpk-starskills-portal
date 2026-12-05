# Dashboard Tren Siswa LPK Stars Skill Innovation (2023 - 2026)

`Dataset_Visualisasi_LPK_Star_Skills_Innovations_2023_2026.xlsx`.

## Struktur File
- `index.html` — Tampilan dashboard utama.
- `style.css` — Styling tema krem/beige hangat dan responsif.
- `app.js` — Pembacaan file Excel (`SheetJS`), grafik garis (`Chart.js`), filter interaktif, dan keterangan jumlah siswa.
- `Dataset_Visualisasi_LPK_Star_Skills_Innovations_2023_2026.xlsx` — Dataset peserta (`No`, `Nama Peserta`, `Tahun`, `Jurusan`).

## Cara Integrasi ke Website Utama
Simpan seluruh file dalam satu folder publik (misalnya `public/dashboard-tren/`), lalu sisipkan menggunakan `<iframe>`:
```html
<iframe
  src="/dashboard-tren/index.html"
  width="100%"
  height="680"
  style="border: none; border-radius: 24px;"
  title="Dashboard Tren Siswa LPK Stars Skill Innovation">
</iframe>
```
