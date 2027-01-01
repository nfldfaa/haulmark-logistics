/* eslint-disable @typescript-eslint/no-explicit-any */
// Uji logika analisis cerdas dan rekomendasi terhadap data hasil pipeline (public/data/insights.json).
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { predictRisk, riskLevel, saferScenario, type RiskInput } from "../predict";

const data: any = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public/data/insights.json"), "utf8"));
const sim = data.simulator;
const coefOf = (f: string) => sim.coef[sim.fitur.indexOf(f)];
const base: RiskInput = {
  route_id: sim.rute[0].route_id, load_type: sim.jenis_muatan[0], booking: sim.booking[0],
  month: 6, weekday: 2, weight_kg: sim.default.weight_kg, truck_age: sim.default.truck_age, experience: sim.default.experience,
};
const P = (x: Partial<RiskInput>) => predictRisk(sim, { ...base, ...x }).p;

describe("simulator peluang telat", () => {
  it("sama dengan hitungan regresi logistik manual", () => {
    const r = sim.rute[0];
    const raw: Record<string, number> = {
      km: r.km_model ?? r.jarak_km, weight_kg: base.weight_kg, truck_age: base.truck_age, experience: base.experience,
      riwayat_telat_rute: r.riwayat_telat_rute, musim_dingin: 0, hari_jumat: 0, akhir_pekan: 0,
    };
    let z = sim.intercept;
    sim.fitur.forEach((f: string, i: number) => { z += (sim.coef[i] * ((raw[f] ?? 0) - sim.mean[i])) / sim.scale[i]; });
    expect(P({})).toBeCloseTo(1 / (1 + Math.exp(-z)), 10);
  });

  it("peluang selalu di antara 0 dan 1 untuk semua rute", () => {
    for (const r of sim.rute) {
      const p = P({ route_id: r.route_id });
      expect(p).toBeGreaterThan(0);
      expect(p).toBeLessThan(1);
    }
  });

  it("arah pengaruh tiap fitur sesuai tanda koefisien model", () => {
    const dir = (hi: number, lo: number, f: string) => expect(Math.sign(hi - lo)).toBe(Math.sign(coefOf(f)));
    dir(P({ experience: 25 }), P({ experience: 5 }), "experience");
    dir(P({ truck_age: 10 }), P({ truck_age: 1 }), "truck_age");
    dir(P({ weight_kg: 20000 }), P({ weight_kg: 6000 }), "weight_kg");
    dir(P({ weekday: 4 }), P({ weekday: 3 }), "hari_jumat");
    dir(P({ month: 1 }), P({ month: 6 }), "musim_dingin");
    dir(P({ month: 12 }), P({ month: 11 }), "musim_dingin");
    dir(P({ load_type: "Refrigerated" }), P({ load_type: sim.jenis_muatan[0] }), "jenis=Refrigerated");
  });

  it("hanya Desember–Februari dihitung musim dingin, hanya Sabtu–Minggu akhir pekan", () => {
    expect(P({ month: 3 })).toBeCloseTo(P({ month: 11 }), 12);
    expect(P({ month: 12 })).toBeCloseTo(P({ month: 2 }), 12);
    expect(P({ weekday: 0 })).toBeCloseTo(P({ weekday: 3 }), 12);
    expect(P({ weekday: 5 })).toBeCloseTo(P({ weekday: 6 }), 12);
  });

  it("rute berisiko lebih tinggi memberi peluang lebih tinggi bila lainnya sama", () => {
    const sorted = [...sim.rute].sort((a: any, b: any) => a.riwayat_telat_rute - b.riwayat_telat_rute);
    const lo = sorted[0], hi = sorted[sorted.length - 1];
    if (Math.abs(hi.km_model - lo.km_model) < 50) expect(P({ route_id: hi.route_id })).toBeGreaterThan(P({ route_id: lo.route_id }));
    expect(coefOf("riwayat_telat_rute")).toBeGreaterThan(0);
  });

  it("ambang tingkat risiko tepat di 40% dan 60%", () => {
    expect(riskLevel(0.399)).toBe("aman");
    expect(riskLevel(0.4)).toBe("waspada");
    expect(riskLevel(0.599)).toBe("waspada");
    expect(riskLevel(0.6)).toBe("kritis");
  });
});

describe("saran skenario lebih aman", () => {
  it("tidak pernah menaikkan risiko dan hanya menyebut tuas yang menurunkan risiko", () => {
    for (const r of sim.rute) for (const wd of [0, 4, 6]) for (const exp of [2, 16, 28]) for (const age of [1, 6, 12]) {
      const x = { ...base, route_id: r.route_id, weekday: wd, experience: exp, truck_age: age };
      const s = saferScenario(sim, x);
      expect(s.p).toBeLessThanOrEqual(s.base + 1e-12);
      if (exp >= 20) expect(s.text).not.toMatch(/sopir/);
      if (age <= 3) expect(s.text).not.toMatch(/truk berumur/);
    }
  });

  it("menyarankan pindah hari hanya bila hari itu memang lebih berisiko", () => {
    const fri = saferScenario(sim, { ...base, weekday: 4 });
    if (coefOf("hari_jumat") > 0) expect(fri.text).toMatch(/Jumat/);
    const tue = saferScenario(sim, { ...base, weekday: 1 });
    expect(tue.text).not.toMatch(/berangkat/);
  });
});

describe("hasil analisis cerdas konsisten", () => {
  const a = data.analisis.prediksi_telat;
  it("matriks konfusi cocok dengan metrik dan jumlah data uji", () => {
    const { tn, fp, fn, tp } = a.matriks_konfusi;
    const n = tn + fp + fn + tp;
    expect(n).toBe(a.data_uji.n);
    expect(((tn + tp) / n) * 100).toBeCloseTo(a.metrik.akurasi, 0);
    expect((tp / (tp + fp)) * 100).toBeCloseTo(a.metrik.presisi, 0);
    expect((tp / (tp + fn)) * 100).toBeCloseTo(a.metrik.recall, 0);
    expect(a.metrik.auc).toBeGreaterThan(0.5);
    expect(a.metrik.akurasi).toBeGreaterThan(a.metrik.akurasi_baseline);
  });

  it("data uji setelah data latih (tidak bocor)", () => {
    expect(a.data_uji.dari > a.data_latih.sampai).toBe(true);
  });

  it("risiko rute terurut dari prediksi tertinggi", () => {
    const p = a.risiko_rute.map((r: any) => r.prediksi_pct);
    expect(p).toEqual([...p].sort((x: number, y: number) => y - x));
  });

  it("ramalan berada di dalam rentangnya", () => {
    for (const r of data.analisis.peramalan.prediksi) {
      expect(r.bawah).toBeLessThanOrEqual(r.prediksi);
      expect(r.prediksi).toBeLessThanOrEqual(r.atas);
    }
  });

  it("truk anomali BBM tepat yang z ≤ −2,5", () => {
    const b = data.analisis.anomali_bbm;
    for (const t of b.truk) expect(t.anomali).toBe(t.z <= -2.5);
    expect(b.truk.filter((t: any) => t.anomali).length).toBe(b.jumlah_anomali);
    for (const t of b.truk.filter((x: any) => x.anomali)) expect(t.kml).toBeLessThan(b.median_kml);
  });

  it("nama klaster unik dan sesuai ciri pusatnya", () => {
    const k = data.analisis.segmentasi_rute.klaster;
    expect(new Set(k.map((x: any) => x.nama)).size).toBe(k.length);
    const by = (n: string) => k.find((x: any) => x.nama === n);
    const otd = k.map((x: any) => x.tepat_waktu_pct);
    expect(by("Rawan terlambat").tepat_waktu_pct).toBe(Math.min(...otd));
    const rest = k.filter((x: any) => x.nama !== "Rawan terlambat");
    expect(by("Bernilai tinggi").pendapatan_per_km).toBe(Math.max(...rest.map((x: any) => x.pendapatan_per_km)));
    const total = k.reduce((s: number, x: any) => s + x.jumlah_rute, 0);
    expect(total).toBe(data.analisis.segmentasi_rute.rute.length);
  });
});

describe("rekomendasi konsisten", () => {
  const recs = data.rekomendasi;
  it("ID unik, urut skor, dan prioritas sesuai peringkat", () => {
    expect(new Set(recs.map((r: any) => r.id)).size).toBe(recs.length);
    const s = recs.map((r: any) => r.skor);
    expect(s).toEqual([...s].sort((x: number, y: number) => y - x));
    recs.forEach((r: any, i: number) => expect(r.prioritas).toBe(i < 4 ? "Tinggi" : i < 9 ? "Sedang" : "Rendah"));
    for (const r of recs) { expect(r.skor).toBeGreaterThan(0); expect(r.skor).toBeLessThanOrEqual(100); }
  });

  it("rute pada rekomendasi jadwal adalah rute berisiko tertinggi dengan data cukup", () => {
    const top = data.analisis.prediksi_telat.risiko_rute.filter((r: any) => r.pengiriman >= 30).slice(0, 4).map((r: any) => r.rute);
    const targets = recs.filter((r: any) => r.kategori === "Jadwal & rute").map((r: any) => r.target);
    expect([...targets].sort()).toEqual([...top].sort());
  });

  it("rekomendasi BBM hanya untuk truk yang benar-benar anomali", () => {
    const anom = new Set(data.analisis.anomali_bbm.truk.filter((t: any) => t.anomali).map((t: any) => `Truk ${t.truk}`));
    for (const r of recs.filter((x: any) => x.kategori === "Armada & BBM")) expect(anom.has(r.target)).toBe(true);
  });

  it("rekomendasi kapasitas memakai bulan puncak ramalan", () => {
    const peak = [...data.analisis.peramalan.prediksi].sort((a: any, b: any) => b.prediksi - a.prediksi)[0];
    const cap = recs.find((r: any) => r.kategori === "Kapasitas");
    expect(cap.alasan).toContain(`${peak.prediksi}`.replace(/\.0$/, ""));
  });
});

describe("status KPI", () => {
  it("status aman, waspada, kritis dihitung dari nilai, target, dan arah yang benar", () => {
    for (const k of data.kpi) {
      const up = k.arah_baik === "naik";
      const ok = up ? k.nilai >= k.target : k.nilai <= k.target;
      const warn = up ? k.nilai >= k.target * 0.95 : k.nilai <= k.target * 1.05;
      expect(k.status, k.id).toBe(ok ? "aman" : warn ? "waspada" : "kritis");
    }
  });
});
