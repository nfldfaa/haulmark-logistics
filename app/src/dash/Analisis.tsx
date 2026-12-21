/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import {
  Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { AX, Badge, GRID, Legend, num, PageHead, Panel, Tip, usd, useData } from "../lib";

const TABS = [
  ["telat", "Prediksi keterlambatan"],
  ["ramal", "Peramalan volume"],
  ["bbm", "Anomali BBM"],
  ["klaster", "Segmentasi rute"],
] as const;

export default function Analisis() {
  const { data } = useData();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("telat");
  return (
    <>
      <PageHead
        kode="05 / Intelligent Analysis"
        judul={<>Analisis <span className="hl">cerdas</span></>}
        desc="Empat metode yang mengubah data mentah menjadi informasi: model klasifikasi, peramalan deret waktu, deteksi anomali, dan pengelompokan. Setiap hasil disertai cara kerjanya."
      />
      <div className="filters" role="tablist" aria-label="Metode analisis">
        {TABS.map(([k, l], i) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`btn-ghost ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>
            {String(i + 1).padStart(2, "0")} · {l}
          </button>
        ))}
      </div>
      {tab === "telat" && <Telat a={data.analisis.prediksi_telat} />}
      {tab === "ramal" && <Ramal a={data.analisis.peramalan} />}
      {tab === "bbm" && <Bbm a={data.analisis.anomali_bbm} />}
      {tab === "klaster" && <Klaster a={data.analisis.segmentasi_rute} />}
    </>
  );
}

function Telat({ a }: { a: any }) {
  const m = a.metrik;
  const cm = a.matriks_konfusi;
  const coef = a.koefisien.map((c: any) => ({ ...c, nama: c.nama }));
  const [showAll, setShowAll] = useState(false);
  const routes = showAll ? a.risiko_rute : a.risiko_rute.slice(0, 10);
  return (
    <>
      <div className="grid g4">
        <div className="stat blue">
          <span className="mono">AUC data uji</span>
          <span className="v">{num(m.auc, 3)}</span>
          <span className="d">0,5 = menebak acak · 1 = sempurna</span>
        </div>
        <div className="stat">
          <span className="mono muted">Akurasi</span>
          <span className="v">{num(m.akurasi, 1)}<small>%</small></span>
          <span className="d">Tebakan dasar (selalu kelas terbanyak) {num(m.akurasi_baseline, 1)}%</span>
        </div>
        <div className="stat">
          <span className="mono muted">Presisi · Recall</span>
          <span className="v">{num(m.presisi, 0)}<small>%</small> · {num(m.recall, 0)}<small>%</small></span>
          <span className="d">F1 {num(m.f1, 1)}% pada ambang {m.ambang}</span>
        </div>
        <div className="stat">
          <span className="mono muted">Data latih → uji</span>
          <span className="v" style={{ fontSize: 24 }}>{num(a.data_latih.n)} → {num(a.data_uji.n)}</span>
          <span className="d">{a.data_latih.dari.slice(0, 4)}–{a.data_latih.sampai.slice(0, 4)} dilatih, {a.data_uji.dari.slice(0, 4)} diuji</span>
        </div>
      </div>

      <div className="grid g-2-1">
        <Panel title="Faktor yang memengaruhi keterlambatan" meta="koefisien terstandardisasi" note="Batang ke kanan menaikkan peluang telat, ke kiri menurunkan. Odds ratio = kelipatan peluang untuk kenaikan 1 standar deviasi (fitur numerik) atau saat kondisi berlaku (fitur ya/tidak).">
          <Legend items={[{ label: "Menaikkan risiko", color: "#e07b39" }, { label: "Menurunkan risiko", color: "#2b4eff" }]} />
          <div style={{ height: Math.max(260, coef.length * 30), marginTop: 8 }}>
            <ResponsiveContainer>
              <BarChart data={coef} layout="vertical" margin={{ top: 0, right: 40, left: 10, bottom: 0 }}>
                <CartesianGrid stroke="#ececec" horizontal={false} />
                <XAxis type="number" tick={AX} tickLine={false} />
                <YAxis type="category" dataKey="nama" tick={{ ...AX, fontSize: 10 }} width={210} tickLine={false} axisLine={false} />
                <ReferenceLine x={0} stroke="#1a1a1a" />
                <Tooltip
                  cursor={{ fill: "#f2f2f2" }}
                  content={({ active, payload }: any) =>
                    active && payload?.length ? (
                      <div className="tt">
                        <div className="t">{payload[0].payload.nama}</div>
                        <div>Koefisien: <b>{num(payload[0].payload.koefisien, 3)}</b></div>
                        <div>Odds ratio: <b>{num(payload[0].payload.odds_ratio, 2)}×</b></div>
                      </div>
                    ) : null
                  }
                />
                <Bar dataKey="koefisien" barSize={14}>
                  {coef.map((c: any) => <Cell key={c.fitur} fill={c.koefisien >= 0 ? "#e07b39" : "#2b4eff"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <div className="grid" style={{ alignContent: "start" }}>
          <Panel title="Matriks konfusi" meta="data uji">
            <table className="tbl" style={{ textAlign: "center" }}>
              <thead><tr><th /><th className="num">Prediksi tepat</th><th className="num">Prediksi telat</th></tr></thead>
              <tbody>
                <tr><td>Aktual tepat</td><td className="num"><b>{num(cm.tn)}</b></td><td className="num">{num(cm.fp)}</td></tr>
                <tr><td>Aktual telat</td><td className="num">{num(cm.fn)}</td><td className="num"><b>{num(cm.tp)}</b></td></tr>
              </tbody>
            </table>
          </Panel>
          <Panel title="Kalibrasi" meta="prediksi vs kenyataan" note="Titik dekat garis diagonal berarti persentase prediksi bisa dipercaya.">
            <div style={{ height: 200 }}>
              <ResponsiveContainer>
                <ScatterChart margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#ececec" />
                  <XAxis type="number" dataKey="prediksi" domain={[0, 100]} tick={AX} unit="%" name="Prediksi" />
                  <YAxis type="number" dataKey="aktual" domain={[0, 100]} tick={AX} unit="%" name="Aktual" />
                  <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} stroke="#bbb" strokeDasharray="4 4" />
                  <Tooltip content={<Tip fmt={(x: number) => `${num(x, 1)}%`} />} />
                  <Scatter data={a.kalibrasi} fill="#2b4eff" stroke="#fff" strokeWidth={2} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="Risiko keterlambatan per rute" meta={`rata-rata prediksi pada data uji · ${a.risiko_rute.length} rute`}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Rute</th><th className="num">Jarak</th><th className="num">Pengiriman</th><th className="num">Prediksi telat</th><th className="num">Aktual telat</th><th>Tingkat</th></tr></thead>
            <tbody>
              {routes.map((r: any) => (
                <tr key={r.route_id}>
                  <td>{r.rute}</td>
                  <td className="num">{num(r.jarak_km)} km</td>
                  <td className="num">{num(r.pengiriman)}</td>
                  <td className="num"><b>{num(r.prediksi_pct, 1)}%</b></td>
                  <td className="num">{num(r.aktual_pct, 1)}%</td>
                  <td><Badge status={r.prediksi_pct >= 60 ? "kritis" : r.prediksi_pct >= 40 ? "waspada" : "aman"}>{r.prediksi_pct >= 60 ? "Tinggi" : r.prediksi_pct >= 40 ? "Sedang" : "Rendah"}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn-ghost" style={{ marginTop: 12 }} onClick={() => setShowAll(!showAll)}>
          {showAll ? "Tampilkan 10 teratas" : `Tampilkan semua ${a.risiko_rute.length} rute`}
        </button>
      </Panel>
      <Panel title="Cara kerja" meta={a.metode}>
        <p style={{ margin: 0, fontSize: 14 }}>
          Setiap pengiriman diberi label <b>telat</b> jika waktu tiba aktual melewati jadwal. Model regresi logistik mempelajari hubungan label itu dengan jarak, berat, umur truk, pengalaman sopir, musim, hari keberangkatan, jenis muatan, tipe booking, dan riwayat telat rute.
          Riwayat telat rute dihitung hanya dari data latih supaya tidak membocorkan jawaban. Model dilatih dengan data {a.data_latih.dari.slice(0, 4)}–{a.data_latih.sampai.slice(0, 4)} lalu diuji pada {a.data_uji.dari.slice(0, 4)}, sehingga hasil ujinya meniru pemakaian nyata: memprediksi masa depan dari masa lalu.
        </p>
      </Panel>
    </>
  );
}

function Ramal({ a }: { a: any }) {
  const rows = useMemo(() => {
    const act = a.aktual.map((r: any) => ({ label: r.label, aktual: r.aktual, fit: r.fit }));
    const last = act[act.length - 1];
    const fc = a.prediksi.map((r: any) => ({ label: r.label, prediksi: r.prediksi, band: [r.bawah, r.atas] }));
    return [...act.slice(0, -1), { ...last, prediksi: last.aktual, band: [last.aktual, last.aktual] }, ...fc];
  }, [a]);
  return (
    <>
      <div className="grid g3">
        <div className="stat blue">
          <span className="mono">MAPE pada {a.bulan_uji} bulan uji</span>
          <span className="v">{num(a.mape_uji_pct, 1)}<small>%</small></span>
          <span className="d">Rata-rata meleset dari angka aktual</span>
        </div>
        <div className="stat">
          <span className="mono muted">Tren</span>
          <span className="v">{a.tren_per_bulan >= 0 ? "+" : ""}{num(a.tren_per_bulan, 1)}<small>muatan/bulan</small></span>
          <span className="d">Pertumbuhan dasar setelah musiman dipisahkan</span>
        </div>
        <div className="stat">
          <span className="mono muted">Total 6 bulan ke depan</span>
          <span className="v">{num(a.prediksi.reduce((s: number, r: any) => s + r.prediksi, 0))}<small>muatan</small></span>
          <span className="d">{a.prediksi[0].label} – {a.prediksi[a.prediksi.length - 1].label}</span>
        </div>
      </div>
      <Panel title="Volume muatan: aktual dan ramalan" meta="muatan per bulan" note="Area biru muda adalah rentang 95% berdasarkan sebaran galat model.">
        <Legend items={[{ label: "Aktual", color: "#1a1a1a" }, { label: "Model (fit)", color: "#8a8a8a", dash: true }, { label: "Ramalan", color: "#2b4eff" }]} />
        <div style={{ height: 320, marginTop: 8 }}>
          <ResponsiveContainer>
            <ComposedChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" tick={AX} interval={3} tickLine={false} axisLine={{ stroke: "#ccc" }} />
              <YAxis tick={AX} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
              <Tooltip
                content={({ active, payload, label }: any) =>
                  active && payload?.length ? (
                    <div className="tt">
                      <div className="t">{label}</div>
                      {payload.filter((p: any) => p.dataKey !== "band").map((p: any) => (
                        <div key={p.dataKey}>{p.name}: <b>{num(p.value)}</b></div>
                      ))}
                      {payload.find((p: any) => p.dataKey === "band") && (
                        <div className="muted">Rentang: {num(payload.find((p: any) => p.dataKey === "band").value[0])}–{num(payload.find((p: any) => p.dataKey === "band").value[1])}</div>
                      )}
                    </div>
                  ) : null
                }
              />
              <Area dataKey="band" stroke="none" fill="#2b4eff" fillOpacity={0.12} name="Rentang" />
              <Line dataKey="fit" name="Model" stroke="#8a8a8a" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
              <Line dataKey="aktual" name="Aktual" stroke="#1a1a1a" strokeWidth={2} dot={false} />
              <Line dataKey="prediksi" name="Ramalan" stroke="#2b4eff" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="grid g-1-2">
        <Panel title="Angka ramalan" meta="6 bulan">
          <table className="tbl">
            <thead><tr><th>Bulan</th><th className="num">Ramalan</th><th className="num">Rentang 95%</th></tr></thead>
            <tbody>
              {a.prediksi.map((r: any) => (
                <tr key={r.bulan}><td>{r.label}</td><td className="num"><b>{num(r.prediksi)}</b></td><td className="num">{num(r.bawah)}–{num(r.atas)}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Cara kerja" meta={a.metode}>
          <p style={{ margin: 0, fontSize: 14 }}>
            Jumlah muatan bulanan dimodelkan sebagai <b>tren linear + efek musiman tiap bulan</b>: muatan = a + b × urutan bulan + efek bulan (Januari sebagai acuan). Koefisien dicari dengan metode kuadrat terkecil.
            Untuk menguji, model dilatih tanpa {a.bulan_uji} bulan terakhir lalu dibandingkan dengan angka aktualnya (MAPE). Setelah itu model dilatih ulang dengan seluruh data untuk meramal enam bulan ke depan. Hasil ramalan dipakai untuk menghitung kebutuhan truk di menu Rekomendasi.
          </p>
        </Panel>
      </div>
    </>
  );
}

function Bbm({ a }: { a: any }) {
  const trucks = a.truk.slice(0, 25);
  const anomalies = a.truk.filter((t: any) => t.anomali);
  return (
    <>
      <div className="grid g3">
        <div className="stat blue">
          <span className="mono">Truk anomali</span>
          <span className="v">{a.jumlah_anomali}<small>truk</small></span>
          <span className="d">Dari {a.truk.length} truk dengan minimal 20 perjalanan</span>
        </div>
        <div className="stat">
          <span className="mono muted">Median efisiensi armada</span>
          <span className="v">{num(a.median_kml, 2)}<small>km/L</small></span>
          <span className="d">Sebaran (MAD) {num(a.mad_kml, 3)} km/L</span>
        </div>
        <div className="stat">
          <span className="mono muted">Biaya BBM berlebih (anomali)</span>
          <span className="v">{usd(anomalies.reduce((s: number, t: any) => s + (t.biaya_berlebih_per_tahun || 0), 0))}</span>
          <span className="d">Per tahun, harga rata-rata USD {num(a.harga_bbm_usd_per_liter, 3)}/L</span>
        </div>
      </div>
      <Panel title="25 truk dengan efisiensi terendah" meta="km per liter" note="Garis putus-putus = median armada. Batang merah = anomali (robust z ≤ −2,5).">
        <div style={{ height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={trucks} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="truk" tick={{ ...AX, fontSize: 9 }} tickLine={false} interval={0} angle={-45} textAnchor="end" height={46} />
              <YAxis tick={AX} tickLine={false} axisLine={false} domain={[0, "auto"]} tickFormatter={(v) => num(v, 1)} />
              <ReferenceLine y={a.median_kml} stroke="#1a1a1a" strokeDasharray="4 4" />
              <Tooltip
                cursor={{ fill: "#f2f2f2" }}
                content={({ active, payload }: any) =>
                  active && payload?.length ? (
                    <div className="tt">
                      <div className="t">Truk {payload[0].payload.truk}</div>
                      <div>Efisiensi: <b>{num(payload[0].payload.kml, 2)} km/L</b></div>
                      <div>Robust z: <b>{num(payload[0].payload.z, 2)}</b></div>
                      <div>Umur: <b>{payload[0].payload.umur} th</b></div>
                    </div>
                  ) : null
                }
              />
              <Bar dataKey="kml" radius={[3, 3, 0, 0]}>
                {trucks.map((t: any) => <Cell key={t.truck_id} fill={t.anomali ? "#d7263d" : "#c9c9c9"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="grid g-2-1">
        <Panel title="Daftar truk anomali" meta="urut dari paling boros">
          <table className="tbl">
            <thead><tr><th>Truk</th><th className="num">km/L</th><th className="num">z</th><th className="num">Umur</th><th className="num">Downtime</th><th className="num">Biaya berlebih/th</th></tr></thead>
            <tbody>
              {anomalies.map((t: any) => (
                <tr key={t.truck_id}>
                  <td><b>{t.truk}</b></td><td className="num">{num(t.kml, 2)}</td><td className="num">{num(t.z, 1)}</td>
                  <td className="num">{t.umur} th</td><td className="num">{num(t.downtime_jam)} jam</td><td className="num">{usd(t.biaya_berlebih_per_tahun)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Cara kerja" meta="robust z-score">
          <p style={{ margin: 0, fontSize: 14 }}>
            Efisiensi rata-rata setiap truk dibandingkan dengan median armada. Jaraknya dibagi MAD (median simpangan absolut × 1,4826), sehingga hasilnya tidak terpengaruh truk ekstrem. Truk dengan z ≤ −2,5 ditandai anomali.
            Biaya berlebih = (liter yang dipakai − liter jika truk seefisien median) × harga BBM rata-rata, dihitung per tahun.
          </p>
        </Panel>
      </div>
    </>
  );
}

function Klaster({ a }: { a: any }) {
  const [sel, setSel] = useState<string>(a.klaster.find((k: any) => k.nama === "Rawan terlambat")?.nama ?? a.klaster[0].nama);
  const inSel = a.rute.filter((r: any) => r.klaster === sel);
  const others = a.rute.filter((r: any) => r.klaster !== sel);
  return (
    <>
      <div className="grid g4">
        {a.klaster.map((k: any) => (
          <button key={k.id} className={`stat ${sel === k.nama ? "blue" : ""}`} style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setSel(k.nama)} aria-pressed={sel === k.nama}>
            <span className="mono">{k.jumlah_rute} rute</span>
            <span className="v" style={{ fontSize: 22 }}>{k.nama}</span>
            <span className="d">{num(k.jarak_km)} km · {num(k.tepat_waktu_pct, 0)}% tepat · USD {num(k.pendapatan_per_km, 2)}/km</span>
          </button>
        ))}
      </div>
      <div className="grid g-2-1">
        <Panel title="Peta klaster rute" meta="klik kartu untuk menyorot" note="Titik biru = klaster yang dipilih, abu-abu = klaster lain.">
          <div style={{ height: 330 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 12, left: -6, bottom: 8 }}>
                <CartesianGrid stroke="#ececec" />
                <XAxis type="number" dataKey="jarak_km" name="Jarak" unit=" km" tick={AX} />
                <YAxis type="number" dataKey="tepat_waktu_pct" name="Tepat waktu" unit="%" tick={AX} domain={[0, 100]} />
                <Tooltip
                  content={({ active, payload }: any) =>
                    active && payload?.length ? (
                      <div className="tt">
                        <div className="t">{payload[0].payload.rute}</div>
                        <div>Klaster: <b>{payload[0].payload.klaster}</b></div>
                        <div>{num(payload[0].payload.jarak_km)} km · {num(payload[0].payload.tepat_waktu_pct, 1)}% tepat</div>
                      </div>
                    ) : null
                  }
                />
                <Scatter data={others} fill="#c9c9c9" />
                <Scatter data={inSel} fill="#2b4eff" stroke="#fff" strokeWidth={2} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={`Rute: ${sel}`} meta={`${inSel.length} rute`}>
          <div className="tbl-wrap" style={{ maxHeight: 330 }}>
            <table className="tbl">
              <thead><tr><th>Rute</th><th className="num">Jarak</th><th className="num">Tepat</th></tr></thead>
              <tbody>
                {inSel.map((r: any) => (
                  <tr key={r.rute}><td>{r.rute}</td><td className="num">{num(r.jarak_km)}</td><td className="num">{num(r.tepat_waktu_pct, 0)}%</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
      <Panel title="Cara kerja" meta={a.metode}>
        <p style={{ margin: 0, fontSize: 14 }}>
          Setiap rute digambarkan dengan empat angka: jarak, persentase tepat waktu, pendapatan per km, dan biaya BBM per km. Angka-angka itu distandardisasi, lalu K-Means mengelompokkan rute yang mirip. Nama klaster diberi otomatis dari pusat klasternya: ketepatan terendah menjadi "Rawan terlambat", pendapatan per km tertinggi menjadi "Bernilai tinggi", dan seterusnya.
          Manajer dapat memakai klaster ini untuk menetapkan kebijakan per kelompok rute, bukan satu per satu.
        </p>
      </Panel>
      <Panel title="Ketepatan waktu per klaster" meta="rata-rata per klaster">
        <div style={{ height: 220 }}>
          <ResponsiveContainer>
            <BarChart data={a.klaster} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="nama" tick={AX} tickLine={false} />
              <YAxis tick={AX} domain={[0, 100]} unit="%" tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "#f2f2f2" }} content={<Tip fmt={(x: number) => `${num(x, 1)}%`} />} />
              <Bar dataKey="tepat_waktu_pct" name="Tepat waktu" barSize={48} radius={[3, 3, 0, 0]} label={{ position: "top", fontSize: 11, fill: "#5c5c5c", formatter: (x: any) => `${num(x, 0)}%` }}>
                {a.klaster.map((k: any) => <Cell key={k.id} fill={k.nama === sel ? "#2b4eff" : "#c9c9c9"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}
