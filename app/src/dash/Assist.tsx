/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowSquareOutIcon, BookOpenIcon, ChatCircleTextIcon, DatabaseIcon, LightbulbIcon, LightningIcon, PresentationChartIcon, XIcon,
} from "@phosphor-icons/react";
import { auth, num, useData } from "../lib";
import { EXPLAIN, explainFor } from "./explain";

const KAGGLE = "https://www.kaggle.com/datasets/yogape/logistics-operations-database";
const AUTO_MS = 5000;

/* ---------- pop up sumber data, tampil sekali setelah login ---------- */
export function SourceNotice() {
  const { data } = useData();
  const [open, setOpen] = useState(() => auth.hasNotice());
  const [paused, setPaused] = useState(false);
  const left = useRef(AUTO_MS);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (open) auth.clearNotice();
  }, [open]);

  useEffect(() => {
    if (!open || paused) return;
    const start = performance.now();
    const base = left.current;
    let raf = 0;
    const tick = (t: number) => {
      left.current = Math.max(0, base - (t - start));
      if (bar.current) bar.current.style.transform = `scaleX(${left.current / AUTO_MS})`;
      if (left.current <= 0) setOpen(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, paused]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !data) return null;
  const tables = data.monitoring.kualitas_data;
  const rows = tables.reduce((a: number, t: any) => a + t.baris, 0);
  return (
    <div className="notice-wrap" role="presentation" onClick={() => setOpen(false)}>
      <div
        className="notice"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-t"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <button className="notice-x" onClick={() => setOpen(false)} aria-label="Tutup informasi">
          <XIcon size={18} />
        </button>
        <div className="bracket">[ Informasi sumber data ]</div>
        <h2 id="notice-t" className="display">
          {data.meta.data_contoh ? <>Data <span className="hl">simulasi</span></> : <>Data dari <span className="hl">Kaggle</span></>}
        </h2>
        <p>
          {data.meta.data_contoh
            ? <>Angka di dashboard ini berasal dari data simulasi yang meniru struktur <b>Logistics Operations Database</b> (Kaggle, yogape): operasi perusahaan truk 2022–2024. Pipeline yang sama siap memakai CSV aslinya.</>
            : <>Dashboard ini mengolah <b>Logistics Operations Database</b> (yogape): data operasi perusahaan truk selama tiga tahun, 2022–2024.</>}
        </p>
        <div className="notice-facts">
          <div><b>{tables.length}</b><span>tabel</span></div>
          <div><b>{num(rows)}</b><span>baris data</span></div>
          <div><b>36</b><span>bulan</span></div>
        </div>
        {data.meta.data_contoh && (
          <p className="notice-fine">Cara pembuatan dan asumsinya dijelaskan di menu Sumber &amp; Metode.</p>
        )}
        <div className="notice-act">
          <a className="btn sm" href={KAGGLE} target="_blank" rel="noreferrer">
            {data.meta.data_contoh ? "Lihat struktur acuan" : "Lihat dataset"} <ArrowSquareOutIcon size={16} weight="bold" />
          </a>
          <button className="btn-ghost" onClick={() => setOpen(false)}>Masuk ke dashboard</button>
        </div>
        <span className="notice-timer" aria-hidden>
          <span ref={bar} />
        </span>
        <span className="sr-only">Pemberitahuan ini tertutup otomatis setelah 5 detik.</span>
      </div>
    </div>
  );
}

/* ---------- panel penjelasan halaman ---------- */
export function ExplainDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const loc = useLocation();
  const [path, setPath] = useState(() => explainFor(loc.pathname).path);
  useEffect(() => {
    if (open) setPath(explainFor(loc.pathname).path);
  }, [open, loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  const e = EXPLAIN.find((x) => x.path === path) ?? EXPLAIN[0];
  const here = explainFor(loc.pathname).path;
  return (
    <>
      <div className={`drawer-scrim ${open ? "on" : ""}`} onClick={onClose} aria-hidden />
      <aside className={`drawer ${open ? "on" : ""}`} role="dialog" aria-modal="true" aria-label="Penjelasan halaman" aria-hidden={!open} inert={!open || undefined}>
        <header>
          <div>
            <div className="bracket">[ Penjelasan · {e.komponen} ]</div>
            <h3 className="display">{e.judul}</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup penjelasan"><XIcon size={18} /></button>
        </header>
        <div className="drawer-tabs" role="tablist" aria-label="Pilih halaman">
          {EXPLAIN.map((x) => (
            <button key={x.path} role="tab" aria-selected={x.path === path} className={x.path === path ? "on" : ""} onClick={() => setPath(x.path)}>
              {x.judul}{x.path === here ? " ·" : ""}
            </button>
          ))}
        </div>
        <div className="drawer-body">
          <p className="lead">{e.ringkas}</p>
          <Sec n="01" t="Pertanyaan yang dijawab"><p className="q">“{e.jawab}”</p></Sec>
          <Sec n="02" t="Yang ditampilkan"><ul>{e.tampil.map((x) => <li key={x}>{x}</li>)}</ul></Sec>
          <Sec n="03" t="Cara membaca"><ul>{e.baca.map((x) => <li key={x}>{x}</li>)}</ul></Sec>
        </div>
      </aside>
    </>
  );
}
function Sec({ n, t, children }: { n: string; t: string; children: ReactNode }) {
  return (
    <section className="dsec">
      <div className="dsec-h"><span>{n}</span>{t}</div>
      {children}
    </section>
  );
}

/* ---------- tombol aksi cepat dengan menu kipas ---------- */
type Act = { id: string; label: string; icon: ReactNode; run: () => void };

export function QuickActions() {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [explain, setExplain] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const acts: Act[] = [
    { id: "jelas", label: "Jelaskan halaman ini", icon: <ChatCircleTextIcon size={22} weight="duotone" />, run: () => setExplain(true) },
    { id: "rekom", label: "Ke rekomendasi", icon: <LightbulbIcon size={22} weight="duotone" />, run: () => nav("/dashboard/rekomendasi") },
    { id: "pres", label: "Jawaban dalam presentasi", icon: <PresentationChartIcon size={22} weight="duotone" />, run: () => nav("/presentasi") },
    { id: "metode", label: "Sumber & metode", icon: <BookOpenIcon size={22} weight="duotone" />, run: () => nav("/dashboard/metodologi") },
    { id: "data", label: "Buka dataset Kaggle", icon: <DatabaseIcon size={22} weight="duotone" />, run: () => window.open(KAGGLE, "_blank", "noopener,noreferrer") },
  ];

  return (
    <>
      <div className={`qa ${open ? "open" : ""}`} ref={root}>
        <ul className="qa-fan" role="menu" aria-label="Aksi cepat" aria-hidden={!open}>
          {acts.map((a, i) => (
            <li key={a.id} role="none" style={{ ["--i" as any]: i, ["--n" as any]: acts.length }}>
              <button
                role="menuitem"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  setOpen(false);
                  a.run();
                }}
              >
                <span className="qa-label qa-glass">{a.label}</span>
                <span className="qa-tile qa-glass">{a.icon}</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="qa-btn qa-glass" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label={open ? "Tutup aksi cepat" : "Buka aksi cepat"}>
          <span className="qa-ic qa-bolt"><LightningIcon size={24} weight="fill" /></span>
          <span className="qa-ic qa-x"><XIcon size={24} weight="bold" /></span>
        </button>
      </div>
      <ExplainDrawer open={explain} onClose={() => setExplain(false)} />
    </>
  );
}
