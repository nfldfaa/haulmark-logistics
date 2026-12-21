/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { Badge, num, PageHead, Panel, useData } from "../lib";
import { featureName, predictRisk, riskLabel, riskLevel } from "../predict";

const DONE_KEY = "lk_rec_done";
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export default function Rekomendasi() {
  const { data } = useData();
  const recs = data.rekomendasi;
  const cats = useMemo(() => ["Semua", ...new Set(recs.map((r: any) => r.kategori))] as string[], [recs]);
  const [cat, setCat] = useState("Semua");
  const [done, setDone] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DONE_KEY) || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify(done));
    } catch {
      /* penyimpanan diblokir: tanda selesai hanya bertahan selama halaman terbuka */
    }
  }, [done]);
  const list = recs.filter((r: any) => cat === "Semua" || r.kategori === cat);
  const tinggi = recs.filter((r: any) => r.prioritas === "Tinggi").length;

  return (
    <>
      <PageHead
        kode="06 / Decision Support"
        judul={<>Rekomendasi <span className="hl">keputusan</span></>}
        desc={`${recs.length} rekomendasi dari hasil analisis, ${tinggi} di antaranya prioritas tinggi. Setiap rekomendasi menyebut bukti datanya dan perkiraan dampaknya.`}
      />
      <Simulator />
      <Panel title="Daftar rekomendasi" meta={`${done.length} ditandai selesai`}>
        <div className="filters" style={{ marginBottom: 14 }}>
          {cats.map((c) => (
            <button key={c} className={`btn-ghost ${cat === c ? "active" : ""}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {list.map((r: any) => {
            const isDone = done.includes(r.id);
            return (
              <article key={r.id} className={`rec ${isDone ? "done" : ""}`}>
                <div className="rk">{r.id.slice(1)}</div>
                <div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <span className={`badge ${r.prioritas === "Tinggi" ? "solid" : "blue"}`}>Prioritas {r.prioritas.toLowerCase()}</span>
                    <span className="badge info">{r.kategori}</span>
                    <span className="mono muted">Skor {num(r.skor, 0)}</span>
                  </div>
                  <h4>{r.judul}</h4>
                  <p className="why">{r.alasan}</p>
                  <p className="act">{r.tindakan}</p>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
                  <div className="impact">{r.dampak}</div>
                  <button className="btn-ghost" onClick={() => setDone(isDone ? done.filter((d) => d !== r.id) : [...done, r.id])} aria-pressed={isDone}>
                    {isDone ? "✓ Selesai" : "Tandai selesai"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <p className="note">
          Skor prioritas = bobot kategori × (dampak rekomendasi ÷ dampak terbesar di kategori yang sama) × 100. Bobot: jadwal & rute 1,0; armada & BBM 0,9; harga & margin 0,85; kapasitas 0,8; sopir 0,7; fasilitas 0,6. Tanda selesai disimpan di browser ini saja.
        </p>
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
    weight_kg: sim.default.weight_kg,
    truck_age: sim.default.truck_age,
    experience: sim.default.experience,
  });
  const out = predictRisk(sim, x);
  // bandingkan dengan skenario lebih aman: sopir berpengalaman, berangkat Selasa
  const safer = predictRisk(sim, { ...x, experience: Math.max(x.experience, 20), weekday: 1, truck_age: Math.min(x.truck_age, 3) });
  const set = (k: string, v: any) => setX((s) => ({ ...s, [k]: v }));
  const lvl = riskLevel(out.p);

  return (
    <Panel title="Simulasi keputusan (what-if)" meta="memakai model regresi logistik">
      <div className="sim">
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="r">Rute</label>
            <select id="r" value={x.route_id} onChange={(e) => set("route_id", e.target.value)}>
              {sim.rute.map((r: any) => <option key={r.route_id} value={r.route_id}>{r.label} · {num(r.jarak_km)} km</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="j">Jenis muatan</label>
            <select id="j" value={x.load_type} onChange={(e) => set("load_type", e.target.value)}>
              {sim.jenis_muatan.map((j: string) => <option key={j}>{j}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b">Tipe booking</label>
            <select id="b" value={x.booking} onChange={(e) => set("booking", e.target.value)}>
              {sim.booking.map((j: string) => <option key={j}>{j}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="m">Bulan kirim</label>
            <select id="m" value={x.month} onChange={(e) => set("month", Number(e.target.value))}>
              {BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="h">Hari berangkat</label>
            <select id="h" value={x.weekday} onChange={(e) => set("weekday", Number(e.target.value))}>
              {HARI.map((b, i) => <option key={b} value={i}>{b}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="w">Berat muatan: {num(x.weight_kg)} kg</label>
            <input id="w" type="range" min={1000} max={21000} step={500} value={x.weight_kg} onChange={(e) => set("weight_kg", Number(e.target.value))} style={{ padding: 0, background: "none" }} />
          </div>
          <div className="field">
            <label htmlFor="ta">Umur truk: {x.truck_age} tahun</label>
            <input id="ta" type="range" min={0} max={15} value={x.truck_age} onChange={(e) => set("truck_age", Number(e.target.value))} style={{ padding: 0, background: "none" }} />
          </div>
          <div className="field full">
            <label htmlFor="ex">Pengalaman sopir: {x.experience} tahun</label>
            <input id="ex" type="range" min={0} max={30} value={x.experience} onChange={(e) => set("experience", Number(e.target.value))} style={{ padding: 0, background: "none" }} />
          </div>
        </div>
        <div className="gauge" aria-live="polite">
          <span className="mono" style={{ color: "#9c9c9c" }}>Peluang terlambat</span>
          <span className="v">{num(out.p * 100, 0)}%</span>
          <span><Badge status={lvl}>{riskLabel(out.p)}</Badge></span>
          <div className="meter" style={{ background: "#3a3a3a", marginTop: 6 }}><i style={{ width: `${out.p * 100}%` }} /></div>
          <div style={{ fontSize: 13, color: "#cfcfcf", marginTop: 6 }}>
            Faktor terbesar:
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {out.contrib.slice(0, 3).map((c) => (
                <li key={c.fitur}>{featureName(c.fitur)} {c.nilai >= 0 ? "menaikkan" : "menurunkan"} risiko</li>
              ))}
            </ul>
          </div>
          <div style={{ borderTop: "1px solid #3a3a3a", paddingTop: 10, fontSize: 13, color: "#cfcfcf" }}>
            <b style={{ color: "#fff" }}>Saran:</b>{" "}
            {out.p - safer.p > 0.03
              ? `pakai sopir berpengalaman (20+ tahun), truk ≤ 3 tahun, dan berangkat Selasa. Peluang telat turun ke ${num(safer.p * 100, 0)}%.`
              : out.p >= 0.5
                ? "risiko tetap tinggi meski sopir dan truk diganti. Longgarkan ETA ke pelanggan atau pecah perjalanan dengan relay."
                : "kombinasi ini sudah termasuk aman. Pertahankan jadwal."}
          </div>
        </div>
      </div>
    </Panel>
  );
}
