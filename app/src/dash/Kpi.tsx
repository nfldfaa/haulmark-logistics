/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AX, Badge, Delta, GRID, monthName, num, PageHead, Panel, Tip, useData } from "../lib";

const dec = (k: any) => (k.satuan.includes("USD") ? (k.id === "fuel_km" ? 3 : 2) : k.satuan === "%" || k.satuan === "km/L" ? 1 : 0);

export default function Kpi() {
  const { data } = useData();
  const kpis = data.kpi;
  const [sel, setSel] = useState(kpis[0].id);
  const k = kpis.find((x: any) => x.id === sel);
  const d = dec(k);
  const vals = k.seri.map((s: any) => s.nilai).filter((v: any) => v != null);
  const lo = Math.min(...vals, k.target);
  const hi = Math.max(...vals, k.target);
  const pad = (hi - lo) * 0.15 || 1;
  const ok = kpis.filter((x: any) => x.status === "aman").length;

  return (
    <>
      <PageHead
        kode="02 / KPI Monitoring"
        judul={<>Monitoring <span className="hl">KPI</span></>}
        desc={`Delapan indikator kinerja utama untuk ${monthName(data.meta.bulan_kpi)}. ${ok} dari ${kpis.length} sesuai target. Klik kartu untuk melihat tren bulanannya.`}
      />
      <div className="grid g4">
        {kpis.map((x: any) => {
          const dd = dec(x);
          const prog = x.arah_baik === "naik" ? x.nilai / x.target : x.target / x.nilai;
          return (
            <button
              key={x.id}
              onClick={() => setSel(x.id)}
              className="stat"
              aria-pressed={sel === x.id}
              style={{ textAlign: "left", cursor: "pointer", outline: sel === x.id ? "2px solid var(--blue)" : undefined, outlineOffset: -2 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                <span className="mono muted" style={{ lineHeight: 1.4 }}>{x.nama}</span>
              </div>
              <span className="v">
                {num(x.nilai, dd)}
                <small>{x.satuan}</small>
              </span>
              <div className="meter" aria-hidden>
                <i style={{ width: `${Math.min(100, Math.max(4, prog * 80))}%`, background: x.status === "aman" ? "var(--good)" : x.status === "waspada" ? "var(--warn)" : "var(--bad)" }} />
                <b style={{ left: "80%" }} />
              </div>
              <span className="d">Target {x.arah_baik === "naik" ? "≥" : "≤"} {num(x.target, dd)} {x.satuan}</span>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <Badge status={x.status} />
                <Delta cur={x.nilai} prev={x.sebelumnya} goodUp={x.arah_baik === "naik"} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid g-2-1">
        <Panel title={k.nama} meta={`${k.satuan} per bulan`} note={`${k.deskripsi} ${k.catatan_target}`}>
          <div style={{ height: 300 }}>
            <ResponsiveContainer>
              <AreaChart data={k.seri} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="kg" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#2b4eff" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#2b4eff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" tick={AX} interval={5} tickLine={false} axisLine={{ stroke: "#ccc" }} />
                <YAxis tick={AX} tickLine={false} axisLine={false} domain={[Math.max(0, lo - pad), hi + pad]} tickFormatter={(v) => num(v, d > 1 ? 2 : 0)} width={56} />
                <ReferenceLine y={k.target} stroke="#1a1a1a" strokeDasharray="4 4" label={{ value: `Target ${num(k.target, d)}`, position: "insideTopRight", fill: "#1a1a1a", fontSize: 11 }} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v, d)} ${k.satuan}`} />} />
                <Area dataKey="nilai" name={k.nama} stroke="#2b4eff" strokeWidth={2} fill="url(#kg)" activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Rincian indikator" meta={k.id}>
          <table className="tbl">
            <tbody>
              <tr><td>Bulan ini ({monthName(data.meta.bulan_kpi)})</td><td className="num"><b>{num(k.nilai, d)}</b> {k.satuan}</td></tr>
              <tr><td>Bulan lalu ({monthName(data.meta.bulan_pembanding)})</td><td className="num">{num(k.sebelumnya, d)} {k.satuan}</td></tr>
              <tr><td>Rata-rata tahun berjalan</td><td className="num">{num(k.rata_tahun, d)} {k.satuan}</td></tr>
              <tr><td>Target</td><td className="num">{k.arah_baik === "naik" ? "≥" : "≤"} {num(k.target, d)} {k.satuan}</td></tr>
              <tr><td>Arah yang baik</td><td className="num">{k.arah_baik === "naik" ? "Makin tinggi makin baik" : "Makin rendah makin baik"}</td></tr>
              <tr><td>Status</td><td className="num"><Badge status={k.status} /></td></tr>
              <tr>
                <td>Bulan memenuhi target</td>
                <td className="num">
                  {k.seri.filter((s: any) => (k.arah_baik === "naik" ? s.nilai >= k.target : s.nilai <= k.target)).length} dari {k.seri.length}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="note">Status: sesuai target, mendekati target (selisih ≤ 5%), atau di bawah target.</p>
        </Panel>
      </div>

      <Panel title="Semua KPI dalam satu pandangan" meta="tren 36 bulan, skala masing-masing">
        <div className="grid g4">
          {kpis.map((x: any) => (
            <div key={x.id}>
              <div className="mono muted" style={{ marginBottom: 4 }}>{x.nama}</div>
              <div style={{ height: 60 }}>
                <ResponsiveContainer>
                  <LineChart data={x.seri} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
                    <YAxis hide domain={["auto", "auto"]} />
                    <ReferenceLine y={x.target} stroke="#bbb" strokeDasharray="3 3" />
                    <Tooltip content={<Tip fmt={(v: number) => `${num(v, dec(x))} ${x.satuan}`} />} />
                    <Line dataKey="nilai" name={x.nama} stroke={x.status === "kritis" ? "#d7263d" : "#2b4eff"} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}
