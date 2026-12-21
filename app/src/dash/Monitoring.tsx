/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Badge, num, PageHead, Panel, useData } from "../lib";

export default function Monitoring() {
  const { data } = useData();
  const m = data.monitoring;
  const [status, setStatus] = useState("semua");
  const [q, setQ] = useState("");
  const rows = useMemo(
    () =>
      m.pengiriman_terbaru.filter(
        (r: any) =>
          (status === "semua" || r.status === status) &&
          (!q || `${r.trip} ${r.rute} ${r.truk} ${r.sopir}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [m, status, q],
  );
  const w = m.jendela_30_hari;
  const late = m.pengiriman_terbaru.filter((r: any) => r.status === "Terlambat").length;
  const orphanTotal = m.integritas_relasi.reduce((a: number, b: any) => a + b.jumlah, 0);

  return (
    <>
      <PageHead
        kode="04 / Data Monitoring"
        judul={<>Monitoring <span className="hl">data</span></>}
        desc={`Pengiriman terbaru, posisi terakhir armada, peringatan, dan kesehatan data. Jendela pemantauan: ${w.dari} s.d. ${w.sampai}.`}
      />
      <div className="grid g4">
        <div className="stat">
          <span className="mono muted">Pengiriman 30 hari</span>
          <span className="v">{num(w.pengiriman)}</span>
          <span className="d">{num(w.tepat_waktu_pct, 1)}% tepat waktu</span>
        </div>
        <div className="stat">
          <span className="mono muted">Terlambat di daftar terbaru</span>
          <span className="v">{late}<small>/ {m.pengiriman_terbaru.length}</small></span>
          <span className="d">60 pengiriman terakhir</span>
        </div>
        <div className="stat">
          <span className="mono muted">Status armada</span>
          <span className="v">{num(m.status_armada.reduce((a: number, b: any) => a + b.jumlah, 0))}<small>truk</small></span>
          <span className="d">{m.status_armada.map((s: any) => `${s.status} ${s.jumlah}`).join(" · ")}</span>
        </div>
        <div className={`stat ${orphanTotal ? "" : ""}`}>
          <span className="mono muted">Relasi data bermasalah</span>
          <span className="v">{num(orphanTotal)}<small>baris</small></span>
          <span className="d">{orphanTotal ? "Perlu dicek sebelum analisis" : "Semua relasi antartabel utuh"}</span>
        </div>
      </div>

      <Panel title="Peringatan" meta="dibuat otomatis dari aturan">
        <div style={{ display: "grid", gap: 10 }}>
          {m.peringatan.map((a: any, i: number) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 14, alignItems: "start", padding: "10px 0", borderTop: i ? "1px solid #eee" : 0 }}>
              <Badge status={a.level}>{a.level === "kritis" ? "Kritis" : a.level === "waspada" ? "Waspada" : "Info"}</Badge>
              <div>
                <div style={{ fontWeight: 600 }}>{a.judul}</div>
                <div className="muted" style={{ fontSize: 13 }}>{a.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="Pengiriman terbaru"
        meta={`${rows.length} baris`}
        note="Selisih positif berarti tiba setelah jadwal. Detensi adalah lama truk menunggu bongkar."
      >
        <div className="filters" style={{ marginBottom: 12 }}>
          <label className="mono muted" htmlFor="st">Status</label>
          <select id="st" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="semua">Semua</option>
            <option>Tepat waktu</option>
            <option>Terlambat</option>
          </select>
          <input aria-label="Cari" placeholder="Cari trip, rute, truk, sopir…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 240 }} />
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Trip</th><th>Rute</th><th>Truk</th><th>Jenis</th><th>Jadwal tiba</th><th>Aktual</th>
                <th className="num">Selisih</th><th className="num">Detensi</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r: any) => (
                <tr key={r.trip}>
                  <td className="mono">{r.trip}</td>
                  <td>{r.rute}</td>
                  <td>{r.truk}</td>
                  <td>{r.jenis}</td>
                  <td>{r.jadwal}</td>
                  <td>{r.aktual}</td>
                  <td className="num">{r.selisih_menit > 0 ? "+" : ""}{num(r.selisih_menit)} mnt</td>
                  <td className="num">{num(r.detensi_menit)} mnt</td>
                  <td><Badge status={r.status === "Terlambat" ? "kritis" : "aman"}>{r.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid g2">
        <Panel title="Posisi terakhir armada" meta="dari event terakhir tiap truk" note="Dataset tidak memuat GPS. Posisi diambil dari lokasi event pickup atau delivery terakhir setiap truk.">
          <div className="tbl-wrap" style={{ maxHeight: 340 }}>
            <table className="tbl">
              <thead><tr><th>Truk</th><th>Lokasi</th><th>Aktivitas</th><th>Waktu</th><th>Status unit</th></tr></thead>
              <tbody>
                {m.posisi_armada.map((p: any) => (
                  <tr key={p.truk}>
                    <td><b>{p.truk}</b></td>
                    <td>{p.kota}, {p.state}</td>
                    <td>{p.aktivitas === "Delivery" ? "Bongkar" : p.aktivitas === "Pickup" ? "Muat" : p.aktivitas}</td>
                    <td className="mono">{p.waktu}</td>
                    <td>{p.status_unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Kualitas data" meta="dicek setiap pipeline berjalan">
          <div className="tbl-wrap" style={{ maxHeight: 340 }}>
            <table className="tbl">
              <thead><tr><th>Tabel</th><th className="num">Baris</th><th className="num">Kolom</th><th className="num">Sel kosong</th><th className="num">Duplikat ID</th></tr></thead>
              <tbody>
                {m.kualitas_data.map((t: any) => (
                  <tr key={t.tabel}>
                    <td className="mono">{t.tabel}</td>
                    <td className="num">{num(t.baris)}</td>
                    <td className="num">{t.kolom}</td>
                    <td className="num">{num(t.sel_kosong_pct, 2)}%</td>
                    <td className="num">{t.duplikat_kunci ? <b style={{ color: "var(--bad)" }}>{t.duplikat_kunci}</b> : 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mono muted" style={{ margin: "16px 0 8px" }}>Integritas relasi</div>
          <table className="tbl">
            <tbody>
              {m.integritas_relasi.map((c: any) => (
                <tr key={c.cek}><td>{c.cek}</td><td className="num">{c.jumlah ? <Badge status="waspada">{c.jumlah}</Badge> : <Badge status="aman">0</Badge>}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
