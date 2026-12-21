/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AX, Badge, compact, Delta, GRID, monthName, num, PageHead, Panel, Tip, usd, useData } from "../lib";

export default function Overview() {
  const { data } = useData();
  const o = data.overview;
  const cur = o.bulan_ini;
  const prev = o.bulan_lalu;
  const trend = o.tren_bulanan;
  const recs = data.rekomendasi.slice(0, 3);
  const otdKpi = data.kpi.find((k: any) => k.id === "otd");
  const model = data.analisis.prediksi_telat;
  const fc = data.analisis.peramalan.prediksi[0];

  return (
    <>
      <PageHead
        kode="01 / Dashboard Overview"
        judul={<>Ringkasan <span className="hl">operasi</span></>}
        desc={`Kondisi armada pada ${monthName(cur.bulan)} dibanding ${monthName(prev.bulan)}, ditambah tren tiga tahun dan tindakan yang paling mendesak.`}
        right={<Link to="/dashboard/rekomendasi" className="btn sm">› Lihat rekomendasi</Link>}
      />

      <div className="grid g4">
        <div className="stat blue">
          <span className="mono">Ketepatan waktu · {monthName(cur.bulan)}</span>
          <span className="v">{num(cur.tepat_waktu_pct, 1)}<small>%</small></span>
          <span className="d">Target {otdKpi?.target}% · bulan lalu {num(prev.tepat_waktu_pct, 1)}%</span>
        </div>
        <div className="stat">
          <span className="mono muted">Muatan dikirim</span>
          <span className="v">{num(cur.muatan)}</span>
          <Delta cur={cur.muatan} prev={prev.muatan} />
        </div>
        <div className="stat">
          <span className="mono muted">Pendapatan</span>
          <span className="v">{compact(cur.pendapatan)}<small>USD</small></span>
          <Delta cur={cur.pendapatan} prev={prev.pendapatan} />
        </div>
        <div className="stat">
          <span className="mono muted">Jarak tempuh</span>
          <span className="v">{compact(cur.km)}<small>km</small></span>
          <span className="d">{num(cur.truk_aktif)} truk · {num(cur.sopir_aktif)} sopir aktif</span>
        </div>
      </div>

      <div className="grid g-2-1">
        <Panel title="Volume muatan per bulan" meta={`${trend[0].label} – ${trend[trend.length - 1].label}`}>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={trend} margin={{ top: 6, right: 6, left: -10, bottom: 0 }} barCategoryGap={2}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" tick={AX} interval={5} tickLine={false} axisLine={{ stroke: "#ccc" }} />
                <YAxis tick={AX} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v)} muatan`} />} cursor={{ fill: "#f2f2f2" }} />
                <Bar dataKey="muatan" name="Muatan" fill="#2b4eff" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Butuh perhatian" meta="3 teratas">
          <div style={{ display: "grid", gap: 12 }}>
            {recs.map((r: any) => (
              <div key={r.id} style={{ borderLeft: "2px solid var(--blue)", paddingLeft: 12 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className="badge blue">{r.kategori}</span>
                  <span className="mono muted">{r.prioritas}</span>
                </div>
                <div style={{ fontWeight: 600, marginTop: 6 }}>{r.judul}</div>
                <div className="muted" style={{ fontSize: 13 }}>{r.dampak}</div>
              </div>
            ))}
            <Link to="/dashboard/rekomendasi" className="mono" style={{ color: "var(--blue)" }}>
              Semua {data.rekomendasi.length} rekomendasi →
            </Link>
          </div>
        </Panel>
      </div>

      <div className="grid g-2-1">
        <Panel title="Ketepatan waktu per bulan" meta="% pengiriman tepat waktu" note="Garis putus-putus adalah target 90%.">
          <div style={{ height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={trend} margin={{ top: 6, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" tick={AX} interval={5} tickLine={false} axisLine={{ stroke: "#ccc" }} />
                <YAxis tick={AX} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
                <ReferenceLine y={otdKpi?.target ?? 90} stroke="#1a1a1a" strokeDasharray="4 4" />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v, 1)}%`} />} />
                <Line dataKey="tepat_waktu_pct" name="Tepat waktu" stroke="#2b4eff" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Sinyal kecerdasan" meta="ringkas">
          <div style={{ display: "grid", gap: 16 }}>
            <div>
              <div className="mono muted">Model prediksi telat</div>
              <div className="display" style={{ fontSize: 28 }}>AUC {num(model.metrik.auc, 2)}</div>
              <div className="muted" style={{ fontSize: 13 }}>
                Akurasi {num(model.metrik.akurasi, 1)}% vs tebakan dasar {num(model.metrik.akurasi_baseline, 1)}%
              </div>
            </div>
            <div>
              <div className="mono muted">Ramalan {fc.label}</div>
              <div className="display" style={{ fontSize: 28 }}>{num(fc.prediksi)} muatan</div>
              <div className="muted" style={{ fontSize: 13 }}>Rentang {num(fc.bawah)}–{num(fc.atas)} · MAPE uji {num(data.analisis.peramalan.mape_uji_pct, 1)}%</div>
            </div>
            <div>
              <div className="mono muted">Anomali BBM</div>
              <div className="display" style={{ fontSize: 28 }}>{data.analisis.anomali_bbm.jumlah_anomali} truk</div>
              <div className="muted" style={{ fontSize: 13 }}>Efisiensi jauh di bawah median armada</div>
            </div>
            <Link to="/dashboard/analisis" className="mono" style={{ color: "var(--blue)" }}>Buka analisis cerdas →</Link>
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="Status KPI bulan ini" meta={monthName(cur.bulan)}>
          <table className="tbl">
            <thead>
              <tr><th>Indikator</th><th className="num">Nilai</th><th className="num">Target</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.kpi.map((k: any) => (
                <tr key={k.id}>
                  <td>{k.nama}</td>
                  <td className="num">{num(k.nilai, k.satuan.includes("USD") ? 2 : 1)} <span className="muted">{k.satuan}</span></td>
                  <td className="num">{num(k.target, k.satuan.includes("USD") ? 2 : 1)}</td>
                  <td><Badge status={k.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Perbandingan per tahun" meta="seluruh data">
          <table className="tbl">
            <thead>
              <tr><th>Tahun</th><th className="num">Muatan</th><th className="num">Pendapatan</th><th className="num">Tepat waktu</th><th className="num">Truk</th></tr>
            </thead>
            <tbody>
              {o.per_tahun.map((y: any) => (
                <tr key={y.tahun}>
                  <td><b>{y.tahun}</b></td>
                  <td className="num">{num(y.muatan)}</td>
                  <td className="num">{usd(y.pendapatan)}</td>
                  <td className="num">{num(y.tepat_waktu_pct, 1)}%</td>
                  <td className="num">{num(y.truk_aktif)}</td>
                </tr>
              ))}
              <tr>
                <td><b>Total</b></td>
                <td className="num"><b>{num(o.total.muatan)}</b></td>
                <td className="num"><b>{usd(o.total.pendapatan)}</b></td>
                <td className="num"><b>{num(o.total.tepat_waktu_pct, 1)}%</b></td>
                <td className="num"><b>{num(o.total.truk_aktif)}</b></td>
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 16 }}>
            <div className="mono muted" style={{ marginBottom: 8 }}>Pendapatan per bulan (USD)</div>
            <div style={{ height: 110 }}>
              <ResponsiveContainer>
                <BarChart data={trend} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barCategoryGap={2}>
                  <XAxis dataKey="label" hide />
                  <Tooltip content={<Tip fmt={(v: number) => usd(v)} />} cursor={{ fill: "#f2f2f2" }} />
                  <Bar dataKey="pendapatan" name="Pendapatan" fill="#1a1a1a" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
