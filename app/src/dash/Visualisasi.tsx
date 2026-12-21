/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import { AX, GRID, Legend, num, PageHead, Panel, SERIES, Tip, usd, useData } from "../lib";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function heatColor(v: number, lo: number, hi: number) {
  // sequential satu hue (biru), terang -> gelap
  const t = hi === lo ? 0.5 : (v - lo) / (hi - lo);
  const l = 95 - t * 55;
  return `hsl(230 100% ${l}%)`;
}

export default function Visualisasi() {
  const { data } = useData();
  const v = data.visualisasi;
  const years = useMemo(() => [...new Set(v.pendapatan_per_jenis.map((r: any) => r.bulan.slice(0, 4)))] as string[], [v]);
  const [year, setYear] = useState("semua");
  const types: string[] = v.jenis_muatan;
  const rev = v.pendapatan_per_jenis.filter((r: any) => year === "semua" || r.bulan.startsWith(year));
  const fuel = v.harga_bbm.filter((r: any) => year === "semua" || r.bulan.startsWith(year));
  const heat = v.heatmap_telat;
  const hv = heat.map((h: any) => h.telat_pct);
  const [lo, hi] = [Math.min(...hv), Math.max(...hv)];
  const cell = (d: string, m: string) => heat.find((h: any) => h.hari === d && h.bulan === m);
  const shareTotal = v.porsi_jenis_muatan.reduce((a: number, b: any) => a + b.muatan, 0);

  return (
    <>
      <PageHead
        kode="03 / Data Visualization"
        judul={<>Visualisasi <span className="hl">data</span></>}
        desc="Pola pendapatan, keterlambatan, rute, dan biaya dari seluruh data. Arahkan kursor ke grafik untuk melihat angkanya."
        right={
          <div className="filters" role="group" aria-label="Filter tahun">
            <span className="mono muted">Tahun</span>
            {["semua", ...years].map((y) => (
              <button key={y} className={`btn-ghost ${year === y ? "active" : ""}`} onClick={() => setYear(y)}>
                {y === "semua" ? "Semua" : y}
              </button>
            ))}
          </div>
        }
      />

      <Panel title="Pendapatan per jenis muatan" meta="USD per bulan, bertumpuk">
        <Legend items={types.map((t, i) => ({ label: t, color: SERIES[i % 3] }))} />
        <div style={{ height: 280, marginTop: 10 }}>
          <ResponsiveContainer>
            <BarChart data={rev} margin={{ top: 6, right: 6, left: 6, bottom: 0 }} barCategoryGap={3}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" tick={AX} interval={year === "semua" ? 5 : 0} tickLine={false} axisLine={{ stroke: "#ccc" }} />
              <YAxis tick={AX} tickLine={false} axisLine={false} tickFormatter={(x) => `${num(x / 1000)}rb`} />
              <Tooltip content={<Tip fmt={(x: number) => usd(x)} />} cursor={{ fill: "#f2f2f2" }} />
              {types.map((t, i) => (
                <Bar key={t} dataKey={t} name={t} stackId="a" fill={SERIES[i % 3]} stroke="#fff" strokeWidth={1} radius={i === types.length - 1 ? [3, 3, 0, 0] : 0} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid g-2-1">
        <Panel title="Peta panas keterlambatan" meta="% telat per hari × bulan" note="Makin gelap makin sering terlambat. Pola ini menjadi salah satu fitur model prediksi.">
          <div className="heat" role="table" aria-label="Persentase keterlambatan per hari dan bulan">
            <div />
            {MONTHS.map((m) => <div key={m} className="h">{m}</div>)}
            {DAYS.map((d) => (
              <div key={d} style={{ display: "contents" }}>
                <div className="h">{d}</div>
                {MONTHS.map((m) => {
                  const c = cell(d, m);
                  const val = c?.telat_pct ?? 0;
                  const dark = (val - lo) / (hi - lo || 1) > 0.55;
                  return (
                    <div key={m} className="c" title={`${d}, ${m}: ${num(val, 1)}% telat`} style={{ background: heatColor(val, lo, hi), color: dark ? "#fff" : "#1a1a1a" }}>
                      {num(val, 0)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }} className="mono muted">
            <span>{num(lo, 0)}%</span>
            <span style={{ flex: "0 0 160px", height: 8, background: `linear-gradient(90deg, ${heatColor(lo, lo, hi)}, ${heatColor(hi, lo, hi)})` }} />
            <span>{num(hi, 0)}%</span>
          </div>
        </Panel>
        <Panel title="Porsi jenis muatan" meta="jumlah muatan">
          <div style={{ display: "grid", gap: 14 }}>
            {v.porsi_jenis_muatan.map((p: any) => {
              const i = types.indexOf(p.jenis);
              const pct = (p.muatan / shareTotal) * 100;
              return (
                <div key={p.jenis}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span>{p.label}</span>
                    <b>{num(pct, 1)}%</b>
                  </div>
                  <div className="meter" style={{ marginTop: 6 }}><i style={{ width: `${pct}%`, background: SERIES[(i < 0 ? 0 : i) % 3] }} /></div>
                  <div className="mono muted" style={{ marginTop: 4 }}>{num(p.muatan)} muatan</div>
                </div>
              );
            })}
          </div>
          <div className="mono muted" style={{ margin: "24px 0 8px" }}>Lama keterlambatan</div>
          <div style={{ height: 150 }}>
            <ResponsiveContainer>
              <BarChart data={v.distribusi_telat} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="rentang" tick={{ ...AX, fontSize: 9 }} tickLine={false} interval={0} />
                <YAxis tick={AX} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(x: number) => `${num(x)} pengiriman`} />} cursor={{ fill: "#f2f2f2" }} />
                <Bar dataKey="jumlah" name="Pengiriman telat" fill="#1a1a1a" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="10 rute dengan ketepatan terendah" meta="% tepat waktu">
          <div style={{ height: 340 }}>
            <ResponsiveContainer>
              <BarChart data={v.rute_terburuk} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
                <CartesianGrid stroke="#ececec" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={AX} tickLine={false} unit="%" />
                <YAxis type="category" dataKey="rute" tick={{ ...AX, fontSize: 10 }} width={170} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(x: number) => `${num(x, 1)}%`} />} cursor={{ fill: "#f2f2f2" }} />
                <Bar dataKey="tepat_waktu_pct" name="Tepat waktu" fill="#2b4eff" radius={[0, 3, 3, 0]} barSize={14} label={{ position: "right", fontSize: 10, fill: "#5c5c5c", formatter: (x: any) => `${num(x, 0)}%` }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Jarak rute vs ketepatan waktu" meta="satu titik = satu rute" note="Ukuran titik menunjukkan jumlah pengiriman. Rute jauh cenderung lebih sering telat.">
          <div style={{ height: 340 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 12, left: -6, bottom: 8 }}>
                <CartesianGrid stroke="#ececec" />
                <XAxis type="number" dataKey="jarak_km" name="Jarak" unit=" km" tick={AX} tickLine={false} />
                <YAxis type="number" dataKey="tepat_waktu_pct" name="Tepat waktu" unit="%" tick={AX} tickLine={false} domain={[0, 100]} />
                <ZAxis dataKey="pengiriman" range={[50, 260]} />
                <Tooltip
                  content={({ active, payload }: any) =>
                    active && payload?.length ? (
                      <div className="tt">
                        <div className="t">{payload[0].payload.rute}</div>
                        <div>Jarak: <b>{num(payload[0].payload.jarak_km)} km</b></div>
                        <div>Tepat waktu: <b>{num(payload[0].payload.tepat_waktu_pct, 1)}%</b></div>
                        <div>Pengiriman: <b>{num(payload[0].payload.pengiriman)}</b></div>
                      </div>
                    ) : null
                  }
                />
                <Scatter data={v.sebaran_rute} fill="#2b4eff" fillOpacity={0.75} stroke="#fff" strokeWidth={2} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="Harga BBM rata-rata" meta="USD per liter">
          <div style={{ height: 230 }}>
            <ResponsiveContainer>
              <LineChart data={fuel} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" tick={AX} interval={year === "semua" ? 5 : 1} tickLine={false} axisLine={{ stroke: "#ccc" }} />
                <YAxis tick={AX} tickLine={false} axisLine={false} domain={["auto", "auto"]} tickFormatter={(x) => num(x, 2)} />
                <Tooltip content={<Tip fmt={(x: number) => `USD ${num(x, 3)}/L`} />} />
                <Line dataKey="usd_per_liter" name="Harga BBM" stroke="#e07b39" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Pelanggan dengan pendapatan terbesar" meta="seluruh periode">
          <div style={{ height: 230 }}>
            <ResponsiveContainer>
              <BarChart data={v.pelanggan_teratas} layout="vertical" margin={{ top: 0, right: 60, left: 6, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="nama" tick={{ ...AX, fontSize: 10 }} width={150} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(x: number) => usd(x)} />} cursor={{ fill: "#f2f2f2" }} />
                <Bar dataKey="pendapatan" name="Pendapatan" fill="#1a1a1a" barSize={12} radius={[0, 3, 3, 0]} label={{ position: "right", fontSize: 10, fill: "#5c5c5c", formatter: (x: any) => `${num(x / 1000)}rb` }}>
                  {v.pelanggan_teratas.map((_: any, i: number) => <Cell key={i} fill={i === 0 ? "#2b4eff" : "#1a1a1a"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Tabel data per negara bagian tujuan" meta="tampilan tabel untuk aksesibilitas">
        <div className="tbl-wrap" style={{ maxHeight: 260 }}>
          <table className="tbl">
            <thead><tr><th>Negara bagian</th><th className="num">Pengiriman</th><th className="num">Tepat waktu</th></tr></thead>
            <tbody>
              {v.per_negara_bagian.map((s: any) => (
                <tr key={s.state}><td>{s.state}</td><td className="num">{num(s.pengiriman)}</td><td className="num">{num(s.tepat_waktu_pct, 1)}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
