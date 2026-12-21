/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  BellIcon, CheckCircleIcon, ClockIcon, DatabaseIcon, LinkIcon, MapPinIcon, PackageIcon, PulseIcon, TruckIcon, WarningIcon,
} from "@phosphor-icons/react";
import { Badge, num, PageHead, Panel, Stat, useData } from "../lib";
import { DataTable, uniq } from "../table";
import { TABEL } from "./catalog";

const UNIT: Record<string, string> = { Active: "Aktif", Maintenance: "Perawatan", Inactive: "Nonaktif" };
const unitLabel = (v: string) => UNIT[v] ?? v;
const tgl = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export default function Monitoring() {
  const { data } = useData();
  const m = data.monitoring;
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
        desc={`Pengiriman terbaru, posisi terakhir armada, peringatan, dan kesehatan data. Jendela pemantauan ${tgl(w.dari)} sampai ${tgl(w.sampai)}.`}
      />
      <div className="grid g4">
        <Stat label="Pengiriman 30 hari" value={num(w.pengiriman)} icon={<PackageIcon size={18} weight="bold" />}>
          <span className="d">{num(w.tepat_waktu_pct, 1)}% tepat waktu</span>
        </Stat>
        <Stat label="Terlambat (60 terakhir)" value={late} unit={`/ ${m.pengiriman_terbaru.length}`} icon={<ClockIcon size={18} weight="bold" />}>
          <span className="d">Dari daftar pengiriman terbaru</span>
        </Stat>
        <Stat label="Armada" value={num(fleet)} unit="truk" icon={<TruckIcon size={18} weight="bold" />}>
          <span className="d">{m.status_armada.map((s: any) => `${unitLabel(s.status)} ${s.jumlah}`).join(" · ")}</span>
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

      <Panel title="Pengiriman terbaru" sub={`${m.pengiriman_terbaru.length} pengiriman terakhir`} icon={<PackageIcon size={18} />} note="Selisih positif berarti tiba setelah jadwal. Detensi adalah lama truk menunggu bongkar.">
        <DataTable
          rows={m.pengiriman_terbaru}
          rowKey={(r: any) => r.trip}
          search={(r: any) => `${r.trip} ${r.rute} ${r.truk} ${r.sopir ?? ""} ${r.jenis}`}
          searchLabel="Cari trip, rute, truk, sopir"
          wideSearch
          pageSize={10}
          filters={[
            { label: "Status", options: [{ value: "Tepat waktu", label: "Tepat waktu" }, { value: "Terlambat", label: "Terlambat" }], test: (r: any, v) => r.status === v },
            { label: "Jenis", options: uniq(m.pengiriman_terbaru, (r: any) => r.jenis), test: (r: any, v) => r.jenis === v },
            { label: "Selisih", options: [{ value: "awal", label: "Lebih cepat / tepat" }, { value: "2", label: "Telat ≤ 2 jam" }, { value: "6", label: "Telat 2–6 jam" }, { value: "lama", label: "Telat > 6 jam" }], test: (r: any, v) => (v === "awal" ? r.selisih_menit <= 0 : v === "2" ? r.selisih_menit > 0 && r.selisih_menit <= 120 : v === "6" ? r.selisih_menit > 120 && r.selisih_menit <= 360 : r.selisih_menit > 360) },
          ]}
          cols={[
            { key: "trip", label: "Trip", sort: (r: any) => r.trip, render: (r: any) => <span className="code">{r.trip}</span> },
            { key: "rute", label: "Rute", nowrap: true, sort: (r: any) => r.rute },
            { key: "truk", label: "Truk", sort: (r: any) => r.truk },
            { key: "jenis", label: "Jenis", sort: (r: any) => r.jenis },
            { key: "jadwal", label: "Jadwal tiba", nowrap: true, sort: (r: any) => r.jadwal },
            { key: "aktual", label: "Aktual", nowrap: true, sort: (r: any) => r.aktual },
            { key: "selisih", label: "Selisih", num: true, sort: (r: any) => r.selisih_menit, render: (r: any) => <span style={{ color: r.selisih_menit > 0 ? "var(--bad)" : "var(--good)", fontWeight: 600 }}>{r.selisih_menit > 0 ? "+" : ""}{num(r.selisih_menit)} mnt</span> },
            { key: "detensi", label: "Detensi", num: true, sort: (r: any) => r.detensi_menit, render: (r: any) => `${num(r.detensi_menit)} mnt` },
            { key: "status", label: "Status", sort: (r: any) => r.status, render: (r: any) => <Badge status={r.status === "Terlambat" ? "kritis" : "aman"}>{r.status}</Badge> },
          ]}
          empty="Tidak ada pengiriman yang cocok dengan filter."
        />
      </Panel>

      <div className="grid g2">
        <Panel title="Posisi terakhir armada" sub="Dari event muat/bongkar terakhir tiap truk" icon={<MapPinIcon size={18} />} note="Dataset tidak memuat GPS, jadi posisi diambil dari lokasi event terakhir setiap truk.">
          <DataTable
            fill
            maxHeight={320}
            rows={m.posisi_armada}
            rowKey={(p: any) => p.truk}
            search={(p: any) => `${p.truk} ${p.kota} ${p.state}`}
            searchLabel="Cari truk atau kota"
            filters={[
              { label: "Status unit", options: uniq(m.posisi_armada, (p: any) => p.status_unit).map((o) => ({ ...o, label: unitLabel(o.value) })), test: (p: any, v) => p.status_unit === v },
              { label: "Negara bagian", options: uniq(m.posisi_armada, (p: any) => p.state), test: (p: any, v) => p.state === v },
              { label: "Aktivitas", options: [{ value: "Pickup", label: "Muat" }, { value: "Delivery", label: "Bongkar" }], test: (p: any, v) => p.aktivitas === v },
            ]}
            cols={[
              { key: "truk", label: "Truk", sort: (p: any) => p.truk, render: (p: any) => <b>{p.truk}</b> },
              { key: "lokasi", label: "Lokasi", nowrap: true, sort: (p: any) => p.kota, render: (p: any) => `${p.kota}, ${p.state}` },
              { key: "akt", label: "Aktivitas", render: (p: any) => (p.aktivitas === "Delivery" ? "Bongkar" : p.aktivitas === "Pickup" ? "Muat" : p.aktivitas) },
              { key: "waktu", label: "Waktu", nowrap: true, sort: (p: any) => p.waktu },
              { key: "status", label: "Status", sort: (p: any) => p.status_unit, render: (p: any) => <Badge status={/active/i.test(p.status_unit) ? "aman" : /maint/i.test(p.status_unit) ? "waspada" : "info"}>{unitLabel(p.status_unit)}</Badge> },
            ]}
          />
        </Panel>
        <Panel title="Kualitas data" sub="Dicek setiap kali pipeline dijalankan" icon={<DatabaseIcon size={18} />}>
          <DataTable
            maxHeight="none"
            compact
            rows={m.kualitas_data}
            rowKey={(t: any) => t.tabel}
            search={(t: any) => t.tabel}
            searchLabel="Cari tabel"
            filters={[
              { label: "Jenis", options: [{ value: "Master", label: "Master" }, { value: "Transaksi", label: "Transaksi" }, { value: "Kejadian", label: "Kejadian" }], test: (t: any, v) => TABEL[t.tabel]?.[0] === v },
              { label: "Kondisi", options: [{ value: "bersih", label: "Bersih" }, { value: "masalah", label: "Ada masalah" }], test: (t: any, v) => (v === "bersih") === (!t.duplikat_kunci && !t.sel_kosong_pct) },
            ]}
            cols={[
              { key: "tabel", label: "Tabel", sort: (t: any) => t.tabel, render: (t: any) => <span className="code">{t.tabel}</span> },
              { key: "baris", label: "Baris", num: true, sort: (t: any) => t.baris, render: (t: any) => num(t.baris) },
              { key: "kosong", label: "Sel kosong", num: true, sort: (t: any) => t.sel_kosong_pct, render: (t: any) => `${num(t.sel_kosong_pct, 2)}%` },
              { key: "dup", label: "Duplikat ID", num: true, sort: (t: any) => t.duplikat_kunci, render: (t: any) => (t.duplikat_kunci ? <Badge status="kritis">{t.duplikat_kunci}</Badge> : "0") },
            ]}
          />
          <div className="mini-h">Integritas relasi antartabel</div>
          <ul className="checks">
            {m.integritas_relasi.map((c: any) => (
              <li key={c.cek} className={c.jumlah ? "bad" : "ok"}>
                {c.jumlah ? <WarningIcon size={16} weight="fill" /> : <CheckCircleIcon size={16} weight="fill" />}
                <span>{c.cek}</span>
                <b>{c.jumlah ? `${num(c.jumlah)} baris` : "Utuh"}</b>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
