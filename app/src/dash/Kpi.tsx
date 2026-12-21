/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ChartLineUpIcon, ClockIcon, CurrencyDollarIcon, GasPumpIcon, GaugeIcon, ListChecksIcon, PercentIcon, ShieldCheckIcon, TimerIcon, TruckIcon,
} from "@phosphor-icons/react";
import { Badge, Delta, monthName, num, PageHead, Panel, Seg, Tip, useChart, useData } from "../lib";

const dec = (k: any) => (k.satuan.includes("USD") ? (k.id === "fuel_km" ? 3 : 2) : k.satuan === "%" || k.satuan === "km/L" ? 1 : 0);
const ICONS: Record<string, any> = {
  otd: ClockIcon, rev_km: CurrencyDollarIcon, fuel_km: GasPumpIcon, kml: GaugeIcon, det: TimerIcon, util: TruckIcon, safety: ShieldCheckIcon, margin: PercentIcon,
};

export default function Kpi() {
  const { data } = useData();
  const c = useChart();
  const kpis = data.kpi;
  const [sel, setSel] = useState(kpis[0].id);
  const [filter, setFilter] = useState<"semua" | "aman" | "perhatian">("semua");
  const k = kpis.find((x: any) => x.id === sel);
  const d = dec(k);
  const vals = k.seri.map((s: any) => s.nilai).filter((v: any) => v != null);
  const lo = Math.min(...vals, k.target);
  const hi = Math.max(...vals, k.target);
  const pad = (hi - lo) * 0.15 || 1;
  const ok = kpis.filter((x: any) => x.status === "aman").length;
  const shown = kpis.filter((x: any) => filter === "semua" || (filter === "aman" ? x.status === "aman" : x.status !== "aman"));
  const met = k.seri.filter((s: any) => (k.arah_baik === "naik" ? s.nilai >= k.target : s.nilai <= k.target)).length;
  const Icon = ICONS[k.id] ?? GaugeIcon;

  return (
    <>
      <PageHead
        icon={<GaugeIcon size={14} weight="fill" />}
        kicker="KPI Monitoring"
        judul="Monitoring KPI"
        desc={`Delapan indikator kinerja untuk ${monthName(data.meta.bulan_kpi)}. ${ok} dari ${kpis.length} sesuai target. Pilih kartu untuk melihat tren bulanannya.`}
        right={
          <Seg
            label="Filter status KPI"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "semua", label: `Semua (${kpis.length})` },
              { value: "aman", label: `Sesuai target (${ok})` },
              { value: "perhatian", label: `Perlu perhatian (${kpis.length - ok})` },
            ]}
          />
        }
      />
      <div className="grid g4">
        {shown.map((x: any) => {
          const dd = dec(x);
          const prog = x.arah_baik === "naik" ? x.nilai / x.target : x.target / x.nilai;
          const I = ICONS[x.id] ?? GaugeIcon;
          return (
            <button key={x.id} onClick={() => setSel(x.id)} className="stat" aria-pressed={sel === x.id}>
              <div className="top">
                <span className="lbl">{x.nama}</span>
                <span className="ic"><I size={18} weight="bold" /></span>
              </div>
              <span className="v">
                {num(x.nilai, dd)}
                <small>{x.satuan}</small>
              </span>
              <div className="meter" aria-hidden title="Garis hitam = target">
                <i style={{ width: `${Math.min(100, Math.max(4, prog * 80))}%`, background: x.status === "aman" ? "var(--good)" : x.status === "waspada" ? "var(--warn)" : "var(--bad)" }} />
                <b style={{ left: "80%" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Badge status={x.status} />
                <span className="d">Target {x.arah_baik === "naik" ? "≥" : "≤"} {num(x.target, dd)}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid g-2-1">
        <Panel title={k.nama} sub={`${k.satuan} per bulan · ${k.deskripsi}`} icon={<Icon size={18} />} note={k.catatan_target}>
          <div className="chart" style={{ minHeight: 310 }}>
            <ResponsiveContainer>
              <AreaChart data={k.seri} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="kg" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={c.accent} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={c.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="label" tick={c.AX} interval={5} tickLine={false} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={[Math.max(0, lo - pad), hi + pad]} tickFormatter={(v) => num(v, d > 1 ? 2 : 0)} width={56} />
                <ReferenceLine y={k.target} stroke={c.ref} strokeDasharray="4 4" label={{ value: `Target ${num(k.target, d)}`, position: "insideTopRight", fill: c.text2, fontSize: 11 }} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v, d)} ${k.satuan}`} />} />
                <Area dataKey="nilai" name={k.nama} stroke={c.accent} strokeWidth={2} fill="url(#kg)" activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Rincian indikator" sub="Perbandingan dan pencapaian" icon={<ListChecksIcon size={18} />}>
          <table className="tbl plain">
            <tbody>
              <tr><td>Bulan ini ({monthName(data.meta.bulan_kpi)})</td><td className="num"><b>{num(k.nilai, d)}</b> {k.satuan}</td></tr>
              <tr><td>Bulan lalu</td><td className="num">{num(k.sebelumnya, d)} {k.satuan}</td></tr>
              <tr><td>Perubahan</td><td className="num"><Delta cur={k.nilai} prev={k.sebelumnya} goodUp={k.arah_baik === "naik"} suffix="" /></td></tr>
              <tr><td>Rata-rata tahun berjalan</td><td className="num">{num(k.rata_tahun, d)} {k.satuan}</td></tr>
              <tr><td>Target</td><td className="num">{k.arah_baik === "naik" ? "≥" : "≤"} {num(k.target, d)} {k.satuan}</td></tr>
              <tr><td>Arah yang baik</td><td className="num">{k.arah_baik === "naik" ? "Makin tinggi" : "Makin rendah"}</td></tr>
              <tr><td>Bulan memenuhi target</td><td className="num">{met} dari {k.seri.length}</td></tr>
              <tr><td>Status</td><td className="num"><Badge status={k.status} /></td></tr>
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel title="Semua KPI sekilas" sub="Tren 36 bulan, skala masing-masing. Garis putus-putus = target." icon={<ChartLineUpIcon size={18} />}>
        <div className="grid g4">
          {kpis.map((x: any) => (
            <button key={x.id} onClick={() => setSel(x.id)} style={{ textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, fontWeight: 500, color: "var(--text-2)" }}>
                <span>{x.nama}</span>
              </div>
              <div style={{ height: 64 }}>
                <ResponsiveContainer>
                  <LineChart data={x.seri} margin={{ top: 6, right: 2, left: 2, bottom: 2 }}>
                    <YAxis hide domain={["auto", "auto"]} />
                    <ReferenceLine y={x.target} stroke={c.muted} strokeDasharray="3 3" />
                    <Tooltip content={<Tip fmt={(v: number) => `${num(v, dec(x))} ${x.satuan}`} />} />
                    <Line dataKey="nilai" name={x.nama} stroke={x.status === "kritis" ? c.bad : c.accent} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </button>
          ))}
        </div>
      </Panel>
    </>
  );
}
