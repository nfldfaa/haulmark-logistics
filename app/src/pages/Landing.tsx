/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { compact, num, useData, monthName } from "../lib";
import { predictRisk, riskLabel, riskLevel } from "../predict";
import { useParallax, useReveal, useScrollFx, useSectionFx } from "../reveal";

/** urutan tunda animasi muncul (dikali 90 ms di CSS) */
const dl = (n: number) => ({ ["--d" as any]: n }) as CSSProperties;

const IMG = (n: string) => `${import.meta.env.BASE_URL}img/${n}.webp`;
const ABBR = (c: string) => {
  const w = (c || "").trim().split(/\s+/);
  return (w.length > 1 ? w.map((x) => x[0]).join("") : w[0].slice(0, 3)).toUpperCase();
};

export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="brand" aria-label="Haulmark, ke beranda">
      <span className="brand-mark" />
      <span className="brand-name" style={{ color: dark ? "#fff" : undefined }}>
        HAULMARK
      </span>
    </Link>
  );
}

const PROSES: Record<string, { judul: string; catatan: string; kanan: string; langkah: [string, string, string, number, number, boolean][] }> = {
  alur: {
    judul: "Alur data",
    catatan: "→ Kaggle CSV → Python → dashboard",
    kanan: "[ satu pipeline, dapat diulang ]",
    langkah: [
      ["Ambil", "File CSV dari Kaggle", "unduh, H0", 0, 1, false],
      ["Bersihkan", "Tanggal, satuan, nilai kosong", "pandas, H1", 1, 2, false],
      ["Gabungkan", "Muatan + trip + event + BBM", "tabel fakta, H2–H3", 2, 3.6, true],
      ["Hitung", "KPI bulanan & agregasi", "kpi, H3–H5", 3, 5, false],
      ["Sajikan", "JSON → dashboard web", "build, H5–H6", 5, 6, false],
    ],
  },
  model: {
    judul: "Model cerdas",
    catatan: "→ dilatih 2022–2023, diuji 2024",
    kanan: "[ split berdasarkan waktu, tanpa bocoran data ]",
    langkah: [
      ["Fitur", "Jarak, berat, musim, umur truk", "rekayasa fitur", 0, 1.4, false],
      ["Latih", "Regresi logistik keterlambatan", "2022–2023", 1.4, 3.2, true],
      ["Uji", "Akurasi, AUC, kalibrasi", "data 2024", 3.2, 4.2, false],
      ["Ramal", "Volume muatan 6 bulan", "tren + musiman", 3.2, 5, false],
      ["Deteksi", "Anomali BBM & klaster rute", "z-score, k-means", 4.2, 6, false],
    ],
  },
  rekomendasi: {
    judul: "Rekomendasi",
    catatan: "→ dari temuan ke tindakan",
    kanan: "[ setiap saran menyebut buktinya ]",
    langkah: [
      ["Temukan", "Rute, truk, sopir bermasalah", "hasil model", 0, 1.5, false],
      ["Ukur", "Dampak per bulan atau per tahun", "estimasi", 1.5, 3, false],
      ["Urutkan", "Skor prioritas per kategori", "bobot × dampak", 3, 4, true],
      ["Simulasikan", "Uji skenario rute & muatan", "what-if", 3, 5.2, false],
      ["Tindak", "Tandai rekomendasi selesai", "dashboard", 5.2, 6, false],
    ],
  },
};

export default function Landing() {
  const { data } = useData();
  const nav = useNavigate();
  const [open, setOpen] = useState(0);
  const [tab, setTab] = useState<keyof typeof PROSES>("alur");

  const t = data?.overview?.total;
  const recent = data?.monitoring?.pengiriman_terbaru?.[0];
  const busiest = useMemo(() => {
    const r = data?.visualisasi?.sebaran_rute;
    if (!r) return null;
    return [...r].sort((a: any, b: any) => b.pengiriman - a.pengiriman)[0];
  }, [data]);
  const model = data?.analisis?.prediksi_telat?.metrik;
  const [o, d] = (recent?.rute ?? "Chicago → Dallas").split(" → ");

  const datasetRows = [
    {
      h: "01 Muatan & rute",
      d: "Setiap muatan, pelanggan, dan koridor rute antarkota.",
      tag: "loads · routes · customers",
      big: compact(t?.muatan),
      unit: "muatan",
      cap: "Total muatan 2022–2024",
      txt: `${num(t?.rute_aktif)} rute dan ${num(t?.pelanggan_aktif)} pelanggan tersimpan dalam satu tabel fakta, siap dianalisis per bulan, rute, dan pelanggan.`,
      img: "truk",
    },
    {
      h: "02 Perjalanan",
      d: "Jadwal vs waktu tiba aktual untuk setiap pengiriman.",
      tag: "trips · delivery_events",
      big: num(t?.tepat_waktu_pct, 1),
      unit: "%",
      cap: "Pengiriman tepat waktu",
      txt: "Selisih antara jadwal dan waktu tiba aktual menjadi bahan utama model prediksi keterlambatan.",
      img: "kontainer",
    },
    {
      h: "03 Armada & BBM",
      d: "Truk, pembelian BBM, dan riwayat perawatan.",
      tag: "trucks · fuel · maintenance",
      big: num(t?.truk_aktif),
      unit: "truk",
      cap: "Truk yang beroperasi",
      txt: "Efisiensi BBM setiap truk dipantau untuk menemukan unit yang boros sebelum biaya operasional membengkak.",
      img: "crane",
    },
    {
      h: "04 Sopir & keselamatan",
      d: "Pengalaman sopir dan catatan insiden di jalan.",
      tag: "drivers · safety_incidents",
      big: num(t?.sopir_aktif),
      unit: "sopir",
      cap: "Sopir aktif",
      txt: "Riwayat telat dan insiden di jalan dipakai untuk menyusun saran pendampingan sopir yang tepat sasaran.",
      img: "pelabuhan",
    },
  ];

  const p = PROSES[tab];
  useReveal([data, tab]);
  useParallax([data]);
  useScrollFx();
  useSectionFx([data]);
  return (
    <div className="landing page-in">
      <a href="#isi" className="skip">
        Lewati ke isi
      </a>
      <header className="nav">
        <Brand />
        <nav className="nav-links" aria-label="Navigasi utama">
          <a href="#dataset">Dataset</a>
          <a href="#hasil">Hasil</a>
          <a href="#proses">Alur data</a>
          <a href="#cek">Cek rute</a>
        </nav>
        <div className="nav-right">
          <span className="mono muted hide-sm" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="dot" /> {data?.meta?.data_contoh ? "Data simulasi 2022–2024" : "Data 2022–2024"}
          </span>
          <Link to="/masuk" className="btn-dark">
            Masuk dashboard
          </Link>
        </div>
      </header>

      <main id="isi">
        <section className="hero screen">
          <div className="hero-media" data-px>
            <div className="px-img" style={{ backgroundImage: `url(${IMG("hero")})` }} aria-hidden />
            <div className="hero-card rv" style={dl(3)} aria-label="Contoh pengiriman terbaru">
              <div className="row mono">
                <span>{recent?.trip ?? "TRIP-0000000"}</span>
                <span style={{ color: recent?.status === "Terlambat" ? "var(--bad)" : "var(--blue)", display: "flex", gap: 6, alignItems: "center" }}>
                  <span className="dot blue" style={{ background: "currentColor" }} /> {recent?.status ?? "Live"}
                </span>
              </div>
              <div className="row" style={{ margin: "14px 0" }}>
                <span className="city">{ABBR(o)}</span>
                <span className="bar">
                  <i style={{ width: "62%" }} />
                </span>
                <span className="city">{ABBR(d)}</span>
              </div>
              <div className="row mono muted">
                <span>
                  {o} · {d}
                </span>
                <span>Truk {recent?.truk ?? "-"}</span>
              </div>
            </div>
            <div className="hero-caption rv" style={dl(5)}>
              <span className="mono" style={{ color: "#8a8a8a" }}>
                01 / 04
              </span>
              <span className="t" style={{ flex: 1, marginLeft: 20 }}>
                Rute tersibuk: {busiest?.rute ?? "–"}
              </span>
              <a href="#dataset" aria-label="Lihat dataset" style={{ color: "#fff", textDecoration: "none" }}>
                →
              </a>
            </div>
          </div>
          <div className="hero-copy">
            <div className="mono rule rv">Intelligent Logistics Dashboard</div>
            <div className="hero-main">
            <h1 className="display hero-title">
              <span className="rv" style={dl(1)}>Pantau armada,</span>
              <span className="rv" style={dl(2)}><span className="hl">prediksi telat</span>,</span>
              <span className="rv" style={dl(3)}>putuskan cepat.</span>
            </h1>
            <p className="quote-line desc rv" style={{ maxWidth: 540, margin: 0, ...dl(4) }}>
              Dashboard cerdas untuk operasional armada truk. Pantau {compact(t?.muatan)} perjalanan sepanjang 2022–2024, kenali rute yang rawan telat sebelum truk berangkat, lalu jalankan rekomendasi yang dihitung langsung dari data.
            </p>
            </div>
            <div className="rv" style={{ paddingTop: 24, ...dl(5) }}>
              <div className="mono" style={{ marginBottom: 12 }}>
                Langkah pertama — masuk dengan akun demo
              </div>
              <button className="btn block" onClick={() => nav("/masuk")}>
                › Masuk ke dashboard
              </button>
            </div>
          </div>
        </section>

        <section className="tiles screen" aria-label="Ringkasan dataset">
          {[
            ["kontainer", "2", `${data?.monitoring?.kualitas_data?.length ?? 11} tabel`, "Dataset relasional · CSV"],
            ["crane", "3", "3 tahun", "2022 · 2023 · 2024"],
            ["pelabuhan", "4", "4 model", "Prediksi · ramalan · anomali · klaster"],
          ].map(([img, n, h, s], i) => (
            <div key={n} className="tile rv" style={dl(i * 2)} data-px>
              <div className="px-img" style={{ backgroundImage: `url(${IMG(img)})` }} aria-hidden />
              <div className="tile-foot">
                <span className="num">{n}</span>
                <span className="t">
                  <b>{h}</b>
                  <span className="mono">{s}</span>
                </span>
              </div>
            </div>
          ))}
        </section>

        <section className="section screen" id="dataset">
          <div className="ds-grid">
          <div className="sec-grid">
            <div className="sec-label rv">
              <span className="n">01 /</span>
              <h4>Dataset</h4>
            </div>
            <div className="sec-panel rv" style={dl(1)}>
              <span className="bracket">[ Data apa yang kami olah? ]</span>
              <h2 className="display">
                <span className="hl">Muatan</span>, <span className="hl">rute</span>, <span className="hl">armada</span>. Satu dataset, bukan tiga spreadsheet.
              </h2>
              <p className="quote-line blue desc" style={{ maxWidth: 620, marginTop: 28 }}>
                {data?.meta?.data_contoh
                  ? "Strukturnya meniru Logistics Operations Database di Kaggle, data operasional perusahaan truk selama tiga tahun. Isinya masih data simulasi yang dibangkitkan dengan Python, dan cara pembuatannya dijelaskan di dashboard. Jarak, berat, dan BBM memakai km, kg, dan liter, sedangkan uang dalam dolar AS ($)."
                  : "Sumbernya Logistics Operations Database di Kaggle, berisi data operasional perusahaan truk selama tiga tahun. Jarak, berat, dan BBM kami ubah ke km, kg, dan liter, sedangkan nilai uang tetap dalam dolar AS ($)."}
              </p>
            </div>
          </div>
          <div className="acc rv" style={dl(2)}>
            {datasetRows.map((row, i) => (
              <div key={row.h}>
                <button className="acc-row" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span className="h">{row.h}</span>
                  <span aria-hidden>{open === i ? "⌃" : "⌄"}</span>
                  <span className="d">{row.d}</span>
                  <span className="mono">{row.tag}</span>
                </button>
                {open === i && (
                  <div className="acc-body">
                    <div className="img" style={{ backgroundImage: `url(${IMG(row.img)})` }} />
                    <div>
                      <div className="mono muted">{row.cap}</div>
                      <div className="big-num" style={{ margin: "10px 0 14px" }}>
                        {row.big}
                        <small>{row.unit}</small>
                      </div>
                      <p className="quote-line blue desc" style={{ margin: 0 }}>
                        {row.txt}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          </div>
        </section>

        <section className="section screen" id="hasil">
          <div className="sec-grid">
            <div className="sec-label rv">
              <span className="n">02 /</span>
              <h4>Hasil</h4>
            </div>
            <div className="sec-panel rv" style={dl(1)}>
              <span className="bracket">[ Seberapa andal operasinya? ]</span>
              <h2 className="display">
                <span className="hl">Yang kami hitung,</span>
                <br />
                bukan yang kami klaim.
              </h2>
              <div className="sec-meta">
                <span className="bracket quote-line">
                  Diukur dari {num(t?.muatan)} perjalanan
                  <br />
                  periode {data?.meta?.periode?.dari ?? "2022"} s.d. {data?.meta?.periode?.sampai ?? "2024"}
                </span>
                <span className="bracket">Angka dihitung ulang setiap kali data diperbarui.</span>
              </div>
            </div>
          </div>
          <div className="cards3">
            <div className="card rv" style={dl(2)}>
              <span className="mono">Tepat waktu</span>
              <div className="art">
                <svg width="110" height="100" viewBox="0 0 110 100" fill="none" stroke="currentColor" strokeDasharray="3 3" aria-hidden>
                  <path d="M10 40 L45 25 L80 40 L45 55 Z M10 40 V75 L45 90 V55 M80 40 V75 L45 90" />
                  <path d="M45 25 L75 10 L105 25 L75 40" />
                </svg>
              </div>
              <div className="big-num">
                {num(t?.tepat_waktu_pct, 1)}
                <small>%</small>
              </div>
              <p className="muted desc" style={{ margin: "10px 0 0" }}>
                Porsi pengiriman yang tiba sesuai jadwal. Angka inilah yang ingin kami naikkan lewat dashboard.
              </p>
            </div>
            <div className="card rv" style={dl(3)}>
              <span className="mono">Selanjutnya giliran Anda</span>
              <h3 className="display" style={{ fontSize: 34, margin: "26px 0 auto" }}>
                Setiap keputusan dimulai dari data.
              </h3>
              <Link to="/masuk" className="btn block" style={{ marginTop: 28 }}>
                › Lihat dashboard
              </Link>
              <span className="mono muted" style={{ marginTop: 14 }}>
                6 komponen · 1 dashboard
              </span>
            </div>
            <div className="card rv" style={dl(4)}>
              <span className="mono">Kemampuan prediksi</span>
              <div className="art">
                <svg width="130" height="130" viewBox="0 0 130 130" fill="none" stroke="currentColor" strokeDasharray="3 3" aria-hidden>
                  <circle cx="65" cy="65" r="62" />
                  <circle cx="65" cy="65" r="46" />
                  <circle cx="65" cy="65" r="30" />
                  <circle cx="65" cy="65" r="14" />
                </svg>
              </div>
              <div className="big-num">
                {num((model?.auc ?? 0) * 100, 0)}
                <small>AUC</small>
              </div>
              <p className="muted desc" style={{ margin: "10px 0 0" }}>
                Skor model membedakan kiriman tepat dan telat pada data uji. Nilai 50 berarti acak, 100 berarti sempurna.
              </p>
            </div>
          </div>
        </section>

        <section className="dark-sec screen" id="proses">
          <div className="head rv">
            <h2 className="display" style={{ fontSize: "clamp(30px,3.4vw,48px)" }}>
              Bagaimana data diolah?
            </h2>
            <div className="tabs" role="tablist">
              {(Object.keys(PROSES) as (keyof typeof PROSES)[]).map((k) => (
                <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>
                  {PROSES[k].judul}
                </button>
              ))}
            </div>
          </div>
          <div className="ticks rv" style={dl(1)}>
            <div />
            <div className="row">
              {["Tahap 0", "Tahap 1", "Tahap 2", "Tahap 3", "Tahap 4", "Tahap 5"].map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          </div>
          <div className="gantt rv" key={tab}>
            {p.langkah.map(([h, sub, lab, a, b, hi], i) => (
              <div key={h} style={{ display: "contents" }}>
                <div className="lab" style={dl(i + 1)}>
                  <b>
                    <u>{String(i + 1).padStart(2, "0")}</u>
                    {h}
                  </b>
                  <div>{sub}</div>
                </div>
                <div className="track">
                  <div className={`seg ${hi ? "blue" : ""}`} style={{ left: `${(a / 6) * 100}%`, width: `${((b - a) / 6) * 100}%`, ...dl(i + 1) }} />
                  <div className={`seg-l ${hi ? "blue" : ""}`} style={{ left: `${(a / 6) * 100}%`, ...dl(i + 1) }}>
                    {lab}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="rv" style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #3a3a3a", marginTop: 26, paddingTop: 20, gap: 16, flexWrap: "wrap", ...dl(3) }}>
            <span className="mono" style={{ color: "#8ea1ff" }}>
              {p.catatan}
            </span>
            <span className="mono" style={{ color: "#8a8a8a" }}>
              {p.kanan}
            </span>
          </div>
        </section>

        <CekRute />
      </main>

      <footer className="footer screen">
        <div className="cols rv">
          <div>
            <span className="bracket">[ Indeks ]</span>
            <ul>
              <li><a href="#dataset">Dataset</a></li>
              <li><a href="#hasil">Hasil</a></li>
              <li><a href="#proses">Alur data</a></li>
              <li><Link to="/masuk">Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <span className="bracket">[ Proyek ]</span>
            <div className="display" style={{ fontSize: 20, marginTop: 14 }}>
              Sistem Informasi Cerdas
            </div>
            <p className="mono muted" style={{ marginTop: 10 }}>
              Tema: Intelligent Logistics
            </p>
          </div>
          <div>
            <span className="bracket">[ Sumber data ]</span>
            <ul>
              <li>
                <a href={data?.meta?.sumber_url ?? "https://www.kaggle.com/datasets/yogape/logistics-operations-database"} target="_blank" rel="noreferrer">
                  Kaggle · Logistics Operations Database ↗
                </a>
              </li>
              {data?.meta?.data_contoh && <li><span className="mono muted">Isi data: simulasi berstruktur sama</span></li>}
              <li><span className="mono muted">Lisensi mengikuti halaman dataset</span></li>
            </ul>
          </div>
          <div>
            <span className="bracket">[ Saat ini ]</span>
            <ul>
              <li className="mono" style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 11 }}>
                <span className="dot blue" /> Data hingga {monthName((data?.meta?.periode?.sampai ?? "").slice(0, 7))}
              </li>
            </ul>
          </div>
        </div>
        {/* Wordmark selalu pas selebar halaman di semua ukuran layar */}
        <svg className="huge rv" style={dl(1)} viewBox="0 0 1000 152" preserveAspectRatio="xMidYMid meet" aria-hidden focusable="false">
          <text x="-9" y="146" textLength="1009" lengthAdjust="spacingAndGlyphs">HAULMARK</text>
        </svg>
        <div className="bottom mono">
          <span>© 2026 Haulmark · proyek akademik</span>
          <span>Tugas Proyek Sistem Informasi Cerdas</span>
        </div>
      </footer>
    </div>
  );
}

function CekRute() {
  const { data } = useData();
  const sim = data?.simulator;
  const cities = useMemo(() => {
    const o = new Set<string>();
    sim?.rute?.forEach((r: any) => o.add(r.label.split(" → ")[0]));
    return [...o].sort();
  }, [sim]);
  const [asal, setAsal] = useState("");
  const [tujuan, setTujuan] = useState("");
  const [jenis, setJenis] = useState("");
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [hasil, setHasil] = useState<null | { p: number; label: string; jarak: number }>(null);
  const dest = useMemo(() => (sim?.rute ?? []).filter((r: any) => r.label.startsWith(`${asal} → `)), [sim, asal]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = dest.find((x: any) => x.label === `${asal} → ${tujuan}`);
    if (!r) return;
    const out = predictRisk(sim, {
      route_id: r.route_id,
      load_type: jenis || sim.jenis_muatan[0],
      booking: sim.booking[0],
      month: bulan,
      weekday: 1,
      weight_kg: sim.default.weight_kg,
      truck_age: sim.default.truck_age,
      experience: sim.default.experience,
    });
    setHasil({ p: out.p, label: r.label, jarak: r.jarak_km });
  }

  return (
    <section className="cta screen" id="cek">
      <div className="rv">
        <span className="bracket">[ Punya rute yang ingin dicek? ]</span>
        <h2 className="display">
          Anda bawa <span className="hl">rutenya</span>.<br />
          Kami bawa <span className="hl">datanya</span>.
        </h2>
        <p className="quote-line desc" style={{ maxWidth: 400 }}>
          Pilih rute, jenis muatan, dan bulan kirim. Model membaca pola tiga tahun, lalu langsung menghitung peluang terlambatnya.
        </p>
      </div>
      <form onSubmit={submit} className="form-grid rv" style={dl(2)} aria-label="Cek risiko keterlambatan rute">
        <div className="field">
          <label htmlFor="asal">Kota asal</label>
          <select id="asal" value={asal} onChange={(e) => { setAsal(e.target.value); setTujuan(""); setHasil(null); }} required>
            <option value="">Pilih kota asal</option>
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tujuan">Kota tujuan</label>
          <select id="tujuan" value={tujuan} onChange={(e) => { setTujuan(e.target.value); setHasil(null); }} required disabled={!asal}>
            <option value="">{asal ? "Pilih kota tujuan" : "Pilih kota asal dulu"}</option>
            {dest.map((r: any) => {
              const c = r.label.split(" → ")[1];
              return <option key={r.route_id} value={c}>{c}</option>;
            })}
          </select>
        </div>
        <div className="field">
          <label htmlFor="jenis">Jenis muatan</label>
          <select id="jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
            {(sim?.jenis_muatan ?? []).map((j: string) => <option key={j} value={j}>{j}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bulan">Bulan kirim</label>
          <select id="bulan" value={bulan} onChange={(e) => setBulan(Number(e.target.value))}>
            {["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"].map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
        <div className="field full" aria-live="polite">
          <label>Hasil</label>
          <div className="field-out">
            {hasil ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <div className="mono muted">{hasil.label} · {num(hasil.jarak)} km</div>
                  <div className="big-num" style={{ fontSize: 52 }}>{num(hasil.p * 100, 0)}<small>% peluang telat</small></div>
                </div>
                <span className={`badge ${riskLevel(hasil.p)}`}>{riskLabel(hasil.p)}</span>
              </div>
            ) : (
              <span className="muted">Isi rute di atas, lalu tekan tombol di bawah.</span>
            )}
          </div>
        </div>
        <div className="full">
          <button className="btn block" type="submit" disabled={!sim}>
            › Cek risiko rute
          </button>
          <p className="mono muted" style={{ marginTop: 12 }}>
            Dihitung di browser Anda. Tidak ada data yang dikirim ke mana pun.
          </p>
        </div>
      </form>
    </section>
  );
}
