/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import {
  ChartBarIcon, ClockIcon, GasPumpIcon, GraphIcon, MapPinIcon, PackageIcon, PathIcon, ThermometerIcon, UsersIcon,
} from "@phosphor-icons/react";
import { Legend, num, PageHead, Panel, Seg, Tip, usd, useChart, useData } from "../lib";
import { DataTable, uniq } from "../table";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTH_FULL: Record<string, string> = { Jan: "Januari", Feb: "Februari", Mar: "Maret", Apr: "April", Mei: "Mei", Jun: "Juni", Jul: "Juli", Agu: "Agustus", Sep: "September", Okt: "Oktober", Nov: "November", Des: "Desember" };
const DAY_FULL: Record<string, string> = { Sen: "Senin", Sel: "Selasa", Rab: "Rabu", Kam: "Kamis", Jum: "Jumat", Sab: "Sabtu", Min: "Minggu" };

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
  const otdAll = data.overview.total.tepat_waktu_pct;
  const shareTotal = v.porsi_jenis_muatan.reduce((a: number, b: any) => a + b.muatan, 0);
  const [hov, setHov] = useState<{ d: string; m: string; v: number } | null>(null);
  const avg = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / (xs.length || 1);
  const dayAvg = Object.fromEntries(DAYS.map((d) => [d, avg(heat.filter((h: any) => h.hari === d).map((h: any) => h.telat_pct))])) as Record<string, number>;
  const monAvg = Object.fromEntries(MONTHS.map((m) => [m, avg(heat.filter((h: any) => h.bulan === m).map((h: any) => h.telat_pct))])) as Record<string, number>;
  const allAvg = avg(hv);
  const worst = heat.reduce((x: any, y: any) => (y.telat_pct > x.telat_pct ? y : x));
  const best = heat.reduce((x: any, y: any) => (y.telat_pct < x.telat_pct ? y : x));
  const worstDay = DAYS.reduce((x, y) => (dayAvg[y] > dayAvg[x] ? y : x));
  const worstMon = MONTHS.reduce((x, y) => (monAvg[y] > monAvg[x] ? y : x));
  const bestDay = DAYS.reduce((x, y) => (dayAvg[y] < dayAvg[x] ? y : x));
  const bestMon = MONTHS.reduce((x, y) => (monAvg[y] < monAvg[x] ? y : x));
  const [heatView, setHeatView] = useState<"ringkas" | "detail">("ringkas");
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

      <Panel title="Pendapatan per jenis muatan" sub="Dolar AS ($) per bulan, bertumpuk" icon={<PackageIcon size={18} />} right={<Legend items={types.map((t, i) => ({ label: t, color: c.series[i % 3] }))} />}>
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
        <Panel
          title="Kapan pengiriman paling sering telat?"
          sub="% pengiriman yang tiba melewati jadwal"
          icon={<ThermometerIcon size={18} />}
          right={<Seg label="Tampilan" value={heatView} onChange={setHeatView} options={[{ value: "ringkas", label: "Ringkas" }, { value: "detail", label: "Hari × bulan" }]} />}
        >
          <p className="insight">
            Paling sering telat pada hari <b>{DAY_FULL[worstDay]}</b> ({num(dayAvg[worstDay], 0)}%) dan bulan <b>{MONTH_FULL[worstMon]}</b> ({num(monAvg[worstMon], 0)}%). Rata-rata armada {num(allAvg, 0)}%.
          </p>
          {heatView === "ringkas" ? (
            <div className="when">
              <WhenChart title="Per hari berangkat" rows={DAYS.map((d) => ({ k: d, label: DAY_FULL[d], v: dayAvg[d] }))} avg={allAvg} />
              <WhenChart title="Per bulan" rows={MONTHS.map((m) => ({ k: m, label: MONTH_FULL[m], v: monAvg[m] }))} avg={allAvg} />
              <WhenLegend />
            </div>
          ) : (
            <>
              <div style={{ overflowX: "auto" }}>
                <div className="heat" role="table" aria-label="Persentase keterlambatan per hari dan bulan" style={{ minWidth: 600 }} onMouseLeave={() => setHov(null)}>
                  <div className="h corner" />
                  {MONTHS.map((m) => <div key={m} className={`h ${hov?.m === m ? "on" : ""}`}>{m}</div>)}
                  {DAYS.map((d) => (
                    <div key={d} style={{ display: "contents" }}>
                      <div className={`h ${hov?.d === d ? "on" : ""}`}>{d}</div>
                      {MONTHS.map((m) => {
                        const val = cell(d, m)?.telat_pct ?? 0;
                        const { t, bg } = tint(val);
                        return (
                          <div key={m} className={`c ${hov?.d === d && hov?.m === m ? "sel" : ""}`} onMouseEnter={() => setHov({ d, m, v: val })} onFocus={() => setHov({ d, m, v: val })} tabIndex={0} aria-label={`${DAY_FULL[d]}, ${MONTH_FULL[m]}: ${num(val, 1)}% telat`} style={{ background: bg, color: t > 0.55 ? "#fff" : "var(--text)" }}>
                            {num(val, 0)}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <div className="heat-foot">
                <div className="heat-scale">
                  <span>{num(lo, 0)}%</span>
                  <i style={{ background: `linear-gradient(90deg, ${tint(lo).bg}, ${tint(hi).bg})` }} />
                  <span>{num(hi, 0)}%</span>
                </div>
                <div className="heat-read" aria-live="polite">
                  {hov ? <>{DAY_FULL[hov.d]}, {MONTH_FULL[hov.m]}: <b>{num(hov.v, 1)}%</b> telat</> : "Baris = hari berangkat, kolom = bulan. Makin pekat, makin sering telat."}
                </div>
              </div>
            </>
          )}
          <div className="heat-facts">
            <div><span>Kombinasi terburuk</span><b>{DAY_FULL[worst.hari]}, {worst.bulan}</b><em>{num(worst.telat_pct, 1)}% telat</em></div>
            <div><span>Kombinasi terbaik</span><b>{DAY_FULL[best.hari]}, {best.bulan}</b><em>{num(best.telat_pct, 1)}% telat</em></div>
            <div><span>Hari terbaik</span><b>{DAY_FULL[bestDay]}</b><em>rata-rata {num(dayAvg[bestDay], 1)}%</em></div>
            <div><span>Bulan terbaik</span><b>{MONTH_FULL[bestMon]}</b><em>rata-rata {num(monAvg[bestMon], 1)}%</em></div>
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
              <BarChart data={v.distribusi_telat} margin={{ top: 4, right: 0, left: -12, bottom: 0 }}>
                <XAxis dataKey="rentang" tick={{ ...c.AX, fontSize: 9.5 }} tickLine={false} interval={0} axisLine={c.axisLine} tickFormatter={shortRange} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} tickFormatter={(x: number) => num(x)} />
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
                <XAxis type="number" dataKey="jarak_km" name="Jarak" tick={c.AX} tickFormatter={(x: number) => `${num(x)} km`} tickLine={false} axisLine={c.axisLine} />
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
        <Panel title="Harga BBM rata-rata" sub="Dolar AS ($) per liter" icon={<GasPumpIcon size={18} />}>
          <div className="chart" style={{ minHeight: 240 }}>
            <ResponsiveContainer>
              <LineChart data={fuel} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="label" tick={c.AX} interval={year === "semua" ? 5 : 1} tickLine={false} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={[(m: number) => Math.floor(m * 10) / 10, (m: number) => Math.ceil(m * 10) / 10]} tickCount={5} allowDecimals tickFormatter={(x) => num(x, 2)} />
                <Tooltip content={<Tip fmt={(x: number) => `$${num(x, 3)}/L`} />} />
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

      <Panel title="Pengiriman per negara bagian tujuan" sub="Garis tegak pada bilah = rata-rata ketepatan armada" icon={<MapPinIcon size={18} />}>
        <DataTable
          rows={v.per_negara_bagian}
          rowKey={(r: any) => r.state}
          search={(r: any) => `${r.state} ${r.nama} ${r.kota_utama} ${r.wilayah}`}
          searchLabel="Cari negara bagian atau kota"
          wideSearch
          pageSize={10}
          maxHeight="none"
          filters={[
            { label: "Wilayah", options: uniq(v.per_negara_bagian, (r: any) => r.wilayah), test: (r: any, val) => r.wilayah === val },
            { label: "Ketepatan", options: [{ value: "atas", label: "≥ rata-rata armada" }, { value: "bawah", label: "< rata-rata armada" }], test: (r: any, val) => (val === "atas" ? r.tepat_waktu_pct >= otdAll : r.tepat_waktu_pct < otdAll) },
            { label: "Volume", options: [{ value: "besar", label: "Besar (≥ 10%)" }, { value: "sedang", label: "Sedang (5–10%)" }, { value: "kecil", label: "Kecil (< 5%)" }], test: (r: any, val) => (val === "besar" ? r.porsi_pct >= 10 : val === "sedang" ? r.porsi_pct >= 5 && r.porsi_pct < 10 : r.porsi_pct < 5) },
          ]}
          cols={[
            { key: "state", label: "Negara bagian", sort: (r: any) => r.nama, render: (r: any) => <div className="cell2"><b>{r.nama}</b><span>{r.state} · {r.kota_utama}{r.kota > 1 ? ` +${r.kota - 1} kota` : ""}</span></div> },
            { key: "wilayah", label: "Wilayah", sort: (r: any) => r.wilayah },
            { key: "pengiriman", label: "Pengiriman", num: true, sort: (r: any) => r.pengiriman, render: (r: any) => <div className="cell2 r"><b>{num(r.pengiriman)}</b><span>{num(r.porsi_pct, 1)}% dari total</span></div> },
            { key: "otd", label: "Tepat waktu", sort: (r: any) => r.tepat_waktu_pct, width: 190, render: (r: any) => (
              <div className="bar-cell">
                <div className="meter"><i style={{ width: `${r.tepat_waktu_pct}%`, background: r.tepat_waktu_pct >= otdAll ? "var(--good)" : "var(--bad)" }} /><b style={{ left: `${otdAll}%` }} /></div>
                <span>{num(r.tepat_waktu_pct, 1)}%</span>
              </div>
            ) },
            { key: "telat", label: "Median telat", num: true, sort: (r: any) => r.telat_median_menit ?? 0, render: (r: any) => (r.telat_median_menit != null ? `${num(r.telat_median_menit / 60, 1)} jam` : "-") },
            { key: "jarak", label: "Jarak rata-rata", num: true, sort: (r: any) => r.jarak_km, render: (r: any) => `${num(r.jarak_km)} km` },
            { key: "rev", label: "Pendapatan", num: true, sort: (r: any) => r.pendapatan, render: (r: any) => usd(r.pendapatan) },
          ]}
        />
      </Panel>
    </>
  );
}

function WhenChart({ title, rows, avg }: { title: string; rows: { k: string; label: string; v: number }[]; avg: number }) {
  const c = useChart();
  const max = Math.max(...rows.map((r) => r.v));
  // sumbu Y dengan langkah rapi supaya angka tidak bertumpuk
  const step = max > 45 ? 20 : 15;
  const top = Math.ceil((max + 6) / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const tone = (v: number) => (v === max ? c.bad : v > avg ? c.s2 : c.muted);
  return (
    <div className="when-c">
      <div className="mini-h" style={{ marginTop: 0 }}>{title}</div>
      <div className="chart" style={{ minHeight: 220 }}>
        <ResponsiveContainer>
          <BarChart data={rows} margin={{ top: 22, right: 4, left: -22, bottom: 0 }} barCategoryGap="18%">
            <CartesianGrid {...c.GRID} />
            <XAxis dataKey="k" tick={c.AX} tickLine={false} axisLine={c.axisLine} interval={0} />
            <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={[0, top]} ticks={ticks} unit="%" />
            <ReferenceLine y={avg} stroke={c.ref} strokeDasharray="4 4" />
            <Tooltip cursor={{ fill: c.cursor }} content={<Tip fmt={(x: number) => `${num(x, 1)}%`} lbl={(p: any) => p?.label} />} />
            <Bar dataKey="v" name="Telat" radius={0}>
              {rows.map((r) => <Cell key={r.k} fill={tone(r.v)} />)}
              <LabelList dataKey="v" position="top" formatter={(x: any) => `${num(x, 0)}`} style={{ fontSize: 10, fill: c.text2, fontFamily: "JetBrains Mono, monospace" }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* Label rentang dipendekkan supaya tidak bertabrakan di panel sempit; teks lengkap ada di tooltip */
const shortRange = (t: string) => t.replace(/\s?mnt/g, "m").replace(/\s?jam/g, "j");

function WhenLegend() {
  const c = useChart();
  return (
    <div className="when-legend" aria-hidden>
      <span><i style={{ background: c.bad }} />Paling sering telat</span>
      <span><i style={{ background: c.s2 }} />Di atas rata-rata</span>
      <span><i style={{ background: c.muted }} />Di bawah rata-rata</span>
      <span><i className="dash" style={{ borderColor: c.ref }} />Rata-rata armada</span>
    </div>
  );
}
