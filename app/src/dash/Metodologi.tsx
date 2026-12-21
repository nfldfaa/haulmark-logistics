/* eslint-disable @typescript-eslint/no-explicit-any */
import { num, PageHead, Panel, useData } from "../lib";

const TABEL: Record<string, string> = {
  customers: "Pelanggan, tipe kontrak, potensi pendapatan",
  facilities: "Gudang, terminal, pusat distribusi",
  routes: "Koridor asal–tujuan, jarak, tarif, waktu transit",
  drivers: "Sopir, pengalaman, status kerja",
  trucks: "Truk, tahun model, status",
  trailers: "Trailer dan jenisnya",
  loads: "Muatan: tanggal, jenis, berat, pendapatan",
  trips: "Perjalanan: sopir, truk, jarak aktual, BBM",
  delivery_events: "Jadwal vs waktu aktual muat/bongkar",
  fuel_purchases: "Pembelian BBM per perjalanan",
  maintenance_records: "Perawatan, biaya, downtime",
  safety_incidents: "Insiden keselamatan dan klaim",
};

export default function Metodologi() {
  const { data } = useData();
  const meta = data.meta;
  const a = data.analisis;
  return (
    <>
      <PageHead
        kode="+ / Menu pendukung"
        judul={<>Sumber &amp; <span className="hl">metode</span></>}
        desc="Menjawab bagaimana sistem memperoleh data, mengolahnya, dan menghasilkan informasi cerdas. Halaman ini bisa langsung dipakai sebagai bahan laporan."
      />

      <Panel title="Alur sistem" meta="dari data mentah ke keputusan">
        <div className="flow">
          {[
            ["01", "Memperoleh data", `Unduh ${data.monitoring.kualitas_data.length} file CSV dari Kaggle (${meta.periode.dari} s.d. ${meta.periode.sampai}).`],
            ["02", "Membersihkan", "Ubah format tanggal, isi nilai kosong, konversi mil→km, lb→kg, galon→liter, cek duplikat dan relasi."],
            ["03", "Mengolah", "Gabungkan muatan, perjalanan, event pengiriman, BBM, sopir, dan truk menjadi satu tabel fakta."],
            ["04", "Menganalisis", "Hitung KPI bulanan, latih model prediksi telat, ramal volume, deteksi anomali BBM, klaster rute."],
            ["05", "Merekomendasikan", "Aturan keputusan mengubah temuan menjadi tindakan berskor dan simulasi what-if."],
          ].map(([n, h, p]) => (
            <div key={n}>
              <span className="n">{n}</span>
              <h5>{h}</h5>
              <p>{p}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid g2">
        <Panel title="Dataset" meta="sumber data">
          <p style={{ marginTop: 0, fontSize: 14 }}>
            <b>{meta.dataset}</b>
            <br />
            <a href={meta.sumber_url} target="_blank" rel="noreferrer" style={{ color: "var(--blue)" }}>
              Halaman dataset di Kaggle ↗
            </a>
          </p>
          <p className="muted" style={{ fontSize: 14 }}>{meta.satuan}</p>
          {meta.data_contoh && (
            <p className="banner" style={{ fontSize: 13 }}>
              Versi ini memakai data contoh hasil simulasi dengan struktur tabel yang sama. Ganti dengan CSV asli lalu jalankan ulang pipeline.
            </p>
          )}
          <table className="tbl">
            <thead><tr><th>Tabel</th><th>Isi</th><th className="num">Baris</th></tr></thead>
            <tbody>
              {data.monitoring.kualitas_data.map((t: any) => (
                <tr key={t.tabel}><td className="mono">{t.tabel}</td><td>{TABEL[t.tabel] ?? "-"}</td><td className="num">{num(t.baris)}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Metode kecerdasan" meta="ringkasan untuk laporan">
          <table className="tbl">
            <thead><tr><th>Komponen</th><th>Metode</th><th>Hasil</th></tr></thead>
            <tbody>
              <tr><td>Prediksi keterlambatan</td><td>{a.prediksi_telat.metode}</td><td>AUC {num(a.prediksi_telat.metrik.auc, 3)}, akurasi {num(a.prediksi_telat.metrik.akurasi, 1)}%</td></tr>
              <tr><td>Peramalan volume</td><td>{a.peramalan.metode}</td><td>MAPE {num(a.peramalan.mape_uji_pct, 1)}%</td></tr>
              <tr><td>Anomali BBM</td><td>{a.anomali_bbm.metode}</td><td>{a.anomali_bbm.jumlah_anomali} truk</td></tr>
              <tr><td>Segmentasi rute</td><td>{a.segmentasi_rute.metode}</td><td>{a.segmentasi_rute.klaster.length} klaster</td></tr>
              <tr><td>Rekomendasi</td><td>Mesin aturan berbasis hasil model + skor prioritas</td><td>{data.rekomendasi.length} rekomendasi</td></tr>
            </tbody>
          </table>
          <div className="mono muted" style={{ margin: "18px 0 8px" }}>Asumsi</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, display: "grid", gap: 6 }}>
            <li>Pengiriman dianggap telat jika waktu tiba aktual melewati jadwal (kolom on-time dari dataset).</li>
            <li>KPI bulanan memakai bulan lengkap terakhir ({data.meta.bulan_kpi}).</li>
            <li>Target OTD 90% mengikuti acuan industri; target lain = rata-rata tahun sebelumnya diperbaiki 5%.</li>
            <li>Margin operasional hanya mengurangi BBM dan perawatan, belum gaji sopir dan biaya tetap.</li>
            <li>Posisi armada diambil dari event terakhir karena dataset tidak memuat GPS.</li>
          </ul>
        </Panel>
      </div>

      <Panel title="Jawaban pertanyaan tugas" meta="bagian E">
        <table className="tbl">
          <tbody>
            {[
              ["Masalah apa yang diselesaikan?", `Pengiriman sering terlambat (hanya ${num(data.overview.total.tepat_waktu_pct, 1)}% tepat waktu) dan biaya BBM sulit dikendalikan, sementara keputusan jadwal, armada, dan tarif masih diambil tanpa melihat pola data.`],
              ["Siapa pengguna utama?", "Manajer operasional dan dispatcher (jadwal, rute, sopir), manajer armada (truk, BBM, perawatan), dan manajemen (pendapatan, margin, kapasitas)."],
              ["Data apa yang diperlukan?", "Muatan, rute, perjalanan, event muat/bongkar (jadwal vs aktual), pembelian BBM, perawatan, sopir, truk, dan insiden keselamatan."],
              ["Informasi apa yang ditampilkan?", "Ringkasan operasi, 8 KPI dengan target, visualisasi pola, monitoring pengiriman dan kualitas data, hasil model, serta rekomendasi."],
              ["Bagaimana sistem menganalisis?", "Pipeline Python membersihkan dan menggabungkan data, lalu menjalankan regresi logistik, regresi tren-musiman, robust z-score, dan K-Means."],
              ["Bagaimana sistem merekomendasikan?", "Aturan keputusan membaca hasil model (rute berisiko, truk boros, rute bermargin rendah, puncak volume, sopir dan fasilitas bermasalah), menghitung dampak, lalu mengurutkan dengan skor prioritas."],
              ["Bagaimana membantu keputusan?", "Manajer langsung melihat apa yang harus dilakukan, buktinya, dan dampaknya, lalu menguji skenario di simulasi what-if sebelum mengubah jadwal atau sopir."],
            ].map(([q, ans], i) => (
              <tr key={i}>
                <td style={{ width: 280 }}><b>E.{i + 1} {q}</b></td>
                <td>{ans}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="mono muted">Data diolah: {meta.dibuat}</p>
    </>
  );
}
