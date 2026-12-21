import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpenIcon, BrainIcon, ChartBarIcon, GaugeIcon, LightbulbIcon, ListIcon,
  PulseIcon, SignOutIcon, SquaresFourIcon, XIcon,
} from "@phosphor-icons/react";
import { auth, Loading, monthName, ThemeButton, useData, useTheme } from "../lib";
import { QuickActions, SourceNotice } from "./Assist";
import { Boundary } from "../boundary";
import { Brand } from "../pages/Landing";

type Item = { to: string; label: string; full: string; icon: (active: boolean) => ReactNode };
const ic = (C: typeof GaugeIcon) => (a: boolean) => <C size={20} weight={a ? "bold" : "regular"} />;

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
  const { theme } = useTheme();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    setDrawer(false);
  }, [loc.pathname]);

  if (!user) return <Navigate to="/masuk" replace state={{ from: loc.pathname }} />;
  const all = [...MENU, EXTRA];
  const cur = [...all].reverse().find((m) => (m.to === "/dashboard" ? loc.pathname === "/dashboard" || loc.pathname === "/dashboard/" : loc.pathname.startsWith(m.to))) ?? MENU[0];

  const link = (m: Item) => (
    <NavLink key={m.to} to={m.to} end={m.to === "/dashboard"} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} title={m.label}>
      {({ isActive }) => (
        <>
          {m.icon(isActive)}
          <span className="lbl">{m.label}</span>
        </>
      )}
    </NavLink>
  );

  return (
    <div className={`app ${drawer ? "drawer" : ""}`} data-theme={theme}>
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
          <button
            className="side-btn"
            title="Keluar"
            onClick={() => {
              auth.logout();
              nav("/");
            }}
          >
            <SignOutIcon size={20} />
            <span className="lbl">Keluar</span>
          </button>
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
              <span className="hide-sm">/</span>
              <b>{cur.label}</b>
            </div>
          </div>
          <div className="topbar-r">
            {data && (
              <span className="chip hide-sm">
                <span className="dot" /> Data s.d. {monthName(data.meta.periode.sampai.slice(0, 7))}
              </span>
            )}
            <ThemeButton />
          </div>
        </header>
        <main className="content" id="isi">
          {data ? <Boundary resetKey={loc.pathname}><Outlet /></Boundary> : <Loading />}
        </main>
      </div>
      {data && <QuickActions />}
      <SourceNotice />
    </div>
  );
}
