/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowSquareOutIcon, CaretDownIcon, PresentationChartIcon } from "@phosphor-icons/react";
import { num, useData } from "../lib";
import { DataTable } from "../table";
import { TABEL } from "./catalog";



const STEPS = [
  ["Pengumpulan", "Unduh file CSV dari Kaggle dan cocokkan nama kolomnya."],
  ["Pembersihan", "Rapikan tanggal, isi nilai kosong, konversi mil→km, lb→kg, galon→liter, cek duplikat."],
  ["Pengolahan", "Gabungkan muatan, perjalanan, event, BBM, sopir, dan truk menjadi satu tabel fakta."],
  ["Analisis", "Hitung KPI bulanan, latih model, ramal volume, deteksi anomali, kelompokkan rute."],
  ["Rekomendasi", "Ubah temuan menjadi tindakan berskor dan simulasi what-if."],
];

export default function Metodologi() {
  const { data } = useData();
  const meta = data.meta;
  const a = data.analisis;
  const tables = data.monitoring.kualitas_data;
  const rows = tables.reduce((x: number, t: any) => x + t.baris, 0);
  const m = a.prediksi_telat.metrik;
  const [open, setOpen] = useState(0);

  const methods: { t: string; tag: string; big: string; unit: string; cap: string; io: [string, ReactNode][] }[] = [
    {
      t: "Prediksi keterlambatan", tag: "Regresi logistik", big: num(m.auc, 2), unit: "AUC", cap: `akurasi ${num(m.akurasi, 1)}% vs tebakan dasar ${num(m.akurasi_baseline, 1)}%`,
      io: [
        ["Masukan", "Jarak, berat, umur truk, pengalaman sopir, musim, hari berangkat, jenis muatan, tipe booking, riwayat telat rute."],
        ["Proses", "Fitur distandardisasi, lalu model mempelajari peluang tiap pengiriman tiba melewati jadwal."],
        ["Keluaran", "Peluang telat per pengiriman dan per rute, serta faktor yang paling berpengaruh."],
        ["Cara uji", `Dilatih ${a.prediksi_telat.data_latih.dari.slice(0, 4)}–${a.prediksi_telat.data_latih.sampai.slice(0, 4)}, diuji ${a.prediksi_telat.data_uji.dari.slice(0, 4)}. Riwayat rute dihitung dari data latih saja.`],
      ],
    },
    {
      t: "Peramalan volume", tag: "Tren + musiman (OLS)", big: num(a.peramalan.mape_uji_pct, 1), unit: "% MAPE", cap: "rata-rata persentase meleset pada bulan uji",
      io: [
        ["Masukan", "Jumlah muatan per bulan selama 36 bulan."],
        ["Proses", "muatan = a + b × urutan bulan + efek bulan, dicari dengan kuadrat terkecil."],
        ["Keluaran", "Ramalan enam bulan ke depan beserta rentang 95%."],
        ["Cara uji", `Model dilatih tanpa ${a.peramalan.bulan_uji} bulan terakhir lalu dibandingkan dengan angka aktualnya.`],
      ],
    },
    {
      t: "Anomali BBM", tag: "Robust z-score", big: String(a.anomali_bbm.jumlah_anomali), unit: "truk", cap: "jauh lebih boros dari median armada",
      io: [
        ["Masukan", "Efisiensi km per liter tiap truk."],
        ["Proses", "Selisih dari median dibagi MAD × 1,4826. Truk dengan z ≤ −2,5 ditandai anomali."],
        ["Keluaran", "Daftar truk boros beserta perkiraan biaya berlebih per tahun."],
        ["Cara uji", "Median dan MAD tahan terhadap nilai ekstrem, jadi satu truk rusak tidak menggeser patokan."],
      ],
    },
    {
      t: "Segmentasi rute", tag: "K-Means", big: String(a.segmentasi_rute.klaster.length), unit: "klaster", cap: a.segmentasi_rute.klaster.map((k: any) => k.nama).join(" · "),
      io: [
        ["Masukan", "Jarak, % tepat waktu, pendapatan per km, dan biaya BBM per km tiap rute."],
        ["Proses", "Angka distandardisasi lalu dikelompokkan berdasarkan kemiripan."],
        ["Keluaran", "Kelompok rute dengan nama otomatis dari pusat klasternya."],
        ["Cara uji", "Nama klaster dibaca dari karakter pusatnya sehingga mudah dipahami manajer."],
      ],
    },
    {
      t: "Rekomendasi", tag: "Aturan keputusan + skor", big: String(data.rekomendasi.length), unit: "tindakan", cap: "diurutkan dengan skor prioritas",
      io: [
        ["Masukan", "Hasil empat metode di atas dan KPI bulanan."],
        ["Proses", "Aturan memilih rute berisiko, truk boros, rute bermargin rendah, dan puncak volume, lalu menghitung dampaknya."],
        ["Keluaran", "Tindakan, alasan berbasis data, dan perkiraan dampak."],
        ["Cara uji", "Skor = bobot kategori × dampak dibanding dampak terbesar di kategorinya × 100."],
      ],
    },
  ];

  const answers: [string, string][] = [
    ["Masalah apa yang diselesaikan?", `Pengiriman sering terlambat (hanya ${num(data.overview.total.tepat_waktu_pct, 1)}% tepat waktu) dan biaya BBM sulit dikendalikan, sementara keputusan jadwal, armada, dan tarif diambil tanpa melihat pola data.`],
    ["Siapa pengguna utama?", "Manajer operasional dan dispatcher, manajer armada, serta manajemen."],
    ["Data apa yang diperlukan?", "Muatan, rute, perjalanan, event muat/bongkar, pembelian BBM, perawatan, sopir, truk, dan insiden keselamatan."],
    ["Informasi apa yang ditampilkan?", "Ringkasan operasi, 8 KPI bertarget, visualisasi pola, monitoring pengiriman dan kualitas data, hasil model, serta rekomendasi."],
    ["Bagaimana sistem menganalisis?", "Pipeline Python membersihkan dan menggabungkan data, lalu menjalankan regresi logistik, regresi tren-musiman, robust z-score, dan K-Means."],
    ["Bagaimana sistem merekomendasikan?", "Aturan keputusan membaca hasil model, menghitung dampak, lalu mengurutkan tindakan dengan skor prioritas."],
    ["Bagaimana membantu keputusan?", "Manajer melihat tindakan, bukti, dan dampaknya, lalu menguji skenario di simulasi what-if sebelum memutuskan."],
  ];

  return (
    <div className="mm">
      {/* pembuka */}
      <section className="mm-hero">
        <div className="mm-hero-l">
          <div className="bracket">[ Sumber &amp; metode ]</div>
          <h1 className="display">Dari data mentah ke <span className="hl">keputusan</span></h1>
          <p>Halaman ini menjawab dari mana data berasal, bagaimana diolah, metode apa yang dipakai, dan seberapa bisa dipercaya hasilnya.</p>
          <Link to="/presentasi" className="btn sm"><PresentationChartIcon size={16} weight="bold" /> Buka mode presentasi</Link>
        </div>
        <div className="mm-src">
          <div className="mm-src-h"><span className="dot blue" /> {meta.data_contoh ? "Data simulasi" : "Sumber data"}</div>
          <h3>Logistics Operations Database</h3>
          <p>{meta.data_contoh ? "Struktur acuan dari Kaggle (yogape), isi dibangkitkan dengan Python" : "Kaggle · yogape"} · operasi perusahaan truk {meta.periode.dari.slice(0, 4)}–{meta.periode.sampai.slice(0, 4)}</p>
          <div className="mm-src-n">
            <div><b>{tables.length}</b><span>tabel</span></div>
            <div><b>{num(rows)}</b><span>baris</span></div>
            <div><b>36</b><span>bulan</span></div>
          </div>
          <a href={meta.sumber_url} target="_blank" rel="noreferrer" className="mm-src-a">{meta.data_contoh ? "Lihat struktur acuan di Kaggle" : "Buka di Kaggle"} <ArrowSquareOutIcon size={14} weight="bold" /></a>
          {meta.data_contoh && <p className="mm-fine">File CSV asli belum dimuat, jadi semua angka di dashboard berasal dari data simulasi. Cara pembuatan dan asumsinya ada di bagian Asumsi dan batasan.</p>}
        </div>
      </section>

      {/* 01 alur */}
      <Block n="01" t="Alur sistem" d="Lima tahap yang dijalankan pipeline setiap kali data diperbarui.">
        <ol className="mm-flow">
          {STEPS.map(([h, p], i) => (
            <li key={h}>
              <span className="ghost">{String(i + 1).padStart(2, "0")}</span>
              <b>{h}</b>
              <p>{p}</p>
            </li>
          ))}
        </ol>
      </Block>

      {/* 02 dataset */}
      <Block n="02" t="Isi dataset" d={meta.satuan}>
        <Schema present={new Set(tables.map((t: any) => t.tabel))} />
        <DataTable
          maxHeight="none"
          rows={tables}
          rowKey={(t: any) => t.tabel}
          search={(t: any) => `${t.tabel} ${TABEL[t.tabel]?.[1] ?? ""}`}
          searchLabel="Cari tabel atau isinya"
          filters={[{ label: "Jenis", options: [{ value: "Master", label: "Master" }, { value: "Transaksi", label: "Transaksi" }, { value: "Kejadian", label: "Kejadian" }], test: (t: any, v) => TABEL[t.tabel]?.[0] === v }]}
          cols={[
            { key: "tabel", label: "Tabel", sort: (t: any) => t.tabel, render: (t: any) => <span className="code">{t.tabel}</span> },
            { key: "jenis", label: "Jenis", sort: (t: any) => TABEL[t.tabel]?.[0] ?? "", render: (t: any) => TABEL[t.tabel]?.[0] ?? "-" },
            { key: "isi", label: "Isi", render: (t: any) => TABEL[t.tabel]?.[1] ?? "-" },
            { key: "kolom", label: "Kolom", num: true, sort: (t: any) => t.kolom, render: (t: any) => t.kolom },
            { key: "baris", label: "Baris", num: true, sort: (t: any) => t.baris, render: (t: any) => num(t.baris) },
          ]}
        />
      </Block>

      {/* 03 metode */}
      <Block n="03" t="Metode kecerdasan" d="Pilih metode untuk melihat masukan, proses, keluaran, dan cara ujinya.">
        <div className="mm-acc">
          {methods.map((x, i) => (
            <div key={x.t} className={open === i ? "on" : ""}>
              <button className="mm-acc-row" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <span className="h">{x.t}</span>
                <span className="tag">{x.tag}</span>
                <span className="big">{x.big}<small>{x.unit}</small></span>
                <CaretDownIcon size={18} className="car" />
              </button>
              {open === i && (
                <div className="mm-acc-body">
                  <p className="cap">{x.cap}</p>
                  <dl>
                    {x.io.map(([k, v]) => (
                      <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          ))}
        </div>
      </Block>

      {/* 04 asumsi */}
      <Block n="04" t="Asumsi dan batasan" d="Hal yang perlu diketahui saat membaca angka di dashboard.">
        <ol className="mm-assume">
          <li>Pengiriman dianggap telat jika waktu tiba aktual melewati jadwal.</li>
          <li>KPI bulanan memakai bulan lengkap terakhir, {data.meta.bulan_kpi}.</li>
          <li>Target OTD 90% mengikuti acuan industri. Target lain = rata-rata 2022–2023 diperbaiki 5%.</li>
          <li>Margin operasional hanya mengurangi BBM dan perawatan, belum gaji sopir dan biaya tetap.</li>
          <li>Posisi armada diambil dari event terakhir karena dataset tidak memuat GPS.</li>
          {meta.data_contoh && (
            <>
              <li>Data simulasi dibangkitkan dengan Python (generate_sample.py, seed 42) mengikuti tabel, kolom, dan satuan dataset Kaggle. Nama kolom adalah asumsi dan dicocokkan ulang saat CSV asli dimuat.</li>
              <li>Volume muatan dibuat tumbuh sekitar 9% per tahun, lebih ramai menjelang kuartal IV, dan lebih sepi di akhir pekan.</li>
              <li>Pola telat sengaja ditanam: peluang telat naik pada rute jauh, musim dingin (Desember–Februari), hari Jumat, muatan Refrigerated, truk tua, dan sopir yang kurang berpengalaman. Tujuh truk dibuat lebih boros BBM.</li>
              <li>Karena pola ditanam, hasil model menunjukkan bahwa metodenya bekerja, bukan kondisi perusahaan yang sebenarnya.</li>
            </>
          )}
        </ol>
      </Block>

      {/* 05 jawaban */}
      <Block n="05" t="Jawaban pertanyaan tugas" d="Bagian E dokumen tugas. Versi slide ada di mode presentasi.">
        <div className="mm-ans">
          {answers.map(([q, ans], i) => (
            <div key={q}>
              <span className="e">E.{i + 1}</span>
              <h4>{q}</h4>
              <p>{ans}</p>
            </div>
          ))}
          <Link to="/presentasi" className="mm-ans-cta">
            <PresentationChartIcon size={28} weight="duotone" />
            <b>Tampilkan sebagai presentasi</b>
            <span>10 slide · navigasi dengan tombol panah</span>
          </Link>
        </div>
      </Block>
      <p className="mm-stamp">Data diolah {meta.dibuat}</p>
    </div>
  );
}

function Block({ n, t, d, children }: { n: string; t: string; d: string; children: ReactNode }) {
  return (
    <section className="mm-block">
      <div className="mm-label">
        <span className="n">{n}</span>
        <h2>{t}</h2>
        <p>{d}</p>
      </div>
      <div className="mm-main">{children}</div>
    </section>
  );
}

/* skema relasi antartabel */
function Schema({ present }: { present: Set<string> }) {
  const L = ["customers", "routes", "facilities", "drivers", "trucks"];
  const C = ["loads", "trips"];
  const R = ["delivery_events", "fuel_purchases", "maintenance_records", "safety_incidents"];
  const edges: [string, string][] = [
    ["customers", "loads"], ["routes", "loads"], ["facilities", "loads"], ["drivers", "trips"], ["trucks", "trips"], ["loads", "trips"],
    ["trips", "delivery_events"], ["trips", "fuel_purchases"], ["trucks", "maintenance_records"], ["trips", "safety_incidents"],
  ];
  const W = 900, bw = 190, bh = 36;
  const pos: Record<string, [number, number]> = {};
  L.forEach((k, i) => (pos[k] = [20, 22 + i * 58]));
  C.forEach((k, i) => (pos[k] = [W / 2 - bw / 2, 90 + i * 120]));
  R.forEach((k, i) => (pos[k] = [W - bw - 20, 40 + i * 72]));
  const all = [...L, ...C, ...R].filter((k) => present.has(k));
  return (
    <div className="mm-schema">
      <svg viewBox={`0 0 ${W} 320`} role="img" aria-label="Skema relasi tabel dataset">
        {edges.filter(([x, y]) => present.has(x) && present.has(y)).map(([x, y]) => {
          const [x1, y1] = pos[x], [x2, y2] = pos[y];
          const sx = x1 + bw, sy = y1 + bh / 2, ex = x2, ey = y2 + bh / 2;
          const vertical = Math.abs(x1 - x2) < 1;
          const d = vertical ? `M${x1 + bw / 2},${y1 + bh} L${x2 + bw / 2},${y2}` : `M${sx},${sy} C${(sx + ex) / 2},${sy} ${(sx + ex) / 2},${ey} ${ex},${ey}`;
          return <path key={x + y} d={d} className="edge" />;
        })}
        {all.map((k) => {
          const [x, y] = pos[k];
          const core = C.includes(k);
          return (
            <g key={k} className={core ? "node core" : "node"}>
              <rect x={x} y={y} width={bw} height={bh} />
              <text x={x + 12} y={y + bh / 2 + 4}>{k}</text>
            </g>
          );
        })}
      </svg>
      <div className="mm-schema-legend">
        <span><i className="m" /> Master</span>
        <span><i className="c" /> Transaksi inti</span>
        <span><i className="e" /> Kejadian</span>
      </div>
    </div>
  );
}
