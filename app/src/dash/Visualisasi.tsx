/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import {
  ChartBarIcon, ClockIcon, GasPumpIcon, GraphIcon, MapPinIcon, PackageIcon, PathIcon, ThermometerIcon, UsersIcon,
} from "@phosphor-icons/react";
import { Legend, num, PageHead, Panel, Seg, Tip, usd, useChart, useData } from "../lib";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export default function Visualisasi() {
  const { data } = useData();
  const c = useChart();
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
  const tint = (val: number) => {
    const t = hi === lo ? 0.5 : (val - lo) / (hi - lo);
    return { t, bg: `color-mix(in oklab, var(--accent) ${Math.round(8 + t * 92)}%, var(--surface-2))` };
  };

  return (
    <>
      <PageHead
        icon={<ChartBarIcon size={14} weight="fill" />}
        kicker="Data Visualization"
        judul="Visualisasi data"
        desc="Pola pendapatan, keterlambatan, rute, dan biaya. Arahkan kursor ke grafik untuk melihat angkanya."
        right={<Seg label="Filter tahun" value={year} onChange={setYear} options={[{ value: "semua", label: "Semua tahun" }, ...years.map((y) => ({ value: y, label: y }))]} />}
      />

      <Panel title="Pendapatan per jenis muatan" sub="USD per bulan, bertumpuk" icon={<PackageIcon size={18} />} right={<Legend items={types.map((t, i) => ({ label: t, color: c.series[i % 3] }))} />}>
        <div className="chart" style={{ minHeight: 290 }}>
          <ResponsiveContainer>
            <BarChart data={rev} margin={{ top: 6, right: 4, left: 4, bottom: 0 }} barCategoryGap={year === "semua" ? 2 : 8}>
              <CartesianGrid {...c.GRID} />
              <XAxis dataKey="label" tick={c.AX} interval={year === "semua" ? 5 : 0} tickLine={false} axisLine={c.axisLine} />
              <YAxis tick={c.AX} tickLine={false} axisLine={false} tickFormatter={(x) => `${num(x / 1000)}rb`} />
              <Tooltip content={<Tip fmt={(x: number) => usd(x)} />} cursor={{ fill: c.cursor }} />
              {types.map((t, i) => (
                <Bar key={t} dataKey={t} name={t} stackId="a" fill={c.series[i % 3]} stroke={c.surface} strokeWidth={1} radius={0} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid g-2-1">
        <Panel title="Peta panas keterlambatan" sub="% pengiriman telat per hari keberangkatan × bulan" icon={<ThermometerIcon size={18} />} note="Makin pekat makin sering telat. Pola ini juga dipakai sebagai fitur model prediksi.">
          <div style={{ overflowX: "auto" }}>
            <div className="heat" role="table" aria-label="Persentase keterlambatan per hari dan bulan" style={{ minWidth: 520 }}>
              <div />
              {MONTHS.map((m) => <div key={m} className="h">{m}</div>)}
              {DAYS.map((d) => (
                <div key={d} style={{ display: "contents" }}>
                  <div className="h">{d}</div>
                  {MONTHS.map((m) => {
                    const val = cell(d, m)?.telat_pct ?? 0;
                    const { t, bg } = tint(val);
                    return (
                      <div key={m} className="c" title={`${d}, ${m}: ${num(val, 1)}% telat`} style={{ background: bg, color: t > 0.55 ? "#fff" : "var(--text)" }}>
                        {num(val, 0)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, fontSize: 12, color: "var(--text-3)" }}>
            <span>{num(lo, 0)}%</span>
            <span style={{ flex: "0 0 160px", height: 8, borderRadius: 999, background: `linear-gradient(90deg, ${tint(lo).bg}, ${tint(hi).bg})` }} />
            <span>{num(hi, 0)}%</span>
          </div>
        </Panel>
        <Panel title="Porsi jenis muatan" sub="Berdasarkan jumlah muatan" icon={<PackageIcon size={18} />}>
          <div style={{ display: "grid", gap: 14 }}>
            {v.porsi_jenis_muatan.map((p: any) => {
              const i = types.indexOf(p.jenis);
              const pct = (p.muatan / shareTotal) * 100;
              return (
                <div key={p.jenis}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
                    <span>{p.label}</span>
                    <b>{num(pct, 1)}%</b>
                  </div>
                  <div className="meter" style={{ marginTop: 6 }}><i style={{ width: `${pct}%`, background: c.series[(i < 0 ? 0 : i) % 3] }} /></div>
                  <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>{num(p.muatan)} muatan</div>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, margin: "22px 0 6px", display: "flex", alignItems: "center", gap: 6 }}>
            <ClockIcon size={16} /> Lama keterlambatan
          </div>
          <div className="chart" style={{ minHeight: 150 }}>
            <ResponsiveContainer>
              <BarChart data={v.distribusi_telat} margin={{ top: 4, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="rentang" tick={{ ...c.AX, fontSize: 9.5 }} tickLine={false} interval={0} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(x: number) => `${num(x)} pengiriman`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="jumlah" name="Pengiriman telat" fill={c.s2} radius={0} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="10 rute dengan ketepatan terendah" sub="% pengiriman tepat waktu" icon={<PathIcon size={18} />}>
          <div className="chart" style={{ minHeight: 350 }}>
            <ResponsiveContainer>
              <BarChart data={v.rute_terburuk} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={c.grid} horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={c.AX} tickLine={false} axisLine={c.axisLine} unit="%" />
                <YAxis type="category" dataKey="rute" tick={{ ...c.AX, fontSize: 11 }} width={180} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(x: number) => `${num(x, 1)}%`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="tepat_waktu_pct" name="Tepat waktu" fill={c.accent} radius={0} barSize={14} label={{ position: "right", fontSize: 11, fill: c.text2, formatter: (x: any) => `${num(x, 0)}%` }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Jarak rute vs ketepatan waktu" sub="Satu titik = satu rute, ukuran = jumlah pengiriman" icon={<GraphIcon size={18} />} note="Rute yang lebih jauh cenderung lebih sering telat.">
          <div className="chart" style={{ minHeight: 330 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 12, left: -6, bottom: 8 }}>
                <CartesianGrid stroke={c.grid} />
                <XAxis type="number" dataKey="jarak_km" name="Jarak" unit=" km" tick={c.AX} tickLine={false} axisLine={c.axisLine} />
                <YAxis type="number" dataKey="tepat_waktu_pct" name="Tepat waktu" unit="%" tick={c.AX} tickLine={false} axisLine={false} domain={[0, 100]} />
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
                <Scatter data={v.sebaran_rute} fill={c.accent} fillOpacity={0.75} stroke={c.surface} strokeWidth={2} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="Harga BBM rata-rata" sub="USD per liter" icon={<GasPumpIcon size={18} />}>
          <div className="chart" style={{ minHeight: 240 }}>
            <ResponsiveContainer>
              <LineChart data={fuel} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="label" tick={c.AX} interval={year === "semua" ? 5 : 1} tickLine={false} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={["auto", "auto"]} tickFormatter={(x) => num(x, 2)} />
                <Tooltip content={<Tip fmt={(x: number) => `USD ${num(x, 3)}/L`} />} />
                <Line dataKey="usd_per_liter" name="Harga BBM" stroke={c.s2} strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Pelanggan dengan pendapatan terbesar" sub="Seluruh periode" icon={<UsersIcon size={18} />}>
          <div className="chart" style={{ minHeight: 240 }}>
            <ResponsiveContainer>
              <BarChart data={v.pelanggan_teratas} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="nama" tick={{ ...c.AX, fontSize: 11 }} width={120} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(x: number) => usd(x)} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="pendapatan" name="Pendapatan" barSize={14} radius={0} label={{ position: "right", fontSize: 11, fill: c.text2, formatter: (x: any) => `${num(x / 1000)}rb` }}>
                  {v.pelanggan_teratas.map((_: any, i: number) => <Cell key={i} fill={i === 0 ? c.accent : c.muted} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Pengiriman per negara bagian tujuan" sub="Tampilan tabel" icon={<MapPinIcon size={18} />}>
        <div className="tbl-wrap" style={{ maxHeight: 280 }}>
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
