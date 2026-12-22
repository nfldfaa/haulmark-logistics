/* Penjelasan tiap halaman dashboard untuk aksi cepat "Jelaskan halaman ini". */

export type Explain = {
  path: string;
  judul: string;
  komponen: string;
  ringkas: string;
  tampil: string[];
  baca: string[];
  jawab: string;
};

export const EXPLAIN: Explain[] = [
  {
    path: "/dashboard",
    judul: "Ringkasan",
    komponen: "Dashboard Overview",
    ringkas: "Gambaran kondisi armada bulan terakhir dibanding bulan sebelumnya, tren tiga tahun, dan tindakan yang paling mendesak.",
    tampil: [
      "Empat angka utama: ketepatan waktu, muatan, pendapatan, dan jarak tempuh.",
      "Tren volume muatan dan ketepatan waktu per bulan.",
      "Tiga rekomendasi prioritas tertinggi dan ringkasan hasil model.",
      "Status 8 KPI dan perbandingan per tahun.",
    ],
    baca: [
      "Kartu biru adalah indikator terpenting: ketepatan waktu kirim.",
      "Panah merah berarti memburuk dibanding bulan lalu, hijau berarti membaik.",
      "Garis putus-putus pada grafik ketepatan waktu adalah target 90%.",
    ],
    jawab: "Bagaimana kondisi operasi sekarang, dan apa yang harus diperhatikan lebih dulu?",
  },
  {
    path: "/dashboard/kpi",
    judul: "Monitoring KPI",
    komponen: "KPI Monitoring",
    ringkas: "Delapan indikator kinerja utama dengan target, status, dan tren 36 bulan.",
    tampil: [
      "Kartu KPI dengan nilai bulan ini, bilah pencapaian, dan status terhadap target.",
      "Grafik tren KPI yang dipilih beserta garis target.",
      "Rincian: bulan lalu, rata-rata tahun berjalan, dan berapa bulan memenuhi target.",
    ],
    baca: [
      "Garis hitam tegak di bilah adalah posisi target.",
      "Hijau = sesuai target, kuning = mendekati, merah = di bawah target.",
      "Beberapa KPI makin rendah makin baik, misalnya biaya BBM per km dan waktu tunggu bongkar.",
    ],
    jawab: "Indikator mana yang sudah aman dan mana yang perlu ditangani?",
  },
  {
    path: "/dashboard/visualisasi",
    judul: "Visualisasi Data",
    komponen: "Data Visualization",
    ringkas: "Pola pendapatan, keterlambatan, rute, pelanggan, dan biaya BBM dalam bentuk grafik.",
    tampil: [
      "Pendapatan per jenis muatan per bulan.",
      "Peta panas keterlambatan per hari berangkat dan bulan.",
      "Rute dengan ketepatan terendah dan hubungan jarak dengan ketepatan.",
      "Harga BBM, pelanggan terbesar, dan pengiriman per negara bagian.",
    ],
    baca: [
      "Filter tahun di kanan atas mengubah grafik pendapatan dan BBM.",
      "Di peta panas, cari hari di kiri lalu bulan di atas. Makin pekat, makin sering telat.",
      "Arahkan kursor ke grafik untuk melihat angka persisnya.",
    ],
    jawab: "Pola apa yang tersembunyi di data operasi?",
  },
  {
    path: "/dashboard/monitoring",
    judul: "Monitoring Data",
    komponen: "Data Monitoring",
    ringkas: "Pemantauan pengiriman terbaru, posisi terakhir armada, peringatan otomatis, dan kesehatan data.",
    tampil: [
      "Ringkasan 30 hari terakhir dan status armada.",
      "Peringatan yang dibuat otomatis dari aturan pemantauan.",
      "Tabel pengiriman terbaru dengan pencarian dan filter.",
      "Posisi terakhir tiap truk dan pengecekan kualitas data.",
    ],
    baca: [
      "Selisih positif berarti tiba setelah jadwal.",
      "Kualitas data dicek setiap pipeline dijalankan: sel kosong, ID ganda, dan relasi antartabel.",
    ],
    jawab: "Apa yang sedang terjadi di lapangan, dan apakah datanya bisa dipercaya?",
  },
  {
    path: "/dashboard/analisis",
    judul: "Analisis Cerdas",
    komponen: "Intelligent Analysis",
    ringkas: "Empat metode kecerdasan yang mengubah data mentah menjadi informasi yang bisa ditindaklanjuti.",
    tampil: [
      "Prediksi keterlambatan dengan regresi logistik.",
      "Peramalan volume muatan enam bulan ke depan.",
      "Deteksi truk boros BBM dengan robust z-score.",
      "Segmentasi rute dengan K-Means.",
    ],
    baca: [
      "Setiap tab punya panel Cara kerja yang menjelaskan metodenya.",
      "AUC 0,5 sama dengan menebak acak, 1 berarti sempurna.",
      "MAPE adalah rata-rata persentase meleset ramalan.",
    ],
    jawab: "Bagaimana sistem menganalisis data secara cerdas?",
  },
  {
    path: "/dashboard/rekomendasi",
    judul: "Rekomendasi",
    komponen: "Decision Support",
    ringkas: "Daftar tindakan berskor dari hasil analisis, ditambah simulasi what-if untuk menguji skenario.",
    tampil: [
      "Simulator peluang telat untuk satu pengiriman.",
      "Rekomendasi terurut dari skor prioritas, lengkap dengan alasan, tindakan, dan dampak.",
    ],
    baca: [
      "Skor 100 adalah tindakan paling berdampak di kategorinya.",
      "Tandai rekomendasi yang sudah dijalankan agar daftar tetap rapi.",
    ],
    jawab: "Apa yang sebaiknya dilakukan manajer, dan apa dampaknya?",
  },
  {
    path: "/dashboard/metodologi",
    judul: "Sumber & Metode",
    komponen: "Menu pendukung",
    ringkas: "Asal data, alur pengolahan, metode yang dipakai, dan jawaban pertanyaan tugas.",
    tampil: [
      "Kartu sumber data, termasuk keterangan bila datanya simulasi, dan daftar tabelnya.",
      "Alur lima tahap dari data mentah ke keputusan.",
      "Metode kecerdasan beserta hasil ujinya, asumsi, dan jawaban bagian E.",
    ],
    baca: ["Halaman ini bisa langsung dipakai sebagai bahan laporan dan presentasi."],
    jawab: "Dari mana data berasal dan bagaimana sistem bekerja?",
  },
];

export const explainFor = (pathname: string) =>
  [...EXPLAIN].reverse().find((e) => (e.path === "/dashboard" ? pathname === "/dashboard" || pathname === "/dashboard/" : pathname.startsWith(e.path))) ?? EXPLAIN[0];
