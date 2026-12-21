import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth, DEMO_USER, ThemeButton } from "../lib";
import { Brand } from "./Landing";

export default function Login() {
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (auth.login(email, pw)) nav(loc.state?.from ?? "/dashboard", { replace: true });
    else setErr("Email atau kata sandi tidak cocok dengan akun demo.");
  }

  return (
    <div className="login">
      <div className="login-media" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}img/truk.webp)` }}>
        <div style={{ position: "absolute", top: 24, left: 24, background: "var(--surface)", padding: "10px 14px" }}>
          <Brand />
        </div>
        <div className="shade">
          <div className="mono" style={{ color: "#8a8a8a" }}>Intelligent Logistics Dashboard</div>
          <div className="display" style={{ fontSize: 22, marginTop: 8 }}>
            Ringkasan · KPI · Visualisasi · Monitoring · Analisis · Rekomendasi
          </div>
        </div>
      </div>
      <form className="login-form" onSubmit={submit} aria-label="Masuk ke dashboard">
        <div style={{ position: "absolute", top: 20, right: 20 }}>
          <ThemeButton />
        </div>
        <span className="bracket">[ Akses manajer operasional ]</span>
        <h1 className="display">
          Masuk ke <span className="hl">dashboard</span>.
        </h1>
        <div className="demo-box">
          Ini akun demo untuk presentasi, tanpa server. Email <b>{DEMO_USER.email}</b>, kata sandi <b>{DEMO_USER.password}</b>.
          <button
            type="button"
            className="btn-ghost"
            style={{ marginLeft: 10 }}
            onClick={() => {
              setEmail(DEMO_USER.email);
              setPw(DEMO_USER.password);
              setErr("");
            }}
          >
            Isi otomatis
          </button>
        </div>
        <div className="field">
          <label htmlFor="email">Email kerja</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.id" required />
        </div>
        <div className="field">
          <label htmlFor="pw">Kata sandi</label>
          <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" required />
        </div>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        <button className="btn block" type="submit">
          › Masuk
        </button>
        <button type="button" className="btn-ghost" style={{ alignSelf: "flex-start" }} onClick={() => nav("/")}>
          ← Kembali ke beranda
        </button>
      </form>
    </div>
  );
}
