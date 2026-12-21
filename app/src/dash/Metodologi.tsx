/* eslint-disable @typescript-eslint/no-explicit-any */
import { BookOpenIcon, BrainIcon, BroomIcon, ChatCircleTextIcon, DatabaseIcon, DownloadSimpleIcon, FlowArrowIcon, LightbulbIcon, StackIcon, TableIcon } from "@phosphor-icons/react";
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
        icon={<BookOpenIcon size={14} weight="fill" />}
        kicker="Menu pendukung"
        judul="Sumber dan metode"
        desc="Menjawab bagaimana sistem memperoleh data, mengolahnya, dan menghasilkan informasi cerdas. Halaman ini bisa langsung dipakai sebagai bahan laporan."
      />

      <Panel title="Alur sistem" sub="Dari data mentah ke keputusan" icon={<FlowArrowIcon size={18} />}>
        <div className="flow">
          {[
            [<DownloadSimpleIcon size={20} weight="bold" />, "Memperoleh data", `Unduh ${data.monitoring.kualitas_data.length} file CSV dari Kaggle (${meta.periode.dari} s.d. ${meta.periode.sampai}).`],
            [<BroomIcon size={20} weight="bold" />, "Membersihkan", "Ubah format tanggal, isi nilai kosong, konversi mil→km, lb→kg, galon→liter, cek duplikat dan relasi."],
            [<StackIcon size={20} weight="bold" />, "Mengolah", "Gabungkan muatan, perjalanan, event pengiriman, BBM, sopir, dan truk menjadi satu tabel fakta."],
            [<BrainIcon size={20} weight="bold" />, "Menganalisis", "Hitung KPI bulanan, latih model prediksi telat, ramal volume, deteksi anomali BBM, klaster rute."],
            [<LightbulbIcon size={20} weight="bold" />, "Merekomendasikan", "Aturan keputusan mengubah temuan menjadi tindakan berskor dan simulasi what-if."],
          ].map(([n, h, p]) => (
            <div key={String(h)}>
              <span className="n">{n}</span>
              <h5>{h}</h5>
              <p>{p}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid g2">
        <Panel title="Dataset" sub="Sumber data" icon={<DatabaseIcon size={18} />}>
          <p style={{ marginTop: 0, fontSize: 14 }}>
            <b>{meta.dataset}</b>
            <br />
            <a href={meta.sumber_url} target="_blank" rel="noreferrer" style={{ color: "var(--blue)" }}>
              Halaman dataset di Kaggle ↗
            </a>
          </p>
          <p className="muted" style={{ fontSize: 14 }}>{meta.satuan}</p>
          {meta.data_contoh && (
            <p className="banner" style={{ fontSize: 13, margin: "0 0 12px" }}>
              Versi ini memakai data contoh hasil simulasi dengan struktur tabel yang sama. Ganti dengan CSV asli lalu jalankan ulang pipeline.
            </p>
          )}
          <div className="tbl-wrap" style={{ maxHeight: "none" }}><table className="tbl">
            <thead><tr><th>Tabel</th><th>Isi</th><th className="num">Baris</th></tr></thead>
            <tbody>
              {data.monitoring.kualitas_data.map((t: any) => (
                <tr key={t.tabel}><td className="code">{t.tabel}</td><td>{TABEL[t.tabel] ?? "-"}</td><td className="num">{num(t.baris)}</td></tr>
              ))}
            </tbody>
          </table></div>
        </Panel>
        <Panel title="Metode kecerdasan" sub="Ringkasan untuk laporan" icon={<BrainIcon size={18} />}>
          <div className="tbl-wrap" style={{ maxHeight: "none" }}><table className="tbl">
            <thead><tr><th>Komponen</th><th>Metode</th><th>Hasil</th></tr></thead>
            <tbody>
              <tr><td>Prediksi keterlambatan</td><td>{a.prediksi_telat.metode}</td><td>AUC {num(a.prediksi_telat.metrik.auc, 3)}, akurasi {num(a.prediksi_telat.metrik.akurasi, 1)}%</td></tr>
              <tr><td>Peramalan volume</td><td>{a.peramalan.metode}</td><td>MAPE {num(a.peramalan.mape_uji_pct, 1)}%</td></tr>
              <tr><td>Anomali BBM</td><td>{a.anomali_bbm.metode}</td><td>{a.anomali_bbm.jumlah_anomali} truk</td></tr>
              <tr><td>Segmentasi rute</td><td>{a.segmentasi_rute.metode}</td><td>{a.segmentasi_rute.klaster.length} klaster</td></tr>
              <tr><td>Rekomendasi</td><td>Mesin aturan berbasis hasil model + skor prioritas</td><td>{data.rekomendasi.length} rekomendasi</td></tr>
            </tbody>
          </table></div>
          <div style={{ margin: "18px 0 8px", fontWeight: 600, fontSize: 13.5, display: "flex", gap: 6, alignItems: "center" }}><TableIcon size={16} /> Asumsi</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, display: "grid", gap: 6, color: "var(--text-2)" }}>
            <li>Pengiriman dianggap telat jika waktu tiba aktual melewati jadwal (kolom on-time dari dataset).</li>
            <li>KPI bulanan memakai bulan lengkap terakhir ({data.meta.bulan_kpi}).</li>
            <li>Target OTD 90% mengikuti acuan industri; target lain = rata-rata tahun sebelumnya diperbaiki 5%.</li>
            <li>Margin operasional hanya mengurangi BBM dan perawatan, belum gaji sopir dan biaya tetap.</li>
            <li>Posisi armada diambil dari event terakhir karena dataset tidak memuat GPS.</li>
          </ul>
        </Panel>
      </div>

      <Panel title="Jawaban pertanyaan tugas" sub="Bagian E dokumen tugas" icon={<ChatCircleTextIcon size={18} />}>
        <div className="tbl-wrap" style={{ maxHeight: "none" }}><table className="tbl">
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
        </table></div>
      </Panel>
      <p style={{ fontSize: 12.5, color: "var(--text-3)", margin: 0 }}>Data diolah: {meta.dibuat}</p>
    </>
  );
}
