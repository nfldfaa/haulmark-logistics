/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import {
  Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  BrainIcon, ChartLineUpIcon, CrosshairIcon, GasPumpIcon, GraphIcon, InfoIcon, ListNumbersIcon, ScalesIcon, TargetIcon, TrendUpIcon, TreeStructureIcon,
} from "@phosphor-icons/react";
import { Badge, Legend, num, PageHead, Panel, Seg, Stat, Tip, usd, useChart, useData } from "../lib";
import { DataTable, uniq } from "../table";

type Tab = "telat" | "ramal" | "bbm" | "klaster";

/* Pecah nama klaster sebelum kata terakhir supaya judul kartu selalu dua baris */
function twoLines(name: string) {
  const w = String(name).split(" ");
  if (w.length < 2) return name;
  return <>{w.slice(0, -1).join(" ")}<br />{w[w.length - 1]}</>;
}

export default function Analisis() {
  const { data } = useData();
  const [tab, setTab] = useState<Tab>("telat");
  return (
    <>
      <PageHead
        icon={<BrainIcon size={14} weight="fill" />}
        kicker="Intelligent Analysis"
        judul="Analisis cerdas"
        desc="Empat metode yang mengubah data mentah menjadi informasi: klasifikasi, peramalan, deteksi anomali, dan pengelompokan. Setiap hasil disertai cara kerjanya."
      />
      <Seg<Tab>
        label="Metode analisis"
        value={tab}
        onChange={setTab}
        options={[
          { value: "telat", label: <><TargetIcon size={16} /> Prediksi keterlambatan</> },
          { value: "ramal", label: <><TrendUpIcon size={16} /> Peramalan volume</> },
          { value: "bbm", label: <><GasPumpIcon size={16} /> Anomali BBM</> },
          { value: "klaster", label: <><TreeStructureIcon size={16} /> Segmentasi rute</> },
        ]}
      />
      {tab === "telat" && <Telat a={data.analisis.prediksi_telat} />}
      {tab === "ramal" && <Ramal a={data.analisis.peramalan} />}
      {tab === "bbm" && <Bbm a={data.analisis.anomali_bbm} />}
      {tab === "klaster" && <Klaster a={data.analisis.segmentasi_rute} />}
    </>
  );
}

function HowItWorks({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Panel title="Cara kerja" sub={title} icon={<InfoIcon size={18} />}>
      <p style={{ margin: 0, fontSize: 14, color: "var(--text-2)", lineHeight: 1.65 }}>{children}</p>
    </Panel>
  );
}

function Telat({ a }: { a: any }) {
  const c = useChart();
  const m = a.metrik;
  const cm = a.matriks_konfusi;
  const coef = a.koefisien;
  const routes = a.risiko_rute;
  const total = cm.tn + cm.fp + cm.fn + cm.tp;
  const cellStyle = (v: number, good: boolean) => ({
    background: good ? "var(--good-soft)" : "var(--bad-soft)",
    color: good ? "var(--good)" : "var(--bad)",
    borderRadius: 8, padding: "14px 10px", textAlign: "center" as const,
    fontWeight: 700, fontSize: 18, opacity: 0.55 + (v / total) * 1.2,
  });
  return (
    <>
      <div className="grid g4">
        <Stat hero label="AUC pada data uji" value={num(m.auc, 3)} icon={<TargetIcon size={18} weight="bold" />}>
          <span className="d">0,5 = menebak acak · 1 = sempurna</span>
        </Stat>
        <Stat label="Akurasi" value={num(m.akurasi, 1)} unit="%" icon={<CrosshairIcon size={18} weight="bold" />}>
          <span className="d">Tebakan dasar {num(m.akurasi_baseline, 1)}%</span>
        </Stat>
        <Stat label="Presisi · recall" value={`${num(m.presisi, 0)} · ${num(m.recall, 0)}`} unit="%" icon={<ScalesIcon size={18} weight="bold" />}>
          <span className="d">F1 {num(m.f1, 1)}% pada ambang {num(m.ambang, 1)}</span>
        </Stat>
        <Stat label={`Data uji ${a.data_uji.dari.slice(0, 4)}`} value={num(a.data_uji.n)} unit="kiriman" icon={<ListNumbersIcon size={18} weight="bold" />}>
          <span className="d">dilatih pada {num(a.data_latih.n)} kiriman {a.data_latih.dari.slice(0, 4)}–{a.data_latih.sampai.slice(0, 4)}</span>
        </Stat>
      </div>

      <div className="grid g-2-1">
        <Panel title="Faktor yang memengaruhi keterlambatan" sub="Koefisien regresi logistik (terstandardisasi)" icon={<ScalesIcon size={18} />}
          right={<Legend items={[{ label: "Menaikkan risiko", color: c.s2 }, { label: "Menurunkan risiko", color: c.accent }]} />}
          note="Bilah ke kanan menaikkan peluang telat, ke kiri menurunkannya. Makin panjang, makin kuat pengaruhnya. Arahkan kursor untuk melihat odds ratio, yaitu kelipatan peluang telat per kenaikan 1 standar deviasi atau saat kondisi berlaku.">
          <div className="chart" style={{ minHeight: Math.max(280, coef.length * 32) }}>
            <ResponsiveContainer>
              <BarChart data={coef} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={c.grid} horizontal={false} />
                <XAxis type="number" tick={c.AX} tickLine={false} axisLine={c.axisLine} domain={[(m: number) => Math.floor(m * 4) / 4, (m: number) => Math.ceil(m * 4) / 4]} tickFormatter={(x: number) => num(x, 2)} />
                <YAxis type="category" dataKey="nama" tick={{ ...c.AX, fontSize: 11 }} width={220} tickLine={false} axisLine={false} />
                <ReferenceLine x={0} stroke={c.ref} />
                <Tooltip
                  cursor={{ fill: c.cursor }}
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
                <Bar dataKey="koefisien" barSize={14} radius={0}>
                  {coef.map((x: any) => <Cell key={x.fitur} fill={x.koefisien >= 0 ? c.s2 : c.accent} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <div className="grid" style={{ alignContent: "start" }}>
          <Panel title="Matriks konfusi" sub={`${num(total)} pengiriman data uji`} icon={<CrosshairIcon size={18} />}>
            <div style={{ display: "grid", gridTemplateColumns: "84px 1fr 1fr", gap: 6, alignItems: "center", fontSize: 12.5 }}>
              <span />
              <span style={{ textAlign: "center", color: "var(--text-3)" }}>Prediksi tepat</span>
              <span style={{ textAlign: "center", color: "var(--text-3)" }}>Prediksi telat</span>
              <span style={{ color: "var(--text-3)" }}>Aktual tepat</span>
              <div style={cellStyle(cm.tn, true)}>{num(cm.tn)}</div>
              <div style={cellStyle(cm.fp, false)}>{num(cm.fp)}</div>
              <span style={{ color: "var(--text-3)" }}>Aktual telat</span>
              <div style={cellStyle(cm.fn, false)}>{num(cm.fn)}</div>
              <div style={cellStyle(cm.tp, true)}>{num(cm.tp)}</div>
            </div>
          </Panel>
          <Panel title="Kalibrasi" sub="Prediksi vs kenyataan per desil" icon={<GraphIcon size={18} />} note="Titik dekat garis diagonal berarti persentase prediksi bisa dipercaya.">
            <div className="chart" style={{ minHeight: 200 }}>
              <ResponsiveContainer>
                <ScatterChart margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke={c.grid} />
                  <XAxis type="number" dataKey="prediksi" domain={[0, 100]} tick={c.AX} unit="%" name="Prediksi" axisLine={c.axisLine} />
                  <YAxis type="number" dataKey="aktual" domain={[0, 100]} tick={c.AX} unit="%" name="Aktual" axisLine={false} />
                  <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} stroke={c.muted} strokeDasharray="4 4" />
                  <Tooltip content={<Tip fmt={(x: number) => `${num(x, 1)}%`} />} />
                  <Scatter data={a.kalibrasi} fill={c.accent} stroke={c.surface} strokeWidth={2} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="Risiko keterlambatan per rute" sub={`Rata-rata prediksi pada data uji · ${a.risiko_rute.length} rute`} icon={<TargetIcon size={18} />}
>
        <DataTable
          rows={routes}
          rowKey={(r: any) => r.route_id}
          search={(r: any) => r.rute}
          searchLabel="Cari rute atau kota"
          wideSearch
          pageSize={10}
          filters={[
            { label: "Tingkat risiko", options: [{ value: "kritis", label: "Tinggi" }, { value: "waspada", label: "Sedang" }, { value: "aman", label: "Rendah" }], test: (r: any, v) => lvlOf(r) === v },
            { label: "Jarak", options: JARAK_OPTS, test: (r: any, v) => jarakOf(r.jarak_km) === v },
            { label: "Kota asal", options: uniq(routes, (r: any) => r.rute.split(" → ")[0]), test: (r: any, v) => r.rute.startsWith(v + " ") },
          ]}
          cols={[
            { key: "rute", label: "Rute", nowrap: true, sort: (r: any) => r.rute },
            { key: "jarak", label: "Jarak", num: true, sort: (r: any) => r.jarak_km, render: (r: any) => `${num(r.jarak_km)} km` },
            { key: "n", label: "Pengiriman", num: true, sort: (r: any) => r.pengiriman, render: (r: any) => num(r.pengiriman) },
            { key: "pred", label: "Prediksi telat", sort: (r: any) => r.prediksi_pct, width: 200, render: (r: any) => {
              const lvl = lvlOf(r);
              return (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div className="meter" style={{ flex: 1 }}><i style={{ width: `${r.prediksi_pct}%`, background: `var(--${lvl === "kritis" ? "bad" : lvl === "waspada" ? "warn" : "good"})` }} /></div>
                  <b style={{ minWidth: 44, textAlign: "right" }}>{num(r.prediksi_pct, 1)}%</b>
                </div>
              );
            } },
            { key: "akt", label: "Aktual", num: true, sort: (r: any) => r.aktual_pct, render: (r: any) => `${num(r.aktual_pct, 1)}%` },
            { key: "lvl", label: "Tingkat", sort: (r: any) => r.prediksi_pct, render: (r: any) => { const l = lvlOf(r); return <Badge status={l}>{l === "kritis" ? "Tinggi" : l === "waspada" ? "Sedang" : "Rendah"}</Badge>; } },
          ]}
        />
      </Panel>
      <HowItWorks title={a.metode}>
        Setiap pengiriman diberi label <b>telat</b> jika waktu tiba aktual melewati jadwal. Model regresi logistik mempelajari hubungan label itu dengan jarak, berat, umur truk, pengalaman sopir, musim, hari keberangkatan, jenis muatan, tipe booking, dan riwayat telat rute.
        Riwayat telat rute dihitung hanya dari data latih supaya tidak membocorkan jawaban. Model dilatih dengan data {a.data_latih.dari.slice(0, 4)}–{a.data_latih.sampai.slice(0, 4)} lalu diuji pada {a.data_uji.dari.slice(0, 4)}, sehingga ujinya meniru pemakaian nyata: memprediksi masa depan dari masa lalu.
      </HowItWorks>
    </>
  );
}

const JARAK_OPTS = [{ value: "pendek", label: "< 1.500 km" }, { value: "menengah", label: "1.500–3.000 km" }, { value: "jauh", label: "> 3.000 km" }];
const jarakOf = (km: number) => (km < 1500 ? "pendek" : km <= 3000 ? "menengah" : "jauh");
const lvlOf = (r: any) => (r.prediksi_pct >= 60 ? "kritis" : r.prediksi_pct >= 40 ? "waspada" : "aman");

function Ramal({ a }: { a: any }) {
  const c = useChart();
  const rows = useMemo(() => {
    const act = a.aktual.map((r: any) => ({ label: r.label, aktual: r.aktual, fit: r.fit }));
    const last = act[act.length - 1];
    const fc = a.prediksi.map((r: any) => ({ label: r.label, prediksi: r.prediksi, band: [r.bawah, r.atas] }));
    return [...act.slice(0, -1), { ...last, prediksi: last.aktual, band: [last.aktual, last.aktual] }, ...fc];
  }, [a]);
  const fcAvg = a.prediksi.reduce((x: number, r: any) => x + r.prediksi, 0) / a.prediksi.length;
  return (
    <>
      <div className="grid g3">
        <Stat hero label={`Rata-rata meleset (MAPE, ${a.bulan_uji} bulan uji)`} value={num(a.mape_uji_pct, 1)} unit="%" icon={<TargetIcon size={18} weight="bold" />}>
          <span className="d">Makin kecil makin akurat</span>
        </Stat>
        <Stat label="Tren dasar" value={`${a.tren_per_bulan >= 0 ? "+" : ""}${num(a.tren_per_bulan, 1)}`} unit="muatan/bulan" icon={<TrendUpIcon size={18} weight="bold" />}>
          <span className="d">Setelah pola musiman dipisahkan</span>
        </Stat>
        <Stat label="Total 6 bulan ke depan" value={num(a.prediksi.reduce((s: number, r: any) => s + r.prediksi, 0))} unit="muatan" icon={<ChartLineUpIcon size={18} weight="bold" />}>
          <span className="d">{a.prediksi[0].label} – {a.prediksi[a.prediksi.length - 1].label}</span>
        </Stat>
      </div>
      <Panel title="Volume muatan: aktual dan ramalan" sub="Muatan per bulan" icon={<ChartLineUpIcon size={18} />}
        right={<Legend items={[{ label: "Aktual", color: c.ink }, { label: "Model", color: c.text3, dash: true }, { label: "Ramalan", color: c.accent }]} />}
        note="Area biru muda adalah rentang 95% berdasarkan sebaran galat model.">
        <div className="chart" style={{ minHeight: 330 }}>
          <ResponsiveContainer>
            <ComposedChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid {...c.GRID} />
              <XAxis dataKey="label" tick={c.AX} interval={3} tickLine={false} axisLine={c.axisLine} />
              <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
              <Tooltip
                content={({ active, payload, label }: any) => {
                  if (!active || !payload?.length) return null;
                  const band = payload.find((p: any) => p.dataKey === "band");
                  return (
                    <div className="tt">
                      <div className="t">{label}</div>
                      {payload.filter((p: any) => p.dataKey !== "band").map((p: any) => (
                        <div key={p.dataKey}>{p.name}: <b>{num(p.value)}</b></div>
                      ))}
                      {band && <div style={{ color: "var(--text-3)" }}>Rentang: {num(band.value[0])}–{num(band.value[1])}</div>}
                    </div>
                  );
                }}
              />
              <Area dataKey="band" stroke="none" fill={c.accent} fillOpacity={0.14} name="Rentang" />
              <Line dataKey="fit" name="Model" stroke={c.text3} strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
              <Line dataKey="aktual" name="Aktual" stroke={c.ink} strokeWidth={2} dot={false} />
              <Line dataKey="prediksi" name="Ramalan" stroke={c.accent} strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="grid g-1-2">
        <Panel title="Angka ramalan" sub="Enam bulan ke depan" icon={<ListNumbersIcon size={18} />}>
          <DataTable
            maxHeight="none"
            rows={a.prediksi}
            rowKey={(r: any) => r.bulan}
            search={(r: any) => r.label}
            searchLabel="Cari bulan"
            filters={[{ label: "Ramalan", options: [{ value: "naik", label: "Di atas rata-rata" }, { value: "turun", label: "Di bawah rata-rata" }], test: (r: any, v) => (v === "naik") === (r.prediksi >= fcAvg) }]}
            cols={[
              { key: "label", label: "Bulan", sort: (r: any) => r.bulan },
              { key: "pred", label: "Ramalan", num: true, sort: (r: any) => r.prediksi, render: (r: any) => <b>{num(r.prediksi)}</b> },
              { key: "band", label: "Rentang 95%", num: true, render: (r: any) => `${num(r.bawah)}–${num(r.atas)}` },
            ]}
          />
        </Panel>
        <HowItWorks title={a.metode}>
          Jumlah muatan bulanan dimodelkan sebagai <b>tren linear + efek musiman tiap bulan</b>: muatan = a + b × urutan bulan + efek bulan (Januari sebagai acuan). Koefisien dicari dengan metode kuadrat terkecil.
          Untuk menguji, model dilatih tanpa {a.bulan_uji} bulan terakhir lalu dibandingkan dengan angka aktualnya (MAPE). Setelah itu model dilatih ulang dengan seluruh data untuk meramal enam bulan ke depan. Ramalan ini dipakai untuk menghitung kebutuhan truk di menu Rekomendasi.
        </HowItWorks>
      </div>
    </>
  );
}

function Bbm({ a }: { a: any }) {
  const c = useChart();
  const trucks = a.truk.slice(0, 25);
  const anomalies = a.truk.filter((t: any) => t.anomali);
  return (
    <>
      <div className="grid g3">
        <Stat hero label="Truk anomali" value={a.jumlah_anomali} unit="truk" icon={<GasPumpIcon size={18} weight="bold" />}>
          <span className="d">Dari {a.truk.length} truk dengan minimal 20 perjalanan</span>
        </Stat>
        <Stat label="Median efisiensi armada" value={num(a.median_kml, 2)} unit="km/L" icon={<GaugeLike />}>
          <span className="d">Sebaran (MAD) {num(a.mad_kml, 3)} km/L</span>
        </Stat>
        <Stat label="Biaya BBM berlebih per tahun" value={usd(anomalies.reduce((s: number, t: any) => s + (t.biaya_berlebih_per_tahun || 0), 0))} icon={<TrendUpIcon size={18} weight="bold" />}>
          <span className="d">Harga rata-rata ${num(a.harga_bbm_usd_per_liter, 3)}/L</span>
        </Stat>
      </div>
      <Panel title="25 truk dengan efisiensi terendah" sub="Kilometer per liter" icon={<GasPumpIcon size={18} />}
        right={<Legend items={[{ label: "Anomali", color: c.bad }, { label: "Normal", color: c.muted }, { label: "Median armada", color: c.ref, dash: true }]} />}>
        <div className="chart" style={{ minHeight: 300 }}>
          <ResponsiveContainer>
            <BarChart data={trucks} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <CartesianGrid {...c.GRID} />
              <XAxis dataKey="truk" tick={{ ...c.AX, fontSize: 10 }} tickLine={false} interval={0} angle={-45} textAnchor="end" height={46} axisLine={c.axisLine} />
              <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={[0, "auto"]} tickFormatter={(v) => num(v, 1)} />
              <ReferenceLine y={a.median_kml} stroke={c.ref} strokeDasharray="4 4" />
              <Tooltip
                cursor={{ fill: c.cursor }}
                content={({ active, payload }: any) =>
                  active && payload?.length ? (
                    <div className="tt">
                      <div className="t">Truk {payload[0].payload.truk}</div>
                      <div>Efisiensi: <b>{num(payload[0].payload.kml, 2)} km/L</b></div>
                      <div>Robust z: <b>{num(payload[0].payload.z, 2)}</b></div>
                      <div>Umur: <b>{payload[0].payload.umur} tahun</b></div>
                    </div>
                  ) : null
                }
              />
              <Bar dataKey="kml" radius={0}>
                {trucks.map((t: any) => <Cell key={t.truck_id} fill={t.anomali ? c.bad : c.muted} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="grid g-2-1">
        <Panel title="Daftar truk anomali" sub="Urut dari paling boros" icon={<ListNumbersIcon size={18} />}>
          <DataTable
            maxHeight="none"
            rows={anomalies}
            rowKey={(t: any) => t.truck_id}
            search={(t: any) => t.truk}
            searchLabel="Cari truk"
            filters={[
              { label: "Umur truk", options: [{ value: "muda", label: "≤ 5 tahun" }, { value: "tua", label: "> 5 tahun" }], test: (t: any, v) => (v === "tua") === (t.umur > 5) },
              { label: "Biaya berlebih", options: [{ value: "besar", label: "≥ $5.000/th" }, { value: "kecil", label: "< $5.000/th" }], test: (t: any, v) => (v === "besar") === (t.biaya_berlebih_per_tahun >= 5000) },
            ]}
            cols={[
              { key: "truk", label: "Truk", sort: (t: any) => t.truk, render: (t: any) => <b>{t.truk}</b> },
              { key: "kml", label: "km/L", num: true, sort: (t: any) => t.kml, render: (t: any) => num(t.kml, 2) },
              { key: "z", label: "z", num: true, sort: (t: any) => t.z, render: (t: any) => num(t.z, 1) },
              { key: "umur", label: "Umur", num: true, sort: (t: any) => t.umur, render: (t: any) => `${t.umur} th` },
              { key: "dt", label: "Downtime", num: true, sort: (t: any) => t.downtime_jam, render: (t: any) => `${num(t.downtime_jam)} jam` },
              { key: "biaya", label: "Biaya berlebih/th", num: true, sort: (t: any) => t.biaya_berlebih_per_tahun, render: (t: any) => usd(t.biaya_berlebih_per_tahun) },
            ]}
          />
        </Panel>
        <HowItWorks title={a.metode}>
          Efisiensi rata-rata setiap truk dibandingkan dengan median armada, lalu selisihnya dibagi MAD (median simpangan absolut × 1,4826) agar tidak terpengaruh truk ekstrem. Truk dengan z ≤ −2,5 ditandai anomali.
          Biaya berlebih = (liter yang dipakai − liter jika truk seefisien median) × harga BBM rata-rata, dihitung per tahun.
        </HowItWorks>
      </div>
    </>
  );
}
const GaugeLike = () => <ScalesIcon size={18} weight="bold" />;

function Klaster({ a }: { a: any }) {
  const c = useChart();
  const [sel, setSel] = useState<string>(a.klaster.find((k: any) => k.nama === "Rawan terlambat")?.nama ?? a.klaster[0].nama);
  const inSel = a.rute.filter((r: any) => r.klaster === sel);
  const others = a.rute.filter((r: any) => r.klaster !== sel);
  return (
    <>
      <div className="grid g4">
        {a.klaster.map((k: any) => (
          <button key={k.id} className="stat" onClick={() => setSel(k.nama)} aria-pressed={sel === k.nama}>
            <div className="top">
              <span className="lbl">{k.jumlah_rute} rute</span>
              <span className="ic"><TreeStructureIcon size={18} weight="bold" /></span>
            </div>
            <span className="v seg-title">{twoLines(k.nama)}</span>
            <span className="d">{num(k.jarak_km)} km · {num(k.tepat_waktu_pct, 0)}% tepat · ${num(k.pendapatan_per_km, 2)}/km</span>
          </button>
        ))}
      </div>
      <div className="grid g-2-1">
        <Panel title="Peta klaster rute" sub="Pilih kartu di atas untuk menyorot klaster" icon={<GraphIcon size={18} />}
          right={<Legend items={[{ label: sel, color: c.accent }, { label: "Klaster lain", color: c.muted }]} />}>
          <div className="chart" style={{ minHeight: 340 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 12, left: -6, bottom: 8 }}>
                <CartesianGrid stroke={c.grid} />
                <XAxis type="number" dataKey="jarak_km" name="Jarak" unit=" km" tick={c.AX} axisLine={c.axisLine} />
                <YAxis type="number" dataKey="tepat_waktu_pct" name="Tepat waktu" unit="%" tick={c.AX} domain={[0, 100]} axisLine={false} />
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
                <Scatter data={others} fill={c.muted} />
                <Scatter data={inSel} fill={c.accent} stroke={c.surface} strokeWidth={2} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={`Rute: ${sel}`} sub={`${inSel.length} rute dalam klaster ini`} icon={<ListNumbersIcon size={18} />}>
          <DataTable
            fill
            maxHeight={260}
            rows={inSel}
            rowKey={(r: any) => r.rute}
            search={(r: any) => r.rute}
            searchLabel="Cari rute"
            filters={[
              { label: "Jarak", options: JARAK_OPTS, test: (r: any, v) => jarakOf(r.jarak_km) === v },
              { label: "Ketepatan", options: [{ value: "baik", label: "≥ 60%" }, { value: "sedang", label: "40–60%" }, { value: "buruk", label: "< 40%" }], test: (r: any, v) => (v === "baik" ? r.tepat_waktu_pct >= 60 : v === "sedang" ? r.tepat_waktu_pct >= 40 && r.tepat_waktu_pct < 60 : r.tepat_waktu_pct < 40) },
            ]}
            cols={[
              { key: "rute", label: "Rute", sort: (r: any) => r.rute },
              { key: "jarak", label: "Jarak", num: true, sort: (r: any) => r.jarak_km, render: (r: any) => num(r.jarak_km) },
              { key: "otd", label: "Tepat", num: true, sort: (r: any) => r.tepat_waktu_pct, render: (r: any) => `${num(r.tepat_waktu_pct, 0)}%` },
            ]}
          />
        </Panel>
      </div>
      <div className="grid g2">
        <Panel title="Ketepatan waktu per klaster" sub="Rata-rata per klaster" icon={<ChartLineUpIcon size={18} />}>
          <div className="chart" style={{ minHeight: 220 }}>
            <ResponsiveContainer>
              <BarChart data={a.klaster} margin={{ top: 18, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="nama" tick={{ ...c.AX, fontSize: 10.5 }} tickLine={false} axisLine={c.axisLine} interval={0} />
                <YAxis tick={c.AX} domain={[0, 100]} unit="%" tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: c.cursor }} content={<Tip fmt={(x: number) => `${num(x, 1)}%`} />} />
                <Bar dataKey="tepat_waktu_pct" name="Tepat waktu" barSize={44} radius={0} label={{ position: "top", fontSize: 11, fill: c.text2, formatter: (x: any) => `${num(x, 0)}%` }}>
                  {a.klaster.map((k: any) => <Cell key={k.id} fill={k.nama === sel ? c.accent : c.muted} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <HowItWorks title={a.metode}>
          Setiap rute digambarkan dengan empat angka: jarak, persentase tepat waktu, pendapatan per km, dan biaya BBM per km. Angka itu distandardisasi, lalu K-Means mengelompokkan rute yang mirip. Nama klaster diberi otomatis dari pusatnya: ketepatan terendah menjadi "Rawan terlambat", pendapatan per km tertinggi menjadi "Bernilai tinggi", ketepatan tertinggi dari sisanya menjadi "Paling tepat waktu", dan pendapatan per km terendah dari sisanya menjadi "Pendapatan rendah".
          Manajer bisa menetapkan kebijakan per kelompok rute, bukan satu per satu.
        </HowItWorks>
      </div>
    </>
  );
}
