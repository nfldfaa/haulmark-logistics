import { flushSync } from "react-dom";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownRightIcon, ArrowUpRightIcon, CheckCircleIcon, InfoIcon, MinusIcon, MoonIcon, SunIcon, WarningCircleIcon, WarningIcon,
} from "@phosphor-icons/react";

export type Insights = any;

/* =========================================================
   Data
   ========================================================= */
const DataCtx = createContext<{ data: Insights | null; error: string | null }>({ data: null, error: null });

export function DataProvider({ children, initial = null }: { children: ReactNode; initial?: Insights | null }) {
  const [data, setData] = useState<Insights | null>(initial);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (initial) return;
    fetch(`${import.meta.env.BASE_URL}data/insights.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(String(e)));
  }, []);
  // tutup layar pemuatan awal (index.html) begitu data siap atau gagal
  useEffect(() => {
    if (data || error) (window as unknown as { __splashDone?: () => void }).__splashDone?.();
  }, [data, error]);
  return <DataCtx.Provider value={{ data, error }}>{children}</DataCtx.Provider>;
}
export const useData = () => useContext(DataCtx);

/* =========================================================
   Penyimpanan aman (bisa diblokir di beberapa browser)
   ========================================================= */
const mem: Record<string, string | null> = {};
export const safeStore = (kind: "local" | "session") => ({
  get(k: string) {
    try {
      return (kind === "local" ? localStorage : sessionStorage).getItem(k) ?? mem[k] ?? null;
    } catch {
      return mem[k] ?? null;
    }
  },
  set(k: string, v: string | null) {
    mem[k] = v;
    try {
      const s = kind === "local" ? localStorage : sessionStorage;
      if (v == null) s.removeItem(k);
      else s.setItem(k, v);
    } catch {
      /* diabaikan */
    }
  },
});
const local = safeStore("local");
const session = safeStore("session");

/* =========================================================
   Tema terang / gelap
   ========================================================= */
type Theme = "light" | "dark";
const ThemeCtx = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => {} });

function initialTheme(): Theme {
  const saved = local.get("lk_theme");
  return saved === "dark" ? "dark" : "light"; // default terang, sama seperti landing
}

export function ThemeProvider({ children, initial }: { children: ReactNode; initial?: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial ?? initialTheme);
  useEffect(() => {
    local.set("lk_theme", theme);
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);

export function ThemeButton() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (reduce) return toggle();
    if (!d.startViewTransition) {
      const app = e.currentTarget.closest(".app, .deck");
      app?.classList.add("theme-fade");
      toggle();
      window.setTimeout(() => app?.classList.remove("theme-fade"), 400);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = d.startViewTransition(() => flushSync(toggle));
    t.ready
      .then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 520, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
  };
  return (
    <button className="icon-btn" onClick={onClick} aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"} title={dark ? "Mode terang" : "Mode gelap"}>
      <span className="theme-ic" key={theme}>{dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}</span>
    </button>
  );
}

/* warna grafik per tema (palet kategori divalidasi untuk buta warna) */
const PALETTE = {
  light: {
    accent: "#2b4eff", s2: "#e07b39", s3: "#1f9e89", ink: "#1a1a1a", text2: "#5c5c5c", text3: "#8a8a8a",
    muted: "#cfcfcf", grid: "#ececec", axis: "#cfcfcf", cursor: "rgba(26,26,26,0.04)", surface: "#ffffff",
    bad: "#d7263d", good: "#1b8a3a", ref: "#1a1a1a", band: "#2b4eff",
  },
  dark: {
    accent: "#5b78ff", s2: "#e4752f", s3: "#1fa88e", ink: "#f2f2f2", text2: "#a3a3a3", text3: "#7a7a7a",
    muted: "#3a3a3a", grid: "#232323", axis: "#333333", cursor: "rgba(255,255,255,0.04)", surface: "#111111",
    bad: "#ff6b7f", good: "#34c76f", ref: "#a3a3a3", band: "#5b78ff",
  },
};
export function useChart() {
  const { theme } = useTheme();
  return useMemo(() => {
    const c = PALETTE[theme];
    return {
      ...c,
      series: [c.accent, c.s2, c.s3],
      AX: { fill: c.text3, fontSize: 10, fontFamily: "JetBrains Mono, monospace" },
      GRID: { stroke: c.grid, vertical: false },
      axisLine: { stroke: c.axis },
    };
  }, [theme]);
}

/* =========================================================
   Format angka & tanggal (id-ID)
   ========================================================= */
const nf = (d = 0) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
export const num = (v: number | null | undefined, d = 0) => (v == null ? "–" : nf(d).format(v));
export const usd = (v: number | null | undefined, d = 0) => (v == null ? "–" : `${v < 0 ? "-" : ""}$${nf(d).format(Math.abs(v))}`);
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

/* =========================================================
   Login demo (hanya di browser, tanpa server)
   ========================================================= */
export const DEMO_USER = { email: "manajer@haulmark.id", password: "logistik2024" };
const KEY = "lk_session";
export const auth = {
  get: (): { email: string; nama: string } | null => {
    try {
      return JSON.parse(session.get(KEY) || "null");
    } catch {
      return null;
    }
  },
  login: (email: string, password: string) => {
    if (email.trim().toLowerCase() === DEMO_USER.email && password === DEMO_USER.password) {
      session.set(KEY, JSON.stringify({ email: DEMO_USER.email, nama: "Manajer Operasional" }));
      session.set("lk_notice", "1");
      return true;
    }
    return false;
  },
  logout: () => session.set(KEY, null),
  /** pop up sumber data tampil sekali tepat setelah login */
  hasNotice: () => session.get("lk_notice") === "1",
  clearNotice: () => session.set("lk_notice", null),
};
export const prefs = local;

/* =========================================================
   Komponen UI kecil
   ========================================================= */
export const STATUS_LABEL: Record<string, string> = { aman: "Sesuai target", waspada: "Mendekati target", kritis: "Di bawah target", info: "Info" };
const STATUS_ICON: Record<string, ReactNode> = {
  aman: <CheckCircleIcon size={14} weight="fill" />,
  waspada: <WarningIcon size={14} weight="fill" />,
  kritis: <WarningCircleIcon size={14} weight="fill" />,
  info: <InfoIcon size={14} weight="fill" />,
};

/** jumlah desimal tampilan untuk tiap KPI */
export const kdec = (k: any) => (k.satuan.includes("$") ? (k.id === "fuel_km" ? 3 : 2) : k.satuan === "%" || k.satuan === "km/L" ? 1 : 0);
export const STATUS_OPTS = [
  { value: "aman", label: "Sesuai target" },
  { value: "waspada", label: "Mendekati target" },
  { value: "kritis", label: "Di bawah target" },
];

export function Badge({ status, children, icon = true }: { status: string; children?: ReactNode; icon?: boolean }) {
  return (
    <span className={`badge ${status}`}>
      {icon && STATUS_ICON[status]}
      {children ?? STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Delta({ cur, prev, goodUp = true, suffix = "vs bulan lalu" }: { cur?: number; prev?: number; goodUp?: boolean; suffix?: string }) {
  const d = pctDelta(cur, prev);
  if (d == null) return null;
  const flat = Math.abs(d) < 0.05;
  const good = goodUp ? d >= 0 : d <= 0;
  const cls = flat ? "flat" : good ? "up" : "down";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <span className={`delta ${cls}`}>
        {flat ? <MinusIcon size={12} weight="bold" /> : d > 0 ? <ArrowUpRightIcon size={12} weight="bold" /> : <ArrowDownRightIcon size={12} weight="bold" />}
        {num(Math.abs(d), 1)}%
      </span>
      {suffix && <span className="d">{suffix}</span>}
    </span>
  );
}

export function Panel({
  title, sub, icon, right, children, className = "", note, style,
}: { title?: ReactNode; sub?: ReactNode; icon?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; note?: ReactNode; style?: React.CSSProperties }) {
  return (
    <section className={`panel ${className}`} style={style}>
      {(title || right) && (
        <div className="panel-h">
          <div className="ttl">
            {icon && <span className="ic">{icon}</span>}
            <div>
              {title && <h3>{title}</h3>}
              {sub && <div className="sub">{sub}</div>}
            </div>
          </div>
          {right}
        </div>
      )}
      {children}
      {note ? (
        <p className="note">
          <InfoIcon size={14} />
          <span>{note}</span>
        </p>
      ) : null}
    </section>
  );
}

export function PageHead({ icon, kicker, judul, desc, right }: { icon?: ReactNode; kicker: string; judul: ReactNode; desc?: ReactNode; right?: ReactNode }) {
  return (
    <div className="page-head">
      <div style={{ minWidth: 0 }}>
        <span className="kicker">
          {icon}
          {kicker}
        </span>
        <h1>{typeof judul === "string" ? <>{judul.split(" ").slice(0, -1).join(" ")} <span className="hl">{judul.split(" ").slice(-1)[0]}</span></> : judul}</h1>
        {desc ? <p>{desc}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, unit, icon, children, hero = false }: { label: ReactNode; value: ReactNode; unit?: ReactNode; icon?: ReactNode; children?: ReactNode; hero?: boolean }) {
  return (
    <div className={`stat ${hero ? "lead" : ""}`}>
      <div className="top">
        <span className="lbl">{label}</span>
        {icon && <span className="ic">{icon}</span>}
      </div>
      <span className="v">
        {value}
        {unit ? <small>{unit}</small> : null}
      </span>
      {children}
    </div>
  );
}

export function Seg<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tip({ active, payload, label, fmt, lbl }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tt">
      <div className="t">{lbl ? lbl(payload[0]?.payload) : label ?? payload[0]?.payload?.label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <i style={{ width: 8, height: 8, borderRadius: 2, background: p.color || p.fill, display: "inline-block" }} />
          <span>{p.name}:</span>
          <b>{fmt ? fmt(p.value, p.dataKey) : num(p.value, 1)}</b>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}>
          <i style={i.dash ? { background: "none", borderTop: `2px dashed ${i.color}`, height: 0, width: 14, borderRadius: 0 } : { background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

export function Loading() {
  const { error } = useData();
  return (
    <div className="empty">
      {error ? (
        <span className="err">Data analisis gagal dimuat ({error}). Pastikan file public/data/insights.json sudah dibuat oleh pipeline Python.</span>
      ) : (
        <span className="loader" role="status">
          <span className="brand-mark" aria-hidden />
          <span className="loader-bar" aria-hidden><i /></span>
          <span className="loader-t">Memuat data analisis…</span>
        </span>
      )}
    </div>
  );
}
