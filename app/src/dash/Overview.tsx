/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowRightIcon, BrainIcon, ChartLineUpIcon, ClockIcon, CurrencyDollarIcon, GasPumpIcon, GaugeIcon, LightbulbIcon, PackageIcon,
  RoadHorizonIcon, SquaresFourIcon, TableIcon, TrendUpIcon,
} from "@phosphor-icons/react";
import { Badge, compact, Delta, kdec, monthName, num, PageHead, Panel, Stat, STATUS_OPTS, Tip, usd, useChart, useData } from "../lib";
import { DataTable, uniq } from "../table";

const CAT_ICON: Record<string, any> = {
  "Jadwal & rute": ClockIcon, "Armada & BBM": GasPumpIcon, "Harga & margin": CurrencyDollarIcon, Kapasitas: TrendUpIcon,
};

/* Judul singkat 1 baris (objeknya) dan deskripsi 2 baris (tindakan + dampak) untuk daftar ringkas */
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function recTitle(r: any): string {
  if (String(r.target).includes(",")) return `${(r.target as string).split(",").length} sopir paling sering telat`;
  if (/^[A-Z][a-z]{2} \d{2}$/.test(r.target)) return `Puncak permintaan ${r.target}`;
  return r.target;
}
function recAction(r: any): string {
  if (String(r.target).includes(",")) return "Beri pendampingan";
  return String(r.judul)
    .replace(new RegExp(esc(r.target), "i"), "")
    .replace(/\s+(pada jadwal rute|rute|untuk puncak|di|truk)\s*$/i, "")
    .trim();
}

export default function Overview() {
  const { data } = useData();
  const c = useChart();
  const o = data.overview;
  const cur = o.bulan_ini;
  const prev = o.bulan_lalu;
  const trend = o.tren_bulanan;
  const recs = data.rekomendasi.slice(0, 3);
  const otdKpi = data.kpi.find((k: any) => k.id === "otd");
  const model = data.analisis.prediksi_telat;
  const fc = data.analisis.peramalan.prediksi[0];
  const ok = data.kpi.filter((k: any) => k.status === "aman").length;
  const seg = data.analisis.segmentasi_rute;
  const rawan = seg.klaster.find((k: any) => /rawan/i.test(k.nama));
  const signals = [
    { t: "Prediksi keterlambatan", s: `Akurasi ${num(model.metrik.akurasi, 1)}%, lebih baik dari tebakan dasar ${num(model.metrik.akurasi_baseline, 1)}%`, k: num(model.metrik.auc, 2), u: "AUC" },
    { t: `Ramalan muatan ${fc.label}`, s: `Rentang ${num(fc.bawah)}–${num(fc.atas)}, rata-rata meleset ${num(data.analisis.peramalan.mape_uji_pct, 1)}%`, k: num(fc.prediksi), u: "muatan" },
    { t: "Truk boros BBM", s: "Efisiensinya jauh di bawah median armada", k: String(data.analisis.anomali_bbm.jumlah_anomali), u: "truk" },
    { t: "Rute rawan terlambat", s: rawan ? `Ketepatan rata-rata ${num(rawan.tepat_waktu_pct, 0)}% dari ${seg.klaster.length} kelompok rute` : `${seg.klaster.length} kelompok rute`, k: String(rawan?.jumlah_rute ?? seg.rute.filter((r: any) => r.klaster === rawan?.nama).length), u: "rute" },
  ];

  return (
    <>
      <PageHead
        icon={<SquaresFourIcon size={14} weight="fill" />}
        kicker="Dashboard Overview"
        judul="Ringkasan operasi"
        desc={`Kondisi armada ${monthName(cur.bulan)} dibanding ${monthName(prev.bulan)}, tren tiga tahun, dan tindakan yang paling mendesak.`}
        right={
          <Link to="/dashboard/rekomendasi" className="btn-p">
            <LightbulbIcon size={16} weight="fill" /> Lihat rekomendasi
          </Link>
        }
      />

      <div className="grid g4">
        <Stat hero label="Ketepatan waktu" value={num(cur.tepat_waktu_pct, 1)} unit="%" icon={<ClockIcon size={18} weight="bold" />}>
          <span className="d">target {otdKpi?.target}% · bulan lalu {num(prev.tepat_waktu_pct, 1)}%</span>
        </Stat>
        <Stat label="Muatan dikirim" value={num(cur.muatan)} icon={<PackageIcon size={18} weight="bold" />}>
          <Delta cur={cur.muatan} prev={prev.muatan} />
        </Stat>
        <Stat label="Pendapatan" value={`$${compact(cur.pendapatan)}`} icon={<CurrencyDollarIcon size={18} weight="bold" />}>
          <Delta cur={cur.pendapatan} prev={prev.pendapatan} />
        </Stat>
        <Stat label="Jarak tempuh" value={compact(cur.km)} unit="km" icon={<RoadHorizonIcon size={18} weight="bold" />}>
          <span className="d">{num(cur.truk_aktif)} truk · {num(cur.sopir_aktif)} sopir aktif</span>
        </Stat>
      </div>

      <div className="grid g-2-1">
        <Panel title="Volume muatan per bulan" sub={`${trend[0].label} – ${trend[trend.length - 1].label}`} icon={<ChartLineUpIcon size={18} />}>
          <div className="chart" style={{ minHeight: 260 }}>
            <ResponsiveContainer>
              <BarChart data={trend} margin={{ top: 6, right: 4, left: -14, bottom: 0 }} barCategoryGap={2}>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="label" tick={c.AX} interval={5} tickLine={false} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v)} muatan`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="muatan" name="Muatan" fill={c.accent} radius={0} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Butuh perhatian" sub="Rekomendasi prioritas tertinggi" icon={<LightbulbIcon size={18} />}>
          <div className="list fill">
            {recs.map((r: any) => {
              const I = CAT_ICON[r.kategori] ?? LightbulbIcon;
              return (
                <Link key={r.id} to="/dashboard/rekomendasi" className="list-item" style={{ textDecoration: "none", color: "inherit" }}>
                  <span className="ic"><I size={16} weight="bold" /></span>
                  <span>
                    <div className="t" title={r.judul}>{recTitle(r)}</div>
                    <div className="s">{recAction(r)}. {r.dampak}.</div>
                  </span>
                  <Badge status={r.prioritas === "Tinggi" ? "kritis" : "waspada"} icon={false}>{r.prioritas}</Badge>
                </Link>
              );
            })}
          </div>
          <Link to="/dashboard/rekomendasi" className="link" style={{ marginTop: 10 }}>
            Semua {data.rekomendasi.length} rekomendasi <ArrowRightIcon size={14} weight="bold" />
          </Link>
        </Panel>
      </div>

      <div className="grid g-2-1">
        <Panel title="Ketepatan waktu per bulan" sub="Persentase pengiriman yang tiba sesuai jadwal" icon={<ClockIcon size={18} />} note={`Garis putus-putus adalah target ${otdKpi?.target ?? 90}%.`}>
          <div className="chart" style={{ minHeight: 230 }}>
            <ResponsiveContainer>
              <AreaChart data={trend} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="otdg" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={c.accent} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={c.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="label" tick={c.AX} interval={5} tickLine={false} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
                <ReferenceLine y={otdKpi?.target ?? 90} stroke={c.ref} strokeDasharray="4 4" />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v, 1)}%`} />} />
                <Area dataKey="tepat_waktu_pct" name="Tepat waktu" stroke={c.accent} strokeWidth={2} fill="url(#otdg)" activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Sinyal kecerdasan" sub="Ringkasan hasil model" icon={<BrainIcon size={18} />}>
          <div className="list fill">
            {signals.map((x) => (
              <Link key={x.t} to="/dashboard/analisis" className="list-item" style={{ textDecoration: "none", color: "inherit" }}>
                <span>
                  <div className="t">{x.t}</div>
                  <div className="s">{x.s}</div>
                </span>
                <span className="k">{x.k}<small>{x.u}</small></span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="Status KPI bulan ini" sub={`${ok} dari ${data.kpi.length} indikator sesuai target`} icon={<GaugeIcon size={18} />} right={<Link to="/dashboard/kpi" className="link">Detail <ArrowRightIcon size={14} weight="bold" /></Link>}>
          <DataTable
            rows={data.kpi}
            rowKey={(k: any) => k.id}
            search={(k: any) => k.nama}
            searchLabel="Cari indikator"
            filters={[
              { label: "Status", options: STATUS_OPTS, test: (k: any, v) => k.status === v },
              { label: "Arah baik", options: [{ value: "naik", label: "Makin tinggi" }, { value: "turun", label: "Makin rendah" }], test: (k: any, v) => k.arah_baik === v },
            ]}
            maxHeight="none"
            cols={[
              { key: "nama", label: "Indikator", sort: (k: any) => k.nama },
              { key: "nilai", label: "Nilai", num: true, render: (k: any) => <><b>{num(k.nilai, kdec(k))}</b> <span className="muted" style={{ fontSize: 12 }}>{k.satuan}</span></> },
              { key: "target", label: "Target", num: true, render: (k: any) => num(k.target, kdec(k)) },
              { key: "status", label: "Status", sort: (k: any) => k.status, render: (k: any) => <Badge status={k.status} /> },
            ]}
          />
        </Panel>
        <Panel title="Perbandingan per tahun" sub="Seluruh periode data" icon={<TableIcon size={18} />}>
          <DataTable
            rows={o.per_tahun}
            rowKey={(y: any) => y.tahun}
            search={(y: any) => String(y.tahun)}
            searchLabel="Cari tahun"
            filters={[{ label: "Tahun", options: uniq(o.per_tahun, (y: any) => String(y.tahun)), test: (y: any, v) => String(y.tahun) === v }, { label: "Ketepatan", options: [{ value: "naik", label: "Di atas rata-rata" }, { value: "turun", label: "Di bawah rata-rata" }], test: (y: any, v) => (v === "naik" ? y.tepat_waktu_pct >= o.total.tepat_waktu_pct : y.tepat_waktu_pct < o.total.tepat_waktu_pct) }]}
            maxHeight="none"
            cols={[
              { key: "tahun", label: "Tahun", sort: (y: any) => y.tahun, render: (y: any) => <b>{y.tahun}</b> },
              { key: "muatan", label: "Muatan", num: true, sort: (y: any) => y.muatan, render: (y: any) => num(y.muatan) },
              { key: "pendapatan", label: "Pendapatan", num: true, sort: (y: any) => y.pendapatan, render: (y: any) => usd(y.pendapatan) },
              { key: "otd", label: "Tepat waktu", num: true, sort: (y: any) => y.tepat_waktu_pct, render: (y: any) => `${num(y.tepat_waktu_pct, 1)}%` },
            ]}
            foot={(rs: any[], all) => {
              const m = rs.reduce((a, y) => a + y.muatan, 0);
              const p = rs.reduce((a, y) => a + y.pendapatan, 0);
              // persentase gabungan ditimbang jumlah muatan tiap tahun
              const t = all ? o.total.tepat_waktu_pct : rs.reduce((a, y) => a + y.tepat_waktu_pct * y.muatan, 0) / m;
              return <tr><td><b>{all ? "Total" : "Total terpilih"}</b></td><td className="num"><b>{num(m)}</b></td><td className="num"><b>{usd(p)}</b></td><td className="num"><b>{num(t, 1)}%</b></td></tr>;
            }}
          />
          <div className="mini-h">Pendapatan per tahun</div>
          <div className="chart" style={{ minHeight: 160 }}>
            <ResponsiveContainer>
              <BarChart data={o.per_tahun} layout="vertical" margin={{ top: 0, right: 100, left: 0, bottom: 0 }} barCategoryGap={10} barSize={28}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="tahun" tick={c.AX} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={<Tip fmt={(v: number) => usd(v)} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="pendapatan" name="Pendapatan" fill={c.accent} radius={0}>
                  <LabelList dataKey="pendapatan" position="right" formatter={(v: any) => `$${compact(Number(v))}`} style={{ fill: c.ink, fontSize: 12, fontFamily: "JetBrains Mono, monospace" }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </>
  );
}
