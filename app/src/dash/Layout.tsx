import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpenIcon, BrainIcon, CalendarBlankIcon, CaretRightIcon, ChartBarIcon, GaugeIcon, LightbulbIcon, ListIcon,
  PulseIcon, SidebarSimpleIcon, SignOutIcon, SquaresFourIcon, WarningIcon, XIcon,
} from "@phosphor-icons/react";
import { auth, Loading, monthName, prefs, ThemeButton, useData } from "../lib";
import { Brand } from "../pages/Landing";

type Item = { to: string; label: string; full: string; icon: (active: boolean) => ReactNode };
const ic = (C: typeof GaugeIcon) => (a: boolean) => <C size={20} weight={a ? "fill" : "regular"} />;

export const MENU: Item[] = [
  { to: "/dashboard", label: "Ringkasan", full: "Dashboard Overview", icon: ic(SquaresFourIcon) },
  { to: "/dashboard/kpi", label: "Monitoring KPI", full: "KPI Monitoring", icon: ic(GaugeIcon) },
  { to: "/dashboard/visualisasi", label: "Visualisasi Data", full: "Data Visualization", icon: ic(ChartBarIcon) },
  { to: "/dashboard/monitoring", label: "Monitoring Data", full: "Data Monitoring", icon: ic(PulseIcon) },
  { to: "/dashboard/analisis", label: "Analisis Cerdas", full: "Intelligent Analysis", icon: ic(BrainIcon) },
  { to: "/dashboard/rekomendasi", label: "Rekomendasi", full: "Decision Support", icon: ic(LightbulbIcon) },
];
const EXTRA: Item = { to: "/dashboard/metodologi", label: "Sumber & Metode", full: "Methodology", icon: ic(BookOpenIcon) };

export default function Layout() {
  const user = auth.get();
  const loc = useLocation();
  const nav = useNavigate();
  const { data } = useData();
  const [collapsed, setCollapsed] = useState(() => prefs.get("lk_sidebar") === "1");
  const [drawer, setDrawer] = useState(false);
  const [hideBanner, setHideBanner] = useState(() => prefs.get("lk_banner") === "0");

  useEffect(() => prefs.set("lk_sidebar", collapsed ? "1" : "0"), [collapsed]);
  useEffect(() => setDrawer(false), [loc.pathname]);

  if (!user) return <Navigate to="/masuk" replace state={{ from: loc.pathname }} />;
  const all = [...MENU, EXTRA];
  const cur = [...all].reverse().find((m) => (m.to === "/dashboard" ? loc.pathname === "/dashboard" || loc.pathname === "/dashboard/" : loc.pathname.startsWith(m.to))) ?? MENU[0];
  const initials = user.nama.split(" ").map((w) => w[0]).join("").slice(0, 2);

  const link = (m: Item) => (
    <NavLink key={m.to} to={m.to} end={m.to === "/dashboard"} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} data-tip={m.label} aria-label={collapsed ? m.label : undefined}>
      {({ isActive }) => (
        <>
          {m.icon(isActive)}
          <span className="lbl">{m.label}</span>
        </>
      )}
    </NavLink>
  );

  return (
    <div className={`app ${collapsed ? "collapsed" : ""} ${drawer ? "drawer" : ""}`}>
      <aside className="side" aria-label="Navigasi dashboard">
        <div className="side-head">
          <Brand />
          <button className="icon-btn mobile-only" style={{ marginLeft: "auto" }} onClick={() => setDrawer(false)} aria-label="Tutup menu">
            <XIcon size={18} />
          </button>
        </div>
        <nav className="side-nav">
          <div className="side-label">Komponen utama</div>
          {MENU.map(link)}
          <div className="sep" />
          <div className="side-label">Pendukung</div>
          {link(EXTRA)}
        </nav>
        <div className="side-foot">
          <button className="side-btn collapse-btn" onClick={() => setCollapsed(!collapsed)} data-tip={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"} aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"} aria-expanded={!collapsed}>
            <SidebarSimpleIcon size={20} />
            <span className="lbl">Ciutkan sidebar</span>
          </button>
          <button
            className="side-btn"
            data-tip="Keluar"
            aria-label="Keluar"
            onClick={() => {
              auth.logout();
              nav("/");
            }}
          >
            <SignOutIcon size={20} />
            <span className="lbl">Keluar</span>
          </button>
          <div className="user-chip" title={`${user.nama} · ${user.email}`}>
            <span className="avatar">{initials}</span>
            <span className="who">
              <b>{user.nama}</b>
              <span>{user.email}</span>
            </span>
          </div>
        </div>
      </aside>
      <div className="scrim" onClick={() => setDrawer(false)} aria-hidden />

      <div className="main">
        <header className="topbar">
          <div className="topbar-l">
            <button className="icon-btn mobile-only" onClick={() => setDrawer(true)} aria-label="Buka menu">
              <ListIcon size={18} />
            </button>
            <div className="crumb">
              <span className="hide-sm">Dashboard</span>
              <CaretRightIcon size={12} className="hide-sm" />
              <b>{cur.label}</b>
            </div>
          </div>
          <div className="topbar-r">
            {data?.meta?.data_contoh && (
              <span className="chip warn hide-sm" title="Angka berasal dari data simulasi">
                <WarningIcon size={14} weight="fill" /> Data contoh
              </span>
            )}
            {data && (
              <span className="chip hide-sm">
                <CalendarBlankIcon size={14} /> Data s.d. {monthName(data.meta.periode.sampai.slice(0, 7))}
              </span>
            )}
            <ThemeButton />
          </div>
        </header>
        <main className="content" id="isi">
          {data?.meta?.data_contoh && !hideBanner && (
            <div className="banner" role="note">
              <WarningIcon size={18} weight="fill" />
              <span>
                <b>Data contoh (simulasi).</b> Angka di dashboard ini berasal dari data simulasi yang meniru struktur dataset Kaggle. Jalankan pipeline dengan CSV asli untuk mengganti semua angka.
              </span>
              <button
                aria-label="Tutup pemberitahuan"
                onClick={() => {
                  setHideBanner(true);
                  prefs.set("lk_banner", "0");
                }}
              >
                <XIcon size={16} />
              </button>
            </div>
          )}
          {data ? <Outlet /> : <Loading />}
        </main>
      </div>
    </div>
  );
}
