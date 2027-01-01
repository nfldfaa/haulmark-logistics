/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon, ArrowRightIcon, ArrowsInIcon, ArrowsOutIcon, BrainIcon, ChartBarIcon, GaugeIcon, LightbulbIcon, PulseIcon, SquaresFourIcon, XIcon,
} from "@phosphor-icons/react";
import { auth, Loading, monthName, num, ThemeButton, useData, usd, useTheme } from "../lib";

/* Mode presentasi: jawaban pertanyaan tugas (bagian E) dalam bentuk slide, gaya landing. */

type Slide = { k: string; e?: string; body: ReactNode };

export default function Presentasi() {
  const nav = useNavigate();
  const { theme } = useTheme();
  const { data } = useData();
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const prev = useRef(0);
  const dir = i >= prev.current ? "next" : "prev";
  useEffect(() => { prev.current = i; }, [i]);
  // lensa kaca cair: bulatan yang mengikuti kursor dan memperbesar isi slide di bawahnya
  const lens = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const onLensMove = (e: React.PointerEvent<HTMLElement>) => {
    const L = lens.current, C = copy.current;
    if (!L || !C || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const R = L.offsetWidth / 2, S = ZOOM;
    L.style.transform = `translate(${x - R}px, ${y - R}px)`;
    C.style.width = `${r.width}px`;
    C.style.height = `${r.height}px`;
    C.style.transform = `translate(${R - x * S}px, ${R - y * S}px) scale(${S})`;
    L.classList.add("on");
  };
  const onLensLeave = () => lens.current?.classList.remove("on");

  const slides = data ? build(data) : [];
  const n = slides.length;
  const go = useCallback((d: number) => setI((x) => Math.min(n - 1, Math.max(0, x + d))), [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); go(1); }
      else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); go(-1); }
      else if (e.key === "Home") setI(0);
      else if (e.key === "End") setI(n - 1);
      else if (e.key === "Escape" && !document.fullscreenElement) nav("/dashboard");
    };
    const onFs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [go, n, nav]);

  if (!auth.get()) return <Navigate to="/masuk" replace state={{ from: "/presentasi" }} />;
  if (!data) return <Loading />;
  const s = slides[i];
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});

  return (
    <div className="deck" data-theme={theme} style={{ "--dp": n ? (i + 1) / n : 0 } as CSSProperties}>
      <header className="deck-top">
        <span className="brand"><span className="brand-mark" /><span className="brand-name">HAULMARK</span></span>
        <span className="deck-k">{s.e ? `${s.e} · ` : ""}{s.k}</span>
        <div className="deck-tools">
          <ThemeButton />
          <button className="icon-btn" onClick={toggleFull} aria-label={full ? "Keluar layar penuh" : "Layar penuh"}>{full ? <ArrowsInIcon size={18} /> : <ArrowsOutIcon size={18} />}</button>
          <button className="icon-btn" onClick={() => nav("/dashboard")} aria-label="Tutup presentasi"><XIcon size={18} /></button>
        </div>
      </header>
      <main className="deck-stage">
        <section className="slide" key={i} data-dir={dir} aria-roledescription="slide" aria-label={`${i + 1} dari ${n}`} onPointerMove={onLensMove} onPointerLeave={onLensLeave}>
          {s.body}
          <div className="lens" ref={lens} aria-hidden inert>
            <div className="lens-copy" ref={copy}>{s.body}</div>
          </div>
        </section>
      </main>
      <footer className="deck-bot">
        <button className="btn-ghost" onClick={() => go(-1)} disabled={i === 0} aria-label="Slide sebelumnya"><ArrowLeftIcon size={14} /> Sebelumnya</button>
        <div className="deck-dots" role="tablist" aria-label="Pilih slide">
          {slides.map((x, j) => (
            <button key={j} role="tab" aria-selected={i === j} className={i === j ? "on" : j < i ? "past" : ""} onClick={() => setI(j)} aria-label={`Slide ${j + 1}: ${x.k}`} />
          ))}
        </div>
        <span className="deck-n">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
        <button className="btn sm" onClick={() => go(1)} disabled={i === n - 1}>Berikutnya <ArrowRightIcon size={14} weight="bold" /></button>
      </footer>
    </div>
  );
}

/* Pecah judul sebelum kata terakhir supaya selalu dua baris */
const twoLines = (t: string) => {
  // keterangan dalam kurung jadi baris kedua; selain itu pecah sebelum kata terakhir
  const i = t.indexOf(" (");
  if (i > 0) return <>{t.slice(0, i)}<br />{t.slice(i + 1)}</>;
  const w = t.split(" ");
  return w.length < 2 ? t : <>{w.slice(0, -1).join(" ")}<br />{w[w.length - 1]}</>;
};

/* Anggota kelompok yang mengerjakan proyek */
const TIM: [string, string][] = [
  ["Daffa Naufal A.", "A12.2023.07078"],
  ["Indra Haryana", "A12.2023.07083"],
  ["M. Vicky N. A.", "A12.2023.07069"],
];

const ZOOM = 1.7;

const H = ({ a, b }: { a: string; b: string }) => (
  <h2 className="display s-h">{a} <span className="hl">{b}</span></h2>
);

function build(d: any): Slide[] {
  const o = d.overview;
  const otd = d.kpi.find((k: any) => k.id === "otd");
  const a = d.analisis;
  const m = a.prediksi_telat.metrik;
  const fc = a.peramalan.prediksi[0];
  const tables = d.monitoring.kualitas_data;
  const rows = tables.reduce((x: number, t: any) => x + t.baris, 0);
  const top = d.rekomendasi.slice(0, 3);
  const ok = d.kpi.filter((k: any) => k.status === "aman").length;
  const coef = [...a.prediksi_telat.koefisien].sort((x: any, y: any) => Math.abs(y.koefisien) - Math.abs(x.koefisien)).slice(0, 3);

  return [
    {
      k: "Pembuka",
      body: (
        <div className="s-cover open">
          <div className="bracket">[ Tugas proyek · Sistem Informasi Cerdas ]</div>
          <h1 className="display">Intelligent <span className="hl">Logistics</span> Dashboard</h1>
          <p>Dashboard cerdas untuk memantau, menganalisis, dan memberi rekomendasi operasi armada truk, {d.meta.data_contoh ? "memakai data simulasi berstruktur Logistics Operations Database (Kaggle)." : "dibangun dari Logistics Operations Database (Kaggle)."}</p>
          <div className="s-team" aria-label="Anggota kelompok">
            {TIM.map(([nama, nim]) => (
              <div key={nim}><b>{nama}</b><span>{nim}</span></div>
            ))}
          </div>
          <div className="s-meta">
            <span>Periode data {monthName(d.meta.periode.dari.slice(0, 7))} – {monthName(d.meta.periode.sampai.slice(0, 7))}</span>
            <span>Tekan → untuk lanjut</span>
          </div>
        </div>
      ),
    },
    {
      k: "Masalah yang diselesaikan",
      e: "E.1",
      body: (
        <div className="s-split">
          <div>
            <H a="Pengiriman" b="sering telat" />
            <p className="s-p">Hanya sebagian pengiriman tiba sesuai jadwal, biaya BBM sulit dikendalikan, dan keputusan jadwal, armada, serta tarif diambil tanpa melihat pola data.</p>
          </div>
          <div className="s-big">
            <b>{num(o.total.tepat_waktu_pct, 1)}<small>%</small></b>
            <span>tepat waktu selama 3 tahun</span>
            <div className="s-bar"><i style={{ width: `${o.total.tepat_waktu_pct}%` }} /><em style={{ left: `${otd?.target ?? 90}%` }}>target {otd?.target ?? 90}%</em></div>
          </div>
        </div>
      ),
    },
    {
      k: "Pengguna utama",
      e: "E.2",
      body: (
        <>
          <H a="Siapa yang" b="memakainya?" />
          <div className="s-cards c3">
            {[
              ["01", "Manajer operasional", "Menyusun jadwal, memilih rute dan sopir, memantau pengiriman harian."],
              ["02", "Manajer armada", "Mengawasi truk, efisiensi BBM, perawatan, dan downtime."],
              ["03", "Manajemen", "Melihat pendapatan, margin, kapasitas, dan arah keputusan bisnis."],
            ].map(([nn, t, p]) => (
              <div key={nn}><span className="n">{nn}</span><h4>{t}</h4><p>{p}</p></div>
            ))}
          </div>
        </>
      ),
    },
    {
      k: "Data yang diperlukan",
      e: "E.3",
      body: (
        <div className="s-split">
          <div>
            {d.meta.data_contoh ? <H a="Data" b="simulasi" /> : <H a="Data dari" b="Kaggle" />}
            <p className="s-p">{d.meta.data_contoh
              ? "Strukturnya meniru Logistics Operations Database (Kaggle, yogape): operasi perusahaan truk 2022–2024. Isinya dibangkitkan dengan Python karena CSV asli belum dimuat, dengan pola telat yang sengaja ditanam. Pipeline yang sama siap memakai data asli."
              : "Logistics Operations Database (yogape): catatan operasi perusahaan truk selama tiga tahun. Tabel-tabelnya saling terhubung lewat ID muatan, perjalanan, truk, dan sopir."}</p>
            <div className="s-tags">{tables.map((t: any) => <span key={t.tabel}>{t.tabel}</span>)}</div>
          </div>
          <div className="s-stack">
            <div><b>{tables.length}</b><span>tabel</span></div>
            <div><b>{num(rows)}</b><span>baris data</span></div>
            <div><b>{num(o.total.muatan)}</b><span>muatan</span></div>
            <div><b>36</b><span>bulan</span></div>
          </div>
        </div>
      ),
    },
    {
      k: "Informasi yang ditampilkan",
      e: "E.4",
      body: (
        <>
          <H a="Enam komponen" b="dashboard" />
          <div className="s-cards c3 s-icons">
            {[
              [<SquaresFourIcon size={26} />, "Ringkasan", "Kondisi bulan ini dibanding bulan lalu, tren tiga tahun, dan tindakan paling mendesak."],
              [<GaugeIcon size={26} />, "Monitoring KPI", `Delapan KPI dengan target dan tren bulanan, ${ok} di antaranya sudah sesuai target.`],
              [<ChartBarIcon size={26} />, "Visualisasi", "Pola pendapatan, keterlambatan, rute, pelanggan, dan harga BBM dalam grafik."],
              [<PulseIcon size={26} />, "Monitoring data", "Pengiriman terbaru, posisi terakhir armada, peringatan, dan kualitas data."],
              [<BrainIcon size={26} />, "Analisis cerdas", "Prediksi telat, peramalan volume, deteksi anomali BBM, dan klaster rute."],
              [<LightbulbIcon size={26} />, "Rekomendasi", `${d.rekomendasi.length} tindakan berskor lengkap dengan dampaknya, plus simulasi what-if.`],
            ].map(([ic, t, p]) => (
              <div key={String(t)}><span className="ic">{ic}</span><h4>{t}</h4><p>{p}</p></div>
            ))}
          </div>
        </>
      ),
    },
    {
      k: "Cara sistem menganalisis",
      e: "E.5",
      body: (
        <>
          <H a="Empat metode" b="kecerdasan" />
          <div className="s-methods">
            {[
              ["Prediksi keterlambatan", "Regresi logistik", `Menebak peluang telat tiap kiriman. AUC ${num(m.auc, 2)}, akurasi ${num(m.akurasi, 1)}% vs tebakan ${num(m.akurasi_baseline, 1)}%.`],
              ["Peramalan volume", "Tren + musiman (OLS)", `Meramal muatan enam bulan ke depan, meleset rata-rata ${num(a.peramalan.mape_uji_pct, 1)}%. ${fc.label}: ${num(fc.prediksi)} muatan.`],
              ["Anomali BBM", "Robust z-score", `Menandai ${a.anomali_bbm.jumlah_anomali} truk yang jauh lebih boros BBM dibanding median armada.`],
              ["Segmentasi rute", "K-Means", `Membagi rute menjadi ${a.segmentasi_rute.klaster.length} kelompok, dari yang rawan terlambat sampai yang bernilai tinggi.`],
            ].map(([t, mm, r], j) => (
              <div key={t}><span className="n">0{j + 1}</span><h4>{twoLines(t)}</h4><em>{mm}</em><p>{r}</p></div>
            ))}
          </div>
          <p className="s-foot">Model diuji dengan data yang tidak dipakai saat melatih: dilatih 2022–2023, diuji 2024.</p>
        </>
      ),
    },
    {
      k: "Apa yang paling memengaruhi telat",
      e: "E.5",
      body: (
        <div className="s-split">
          <div>
            <H a="Faktor" b="keterlambatan" />
            <p className="s-p">Koefisien regresi logistik menunjukkan faktor mana yang menaikkan atau menurunkan peluang telat. Ini yang membuat prediksinya bisa dijelaskan.</p>
          </div>
          <div className="s-rank">
            {coef.map((c: any, j: number) => (
              <div key={c.fitur}>
                <span className="n">0{j + 1}</span>
                <b>{twoLines(c.nama)}</b>
                <em className={c.koefisien > 0 ? "up" : "down"}>{c.koefisien > 0 ? "menaikkan" : "menurunkan"} peluang telat ×{num(c.odds_ratio, 2)}</em>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      k: "Cara sistem merekomendasikan",
      e: "E.6",
      body: (
        <>
          <H a="Rekomendasi" b="berskor" />
          <div className="s-recs">
            {top.map((r: any, j: number) => (
              <div key={r.id}>
                <span className="n">{String(j + 1).padStart(2, "0")}</span>
                <div><h4>{r.judul}</h4><p>{r.alasan}</p></div>
                <em>{r.dampak}</em>
              </div>
            ))}
          </div>
          <p className="s-foot">Aturan keputusan membaca hasil model, menghitung dampak, lalu mengurutkan dengan skor prioritas = bobot kategori × dampak relatif.</p>
        </>
      ),
    },
    {
      k: "Membantu pengambilan keputusan",
      e: "E.7",
      body: (
        <div className="s-split">
          <div>
            <H a="Dari data ke" b="keputusan" />
            <p className="s-p">Manajer langsung melihat apa yang harus dilakukan, buktinya, dan dampaknya. Sebelum mengubah jadwal atau sopir, skenario bisa diuji di simulasi what-if yang menghitung ulang peluang telat.</p>
          </div>
          <ol className="s-flow">
            <li><b>Pantau</b><span>KPI dan peringatan otomatis</span></li>
            <li><b>Pahami</b><span>Pola dan faktor penyebab</span></li>
            <li><b>Uji</b><span>Simulasi what-if</span></li>
            <li><b>Putuskan</b><span>Rekomendasi berskor</span></li>
          </ol>
        </div>
      ),
    },
    {
      k: "Penutup",
      body: (
        <div className="s-cover end">
          <div className="bracket">[ Ringkasan ]</div>
          <h1 className="display">Terima <span className="hl">kasih</span></h1>
          <div className="s-stack row">
            <div><b>{num(o.total.muatan)}</b><span>muatan dianalisis</span></div>
            <div><b>{usd(o.total.pendapatan)}</b><span>pendapatan</span></div>
            <div><b>{d.kpi.length}</b><span>KPI dipantau</span></div>
            <div><b>{d.rekomendasi.length}</b><span>rekomendasi</span></div>
          </div>
        </div>
      ),
    },
  ];
}
