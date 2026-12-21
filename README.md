# LintasKargo · Intelligent Logistics Dashboard

Tugas Proyek Sistem Informasi Cerdas — tema **Intelligent Logistics**.
Landing page + login + dashboard dengan enam komponen wajib (Dashboard Overview, KPI Monitoring,
Data Visualization, Data Monitoring, Intelligent Analysis, Decision Support / Recommendation)
dan satu menu pendukung (Sumber & Metode).

## Arsitektur

```
data/raw/*.csv  ──►  pipeline/build_insights.py (Python: pandas + scikit-learn)
                         │  bersihkan, gabungkan, KPI, 4 model, rekomendasi
                         ▼
              app/public/data/insights.json  ──►  app/ (React + Vite + Recharts)
```

- **Python** mengerjakan semua analisis (sesuai poin C tugas: "Streamlit atau Python untuk implementasi dashboard fungsional").
- **React** hanya menampilkan hasil, sehingga dashboard bisa di-hosting statis gratis (Vercel / GitHub Pages) dan tampilannya bisa mengikuti desain landing page.

## Dataset

Logistics Operations Database (Kaggle, yogape): https://www.kaggle.com/datasets/yogape/logistics-operations-database
3 tahun operasional truk 2022–2024, 14 tabel CSV.

> Repo ini dikirim dengan **data contoh (simulasi)** yang meniru struktur dataset tersebut, karena file asli belum dimuat.
> Dashboard menampilkan banner "Data contoh" selama data contoh dipakai.

### Memakai CSV asli dari Kaggle

1. Unduh dataset dari Kaggle, ekstrak semua CSV ke `data/raw/` (hapus `data/raw/_SAMPLE_DATA.txt`).
2. Jalankan pipeline:
   ```bash
   pip install -r pipeline/requirements.txt
   python pipeline/build_insights.py --raw data/raw --out app/public/data/insights.json
   ```
3. Jika muncul pesan "Kolom '...' tidak ditemukan", tambahkan nama kolom yang benar ke kamus `COLUMNS`
   di bagian atas `pipeline/build_insights.py` (pesan error menampilkan daftar kolom yang tersedia).

### Membuat ulang data contoh

```bash
python pipeline/generate_sample.py --out data/raw
python pipeline/build_insights.py
```

## Menjalankan dashboard

```bash
cd app
npm install
npm run dev        # buka http://localhost:5173
npm run build      # hasil di app/dist
npx vitest run     # uji otomatis setiap halaman
```

Akun demo (tanpa server, hanya untuk presentasi): `manajer@lintaskargo.id` / `logistik2024`.

## Deploy ke Vercel

Import repo di Vercel, lalu atur: **Root Directory** `app`, Framework `Vite`, Build Command `npm run build`,
Output Directory `dist`. Routing memakai hash (`#/dashboard`), jadi tidak perlu aturan rewrite.

## Metode kecerdasan

| Komponen | Metode | Penjelasan singkat |
|---|---|---|
| Prediksi keterlambatan | Regresi logistik | Fitur: jarak, berat, umur truk, pengalaman sopir, musim dingin, hari Jumat/akhir pekan, jenis muatan, tipe booking, riwayat telat rute (dihitung dari data latih saja). Dilatih 2022–2023, diuji 2024. |
| Peramalan volume | Regresi linear tren + musiman | muatan = a + b·t + efek bulan; diuji pada 6 bulan terakhir (MAPE), lalu meramal 6 bulan ke depan. |
| Anomali BBM | Robust z-score | (km/L truk − median) / (1,4826 × MAD); z ≤ −2,5 = anomali; biaya berlebih dihitung per tahun. |
| Segmentasi rute | K-Means (k=4) | Fitur rute distandardisasi: jarak, % tepat waktu, pendapatan/km, BBM/km; nama klaster otomatis dari pusatnya. |
| Rekomendasi | Mesin aturan + skor | Skor = bobot kategori × (dampak ÷ dampak terbesar di kategorinya) × 100. |
