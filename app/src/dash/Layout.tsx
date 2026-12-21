import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { auth, Loading, monthName, useData } from "../lib";
import { Brand } from "../pages/Landing";

export const MENU = [
  { to: "/dashboard", k: "01", label: "Ringkasan", full: "Dashboard Overview" },
  { to: "/dashboard/kpi", k: "02", label: "Monitoring KPI", full: "KPI Monitoring" },
  { to: "/dashboard/visualisasi", k: "03", label: "Visualisasi Data", full: "Data Visualization" },
  { to: "/dashboard/monitoring", k: "04", label: "Monitoring Data", full: "Data Monitoring" },
  { to: "/dashboard/analisis", k: "05", label: "Analisis Cerdas", full: "Intelligent Analysis" },
  { to: "/dashboard/rekomendasi", k: "06", label: "Rekomendasi", full: "Decision Support" },
];

export default function Layout() {
  const user = auth.get();
  const loc = useLocation();
  const nav = useNavigate();
  const { data } = useData();
  if (!user) return <Navigate to="/masuk" replace state={{ from: loc.pathname }} />;
  const cur = [...MENU].reverse().find((m) => loc.pathname.startsWith(m.to)) ?? (loc.pathname.includes("metodologi") ? { label: "Sumber & Metode", full: "Methodology" } : MENU[0]);

  return (
    <div className="app">
      <aside className="side">
        <Brand dark />
        <nav className="side-group" aria-label="Komponen dashboard">
          <span className="mono">Komponen utama</span>
          {MENU.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to === "/dashboard"} className={({ isActive }) => `item ${isActive ? "active" : ""}`}>
              <span className="k">{m.k}</span>
              <span>{m.label}</span>
            </NavLink>
          ))}
        </nav>
        <nav className="side-group" aria-label="Menu tambahan">
          <span className="mono">Pendukung</span>
          <NavLink to="/dashboard/metodologi" className={({ isActive }) => `item ${isActive ? "active" : ""}`}>
            <span className="k">+</span>
            <span>Sumber & Metode</span>
          </NavLink>
        </nav>
        <div className="side-foot">
          <div style={{ color: "#fff" }}>{user.nama}</div>
          <div style={{ fontSize: 12 }}>{user.email}</div>
          <button
            onClick={() => {
              auth.logout();
              nav("/");
            }}
          >
            Keluar
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div style={{ display: "flex", gap: 12, alignItems: "baseline", minWidth: 0 }}>
            <span className="display" style={{ fontSize: 16 }}>
              {cur.label}
            </span>
            <span className="mono muted">{cur.full}</span>
          </div>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {data && (
              <span className="mono muted" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className="dot" /> Data hingga {monthName(data.meta.periode.sampai.slice(0, 7))}
              </span>
            )}
          </div>
        </header>
        <div className="content">
          {data?.meta?.data_contoh && (
            <div className="banner" role="note">
              <span aria-hidden>▲</span>
              <span>
                <b>Data contoh (simulasi).</b> Angka di dashboard ini dibuat dari data simulasi yang meniru struktur dataset Kaggle, karena file aslinya belum dimuat. Jalankan pipeline dengan CSV asli untuk mengganti semua angka.
              </span>
            </div>
          )}
          {data ? <Outlet /> : <Loading />}
        </div>
      </div>
    </div>
  );
}
