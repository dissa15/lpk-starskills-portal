Endpoint URL

Base URL: https://lpk-rekomendasi-api-production.up.railway.app

Dokumentasi Swagger UI: https://lpk-rekomendasi-api-production.up.railway.app/docs

Endpoint Prediksi: POST https://lpk-rekomendasi-api-production.up.railway.app/predict-rekomendasi

Spesifikasi Request
Format: multipart/form-data

Parameter Input:
1. Age (float) - contoh: 20
2. Gender (string) - Female atau Male
3. Education (int) - 0 (SMA/SMK/D3/S1) atau 1 (Pascasarjana)
4. Introversion_Score (float) - skala 0 - 10
5. Sensing_Score (float) - skala 0 - 10
6. Thinking_Score (float) - skala 0 - 10
7. Judging_Score (float) - skala 0 - 10
8. Interest (string) - Arts, Sports, Technology, Others, atau Unknown (wajib dikirim persis teks ini)
9. cv_file (file) - file PDF CV peserta
10. pakai_llm (boolean, opsional) - default false

Output JSON : Mengembalikan objek rekomendasi_teratas yang berisi Top 3 program pelatihan beserta skor kecocokan dan daftar skill yang relevan dari CV peserta.
