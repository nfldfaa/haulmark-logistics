/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRightIcon, CheckIcon, LightbulbIcon, SlidersHorizontalIcon,
} from "@phosphor-icons/react";
import { Badge, num, PageHead, Panel, prefs, Seg, useData } from "../lib";
import { featureName, HARI, predictRisk, riskLabel, riskLevel, saferScenario } from "../predict";

const DONE_KEY = "lk_rec_done";
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/* Slider dengan tampilan sama di semua browser; bagian terisi mengikuti nilai */
function Range({ min, max, step = 1, value, onChange, label }: { min: number; max: number; step?: number; value: number; onChange: (v: number) => void; label: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input
      type="range" className="rng" min={min} max={max} step={step} value={value} aria-label={label}
      style={{ ["--p" as any]: `${pct}%` }}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export default function Rekomendasi() {
  const { data } = useData();
  const recs = data.rekomendasi;
  const cats = useMemo(() => ["Semua", ...new Set(recs.map((r: any) => r.kategori))] as string[], [recs]);
  const [cat, setCat] = useState("Semua");
  const [done, setDone] = useState<string[]>(() => {
    try {
      return JSON.parse(prefs.get(DONE_KEY) || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    prefs.set(DONE_KEY, JSON.stringify(done));
  }, [done]);
  const list = recs.filter((r: any) => cat === "Semua" || r.kategori === cat);
  const tinggi = recs.filter((r: any) => r.prioritas === "Tinggi").length;

  return (
    <>
      <PageHead
        icon={<LightbulbIcon size={14} weight="fill" />}
        kicker="Decision Support"
        judul="Rekomendasi keputusan"
        desc={`${recs.length} rekomendasi dari hasil analisis, ${tinggi} prioritas tinggi. Setiap rekomendasi menyebut bukti datanya dan perkiraan dampaknya. ${done.length} sudah ditandai selesai.`}
      />
      <Simulator />
      <Panel
        title="Daftar rekomendasi"
        sub="Urut dari skor prioritas tertinggi"
        icon={<LightbulbIcon size={18} />}
        right={<Seg label="Filter kategori" value={cat} onChange={setCat} options={cats.map((c) => ({ value: c, label: c }))} />}
        note="Skor prioritas = bobot kategori × (dampak ÷ dampak terbesar di kategori yang sama) × 100. Bobot: jadwal & rute 1,0; armada & BBM 0,9; harga & margin 0,85; kapasitas 0,8; sopir 0,7; fasilitas 0,6. Tanda selesai disimpan di browser ini saja."
      >
        <div style={{ display: "grid", gap: 12 }}>
          {list.map((r: any) => {
            const isDone = done.includes(r.id);
            return (
              <article key={r.id} className={`rec ${r.prioritas === "Tinggi" ? "hi" : ""} ${isDone ? "done" : ""}`}>
                <div className="rk">{r.id.slice(1)}</div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <Badge status={r.prioritas === "Tinggi" ? "kritis" : r.prioritas === "Sedang" ? "waspada" : "info"} icon={false}>Prioritas {r.prioritas.toLowerCase()}</Badge>
                    <span className="code" style={{ textTransform: "uppercase", letterSpacing: ".08em", fontSize: 10.5 }}>{r.kategori} · skor {num(r.skor, 0)}</span>
                  </div>
                  <h4>{r.judul}</h4>
                  <p className="why">{r.alasan}</p>
                  <p className="act"><ArrowRightIcon size={14} weight="bold" /><span>{r.tindakan}</span></p>
                </div>
                <div className="side-col">
                  <div className="impact"><span>Perkiraan dampak</span>{r.dampak}</div>
                  <button className="btn-s" onClick={() => setDone(isDone ? done.filter((d) => d !== r.id) : [...done, r.id])} aria-pressed={isDone}>
                    <CheckIcon size={14} weight="bold" /> {isDone ? "Sudah ditindaklanjuti" : "Tandai selesai"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </Panel>
    </>
  );
}

function Simulator() {
  const { data } = useData();
  const sim = data.simulator;
  const [x, setX] = useState({
    route_id: data.analisis.prediksi_telat.risiko_rute[0]?.route_id ?? sim.rute[0].route_id,
    load_type: sim.jenis_muatan[0],
    booking: sim.booking[0],
    month: 1,
    weekday: 4,
    weight_kg: Math.round(sim.default.weight_kg / 500) * 500,
    truck_age: sim.default.truck_age,
    experience: sim.default.experience,
  });
  const out = predictRisk(sim, x);
  const safer = saferScenario(sim, x);
  const rg = sim.rentang ?? { weight_kg: [1000, 21000], truck_age: [0, 15], experience: [0, 30] };
  const wMin = Math.floor(rg.weight_kg[0] / 500) * 500, wMax = Math.ceil(rg.weight_kg[1] / 500) * 500;
  const set = (k: string, v: any) => setX((s) => ({ ...s, [k]: v }));
  const lvl = riskLevel(out.p);
  const color = `var(--${lvl === "kritis" ? "bad" : lvl === "waspada" ? "warn" : "good"})`;

  return (
    <Panel title="Simulasi keputusan (what-if)" sub="Ubah skenario pengiriman, model langsung menghitung peluang terlambat" icon={<SlidersHorizontalIcon size={18} />}>
      <div className="sim">
        <div className="fgrid">
          <label className="f full">
            Rute
            <select className="select" value={x.route_id} onChange={(e) => set("route_id", e.target.value)}>
              {sim.rute.map((r: any) => <option key={r.route_id} value={r.route_id}>{r.label} · {num(r.jarak_km)} km</option>)}
            </select>
          </label>
          <label className="f">
            Jenis muatan
            <select className="select" value={x.load_type} onChange={(e) => set("load_type", e.target.value)}>
              {sim.jenis_muatan.map((j: string) => <option key={j}>{j}</option>)}
            </select>
          </label>
          <label className="f">
            Tipe booking
            <select className="select" value={x.booking} onChange={(e) => set("booking", e.target.value)}>
              {sim.booking.map((j: string) => <option key={j}>{j}</option>)}
            </select>
          </label>
          <label className="f">
            Bulan kirim
            <select className="select" value={x.month} onChange={(e) => set("month", Number(e.target.value))}>
              {BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}
            </select>
          </label>
          <label className="f">
            Hari berangkat
            <select className="select" value={x.weekday} onChange={(e) => set("weekday", Number(e.target.value))}>
              {HARI.map((b, i) => <option key={b} value={i}>{b}</option>)}
            </select>
          </label>
          <label className="f">
            <span>Berat muatan: <span className="val">{num(x.weight_kg)} kg</span></span>
            <Range min={wMin} max={wMax} step={500} value={x.weight_kg} onChange={(v) => set("weight_kg", v)} label="Berat muatan" />
          </label>
          <label className="f">
            <span>Umur truk: <span className="val">{x.truck_age} tahun</span></span>
            <Range min={rg.truck_age[0]} max={rg.truck_age[1]} value={x.truck_age} onChange={(v) => set("truck_age", v)} label="Umur truk" />
          </label>
          <label className="f full">
            <span>Pengalaman sopir: <span className="val">{x.experience} tahun</span></span>
            <Range min={rg.experience[0]} max={rg.experience[1]} value={x.experience} onChange={(v) => set("experience", v)} label="Pengalaman sopir" />
          </label>
        </div>
        <div className="gauge" aria-live="polite">
          <span className="lbl">Peluang terlambat</span>
          <span className="v" style={{ color }}>{num(out.p * 100, 0)}%</span>
          <span><Badge status={lvl}>{riskLabel(out.p)}</Badge></span>
          <div className="meter" style={{ marginTop: 4 }}><i style={{ width: `${out.p * 100}%`, background: color }} /></div>
          <div style={{ fontSize: 13, marginTop: 6 }}>
            <span className="lbl">Faktor terbesar dibanding pengiriman rata-rata</span>
            <ul>
              {out.contrib.slice(0, 3).map((c) => (
                <li key={c.fitur}>{featureName(c.fitur)} {c.nilai >= 0 ? "menaikkan" : "menurunkan"} risiko</li>
              ))}
            </ul>
          </div>
          <div className="advice">
            <b>Saran: </b>
            {out.p - safer.p > 0.03
              ? `${safer.text}. Peluang telat turun dari ${num(out.p * 100, 0)}% ke ${num(safer.p * 100, 0)}%.`
              : out.p >= 0.4
                ? "mengganti sopir, truk, atau hari berangkat hampir tidak menurunkan risiko di rute ini. Longgarkan ETA ke pelanggan atau pecah perjalanan dengan relay."
                : "kombinasi ini sudah termasuk berisiko rendah. Pertahankan jadwal."}
          </div>
        </div>
      </div>
    </Panel>
  );
}
