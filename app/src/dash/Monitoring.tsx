/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import {
  BellIcon, ClockIcon, DatabaseIcon, LinkIcon, MagnifyingGlassIcon, MapPinIcon, PackageIcon, PulseIcon, TruckIcon, WarningIcon,
} from "@phosphor-icons/react";
import { Badge, num, PageHead, Panel, Seg, Stat, useData } from "../lib";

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
  const fleet = m.status_armada.reduce((a: number, b: any) => a + b.jumlah, 0);

  return (
    <>
      <PageHead
        icon={<PulseIcon size={14} weight="fill" />}
        kicker="Data Monitoring"
        judul="Monitoring data"
        desc={`Pengiriman terbaru, posisi terakhir armada, peringatan, dan kesehatan data. Jendela pemantauan ${w.dari} s.d. ${w.sampai}.`}
      />
      <div className="grid g4">
        <Stat label="Pengiriman 30 hari" value={num(w.pengiriman)} icon={<PackageIcon size={18} weight="bold" />}>
          <span className="d">{num(w.tepat_waktu_pct, 1)}% tepat waktu</span>
        </Stat>
        <Stat label="Terlambat (60 terakhir)" value={late} unit={`/ ${m.pengiriman_terbaru.length}`} icon={<ClockIcon size={18} weight="bold" />}>
          <span className="d">Dari daftar pengiriman terbaru</span>
        </Stat>
        <Stat label="Armada" value={num(fleet)} unit="truk" icon={<TruckIcon size={18} weight="bold" />}>
          <span className="d">{m.status_armada.map((s: any) => `${s.status} ${s.jumlah}`).join(" · ")}</span>
        </Stat>
        <Stat label="Relasi data bermasalah" value={num(orphanTotal)} unit="baris" icon={<LinkIcon size={18} weight="bold" />}>
          <span className="d">{orphanTotal ? "Perlu dicek sebelum analisis" : "Semua relasi antartabel utuh"}</span>
        </Stat>
      </div>

      <Panel title="Peringatan" sub="Dibuat otomatis dari aturan pemantauan" icon={<BellIcon size={18} />}>
        <div className="list">
          {m.peringatan.map((a: any, i: number) => (
            <div key={i} className="list-item">
              <span className="ic" style={{ background: a.level === "kritis" ? "var(--bad-soft)" : a.level === "waspada" ? "var(--warn-soft)" : "var(--surface-2)", color: a.level === "kritis" ? "var(--bad)" : a.level === "waspada" ? "var(--warn)" : "var(--text-2)" }}>
                <WarningIcon size={16} weight="fill" />
              </span>
              <span>
                <div className="t">{a.judul}</div>
                <div className="s">{a.detail}</div>
              </span>
              <Badge status={a.level}>{a.level === "kritis" ? "Kritis" : a.level === "waspada" ? "Waspada" : "Info"}</Badge>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="Pengiriman terbaru"
        sub={`${rows.length} dari ${m.pengiriman_terbaru.length} pengiriman`}
        icon={<PackageIcon size={18} />}
        right={
          <div className="toolbar">
            <Seg label="Filter status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua" }, { value: "Tepat waktu", label: "Tepat waktu" }, { value: "Terlambat", label: "Terlambat" }]} />
            <label className="search">
              <MagnifyingGlassIcon size={16} />
              <input className="input" aria-label="Cari pengiriman" placeholder="Cari trip, rute, truk, sopir" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
        }
        note="Selisih positif berarti tiba setelah jadwal. Detensi adalah lama truk menunggu bongkar."
      >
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
                  <td className="code">{r.trip}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.rute}</td>
                  <td>{r.truk}</td>
                  <td>{r.jenis}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.jadwal}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.aktual}</td>
                  <td className="num" style={{ color: r.selisih_menit > 0 ? "var(--bad)" : "var(--good)", fontWeight: 600 }}>{r.selisih_menit > 0 ? "+" : ""}{num(r.selisih_menit)} mnt</td>
                  <td className="num">{num(r.detensi_menit)} mnt</td>
                  <td><Badge status={r.status === "Terlambat" ? "kritis" : "aman"}>{r.status}</Badge></td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={9} className="empty">Tidak ada pengiriman yang cocok dengan filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid g2">
        <Panel title="Posisi terakhir armada" sub="Dari event muat/bongkar terakhir tiap truk" icon={<MapPinIcon size={18} />} note="Dataset tidak memuat GPS, jadi posisi diambil dari lokasi event terakhir setiap truk.">
          <div className="tbl-wrap" style={{ maxHeight: 360 }}>
            <table className="tbl">
              <thead><tr><th>Truk</th><th>Lokasi</th><th>Aktivitas</th><th>Waktu</th><th>Status</th></tr></thead>
              <tbody>
                {m.posisi_armada.map((p: any) => (
                  <tr key={p.truk}>
                    <td><b>{p.truk}</b></td>
                    <td style={{ whiteSpace: "nowrap" }}>{p.kota}, {p.state}</td>
                    <td>{p.aktivitas === "Delivery" ? "Bongkar" : p.aktivitas === "Pickup" ? "Muat" : p.aktivitas}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{p.waktu}</td>
                    <td><Badge status={/active/i.test(p.status_unit) ? "aman" : /maint/i.test(p.status_unit) ? "waspada" : "info"}>{p.status_unit}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Kualitas data" sub="Dicek setiap kali pipeline dijalankan" icon={<DatabaseIcon size={18} />}>
          <div className="tbl-wrap" style={{ maxHeight: 250 }}>
            <table className="tbl">
              <thead><tr><th>Tabel</th><th className="num">Baris</th><th className="num">Sel kosong</th><th className="num">Duplikat ID</th></tr></thead>
              <tbody>
                {m.kualitas_data.map((t: any) => (
                  <tr key={t.tabel}>
                    <td className="code">{t.tabel}</td>
                    <td className="num">{num(t.baris)}</td>
                    <td className="num">{num(t.sel_kosong_pct, 2)}%</td>
                    <td className="num">{t.duplikat_kunci ? <Badge status="kritis">{t.duplikat_kunci}</Badge> : 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, margin: "16px 0 8px" }}>Integritas relasi</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {m.integritas_relasi.map((c: any) => (
              <Badge key={c.cek} status={c.jumlah ? "waspada" : "aman"}>{c.cek}: {c.jumlah}</Badge>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
