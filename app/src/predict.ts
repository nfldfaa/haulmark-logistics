/* eslint-disable @typescript-eslint/no-explicit-any */
// Menghitung peluang terlambat memakai koefisien regresi logistik dari pipeline Python.
// p = 1 / (1 + e^-(b0 + Σ b_i * (x_i - mean_i) / scale_i))

export type RiskInput = {
  route_id: string;
  load_type: string;
  booking: string;
  month: number; // 1-12
  weekday: number; // 0 = Senin ... 6 = Minggu
  weight_kg: number;
  truck_age: number;
  experience: number;
};

export function predictRisk(sim: any, x: RiskInput) {
  const route = sim.rute.find((r: any) => r.route_id === x.route_id) ?? sim.rute[0];
  const raw: Record<string, number> = {
    km: route.km_model ?? route.jarak_km, // model dilatih dengan jarak tempuh aktual per perjalanan
    weight_kg: x.weight_kg,
    truck_age: x.truck_age,
    experience: x.experience,
    riwayat_telat_rute: route.riwayat_telat_rute,
    musim_dingin: [12, 1, 2].includes(x.month) ? 1 : 0,
    hari_jumat: x.weekday === 4 ? 1 : 0,
    akhir_pekan: x.weekday >= 5 ? 1 : 0,
  };
  for (const t of sim.jenis_muatan.slice(1)) raw[`jenis=${t}`] = x.load_type === t ? 1 : 0;
  for (const b of sim.booking.slice(1)) raw[`booking=${b}`] = x.booking === b ? 1 : 0;
  let z = sim.intercept;
  const contrib: { fitur: string; nilai: number }[] = [];
  sim.fitur.forEach((f: string, i: number) => {
    const c = (sim.coef[i] * ((raw[f] ?? 0) - sim.mean[i])) / (sim.scale[i] || 1);
    z += c;
    contrib.push({ fitur: f, nilai: c });
  });
  const p = 1 / (1 + Math.exp(-z));
  contrib.sort((a, b) => Math.abs(b.nilai) - Math.abs(a.nilai));
  return { p, contrib, route };
}

export const FEATURE_NAME: Record<string, string> = {
  km: "Jarak rute",
  weight_kg: "Berat muatan",
  truck_age: "Umur truk",
  experience: "Pengalaman sopir",
  riwayat_telat_rute: "Riwayat telat rute",
  musim_dingin: "Musim dingin",
  hari_jumat: "Hari Jumat",
  akhir_pekan: "Akhir pekan",
};
export const featureName = (f: string) =>
  FEATURE_NAME[f] ?? f.replace("jenis=", "Jenis muatan ").replace("booking=", "Booking ");

export const riskLevel = (p: number) => (p >= 0.6 ? "kritis" : p >= 0.4 ? "waspada" : "aman");
export const riskLabel = (p: number) => (p >= 0.6 ? "Risiko tinggi" : p >= 0.4 ? "Risiko sedang" : "Risiko rendah");

export const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const joinId = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")}${a.length > 2 ? "," : ""} dan ${a[a.length - 1]}`);

/**
 * Skenario lebih aman yang dihitung dari model, bukan aturan tetap: setiap tuas (pengalaman sopir,
 * umur truk, hari berangkat) hanya diubah bila model memang menurunkan peluang telat.
 */
export function saferScenario(sim: any, x: RiskInput) {
  const P = (v: RiskInput) => predictRisk(sim, v).p;
  const base = P(x);
  let cur: RiskInput = { ...x };
  const changes: string[] = [];
  const tryLever = (next: RiskInput, text: string) => {
    if (P(next) < P(cur) - 0.005) {
      cur = next;
      changes.push(text);
    }
  };
  const expMax = sim.rentang?.experience?.[1] ?? 30;
  const expTarget = Math.min(Math.max(x.experience, 20), expMax);
  if (expTarget !== x.experience) tryLever({ ...cur, experience: expTarget }, `pakai sopir berpengalaman ${expTarget}+ tahun`);
  const ageTarget = Math.min(x.truck_age, 3);
  if (ageTarget !== x.truck_age) tryLever({ ...cur, truck_age: ageTarget }, `pakai truk berumur paling lama ${ageTarget} tahun`);
  const byDay = HARI.map((_, d) => P({ ...cur, weekday: d }));
  const min = Math.min(...byDay);
  const good = byDay.map((p, d) => (p <= min + 0.002 ? d : -1)).filter((d) => d >= 0);
  if (!good.includes(cur.weekday) && byDay[cur.weekday] > min + 0.005) {
    const text = good.length >= 5 ? `berangkat selain hari ${HARI[cur.weekday]}` : `berangkat hari ${joinId(good.map((d) => HARI[d]))}`;
    cur = { ...cur, weekday: good[0] };
    changes.push(text);
  }
  return { base, p: P(cur), changes, text: joinId(changes) };
}
