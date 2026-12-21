/* eslint-disable @typescript-eslint/no-explicit-any */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Insights = any;

const Ctx = createContext<{ data: Insights | null; error: string | null }>({ data: null, error: null });

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Insights | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/insights.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(String(e)));
  }, []);
  return <Ctx.Provider value={{ data, error }}>{children}</Ctx.Provider>;
}
export const useData = () => useContext(Ctx);

/* ---------- format ---------- */
const nf = (d = 0) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
export const num = (v: number | null | undefined, d = 0) => (v == null ? "–" : nf(d).format(v));
export const usd = (v: number | null | undefined, d = 0) => (v == null ? "–" : `USD ${nf(d).format(v)}`);
export const compact = (v: number | null | undefined) => {
  if (v == null) return "–";
  const a = Math.abs(v);
  if (a >= 1e9) return `${nf(2).format(v / 1e9)} M`;
  if (a >= 1e6) return `${nf(2).format(v / 1e6)} jt`;
  if (a >= 1e3) return `${nf(1).format(v / 1e3)} rb`;
  return nf(0).format(v);
};
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const monthName = (k: string) => (k ? `${BULAN[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}` : "");
export const pctDelta = (cur?: number, prev?: number) => (cur == null || prev == null || prev === 0 ? null : ((cur - prev) / Math.abs(prev)) * 100);

/* ---------- auth demo (hanya di browser, tanpa server) ---------- */
export const DEMO_USER = { email: "manajer@lintaskargo.id", password: "logistik2024" };
const KEY = "lk_session";
let memSession: string | null = null; // cadangan bila sessionStorage diblokir browser
const store = {
  get: () => {
    try {
      return sessionStorage.getItem(KEY) ?? memSession;
    } catch {
      return memSession;
    }
  },
  set: (v: string | null) => {
    memSession = v;
    try {
      if (v == null) sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, v);
    } catch {
      /* abaikan */
    }
  },
};
export const auth = {
  get: (): { email: string; nama: string } | null => {
    try {
      return JSON.parse(store.get() || "null");
    } catch {
      return null;
    }
  },
  login: (email: string, password: string) => {
    if (email.trim().toLowerCase() === DEMO_USER.email && password === DEMO_USER.password) {
      store.set(JSON.stringify({ email: DEMO_USER.email, nama: "Manajer Operasional" }));
      return true;
    }
    return false;
  },
  logout: () => store.set(null),
};

/* ---------- small UI ---------- */
export const STATUS_LABEL: Record<string, string> = { aman: "Sesuai target", waspada: "Mendekati target", kritis: "Di bawah target" };
export const STATUS_ICON: Record<string, string> = { aman: "●", waspada: "▲", kritis: "■" };

export function Badge({ status, children }: { status: string; children?: ReactNode }) {
  return (
    <span className={`badge ${status}`}>
      {STATUS_ICON[status] ? <span aria-hidden>{STATUS_ICON[status]}</span> : null}
      {children ?? STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Delta({ cur, prev, goodUp = true, unit = "%" }: { cur?: number; prev?: number; goodUp?: boolean; unit?: string }) {
  const d = pctDelta(cur, prev);
  if (d == null) return null;
  const good = goodUp ? d >= 0 : d <= 0;
  const cls = Math.abs(d) < 0.05 ? "flat" : good ? "up" : "down";
  return (
    <span className={`delta ${cls}`}>
      {d >= 0 ? "▲" : "▼"} {num(Math.abs(d), 1)}
      {unit} vs bulan lalu
    </span>
  );
}

export function Panel({ title, meta, children, className = "", note }: { title?: ReactNode; meta?: ReactNode; children: ReactNode; className?: string; note?: ReactNode }) {
  return (
    <section className={`panel ${className}`}>
      {(title || meta) && (
        <div className="panel-h">
          {title ? <h3>{title}</h3> : <span />}
          {meta ? <span className="mono">{meta}</span> : null}
        </div>
      )}
      {children}
      {note ? <p className="note">{note}</p> : null}
    </section>
  );
}

export function PageHead({ kode, judul, desc, right }: { kode: string; judul: ReactNode; desc?: ReactNode; right?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <span className="mono" style={{ color: "var(--blue)" }}>
          {kode}
        </span>
        <h1 className="display">{judul}</h1>
        {desc ? <p>{desc}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function Tip({ active, payload, label, fmt }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tt">
      <div className="t">{label ?? payload[0]?.payload?.label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <i style={{ width: 8, height: 8, background: p.color || p.fill, display: "inline-block" }} />
          <span>{p.name}:</span>
          <b>{fmt ? fmt(p.value, p.dataKey) : num(p.value, 1)}</b>
        </div>
      ))}
    </div>
  );
}

export const AX = { stroke: "#8a8a8a", fontSize: 11, fontFamily: "JetBrains Mono, monospace" };
export const GRID = { stroke: "#ececec", vertical: false };
export const SERIES = ["#2b4eff", "#e07b39", "#1f9e89"];

export function Legend({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}>
          <i style={i.dash ? { background: "none", borderTop: `2px dashed ${i.color}`, height: 0, width: 14 } : { background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

export function Loading() {
  const { error } = useData();
  return (
    <div style={{ padding: 40 }}>
      {error ? (
        <p className="err">Data analisis gagal dimuat ({error}). Pastikan file public/data/insights.json sudah dibuat oleh pipeline Python.</p>
      ) : (
        <p className="mono muted">Memuat data analisis…</p>
      )}
    </div>
  );
}
