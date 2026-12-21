/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState, type ReactNode } from "react";
import { CaretDownIcon, CaretUpDownIcon, CaretUpIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";

/* Tabel dengan pencarian, filter, dan urut kolom. Dipakai di semua tabel dashboard. */

export type Col<T> = {
  key: string;
  label: ReactNode;
  num?: boolean;
  render?: (r: T) => ReactNode;
  /** nilai untuk mengurutkan; tanpa ini kolom tidak bisa diurutkan */
  sort?: (r: T) => number | string;
  width?: number | string;
  nowrap?: boolean;
};

export type Filter<T> = {
  label: string;
  all?: string;
  options: { value: string; label: string }[];
  test: (r: T, v: string) => boolean;
};

export function DataTable<T>({
  rows, cols, rowKey, search, searchLabel = "Cari", filters = [], maxHeight = 420, empty = "Tidak ada data yang cocok.", foot, compact = false, fill = false,
}: {
  rows: T[];
  cols: Col<T>[];
  rowKey: (r: T, i: number) => string | number;
  search?: (r: T) => string;
  searchLabel?: string;
  filters?: Filter<T>[];
  maxHeight?: number | "none";
  empty?: string;
  foot?: ReactNode;
  compact?: boolean;
  /** isi sisa tinggi panel lalu gulir */
  fill?: boolean;
}) {
  const [q, setQ] = useState("");
  const [fv, setFv] = useState<string[]>(() => filters.map(() => ""));
  const [sortBy, setSortBy] = useState<{ key: string; dir: 1 | -1 } | null>(null);

  const out = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let r = rows.filter((row) => (!needle || !search || search(row).toLowerCase().includes(needle)) && filters.every((f, i) => !fv[i] || f.test(row, fv[i])));
    if (sortBy) {
      const c = cols.find((x) => x.key === sortBy.key);
      if (c?.sort) {
        const get = c.sort;
        r = [...r].sort((a, b) => {
          const x = get(a), y = get(b);
          return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "id")) * sortBy.dir;
        });
      }
    }
    return r;
  }, [rows, q, fv, sortBy, cols, filters, search]);

  // Hanya tampilkan pilihan yang benar-benar ada datanya; filter dengan kurang dari 2 pilihan disembunyikan
  const opts = useMemo(() => filters.map((f) => f.options.filter((o) => rows.some((r) => f.test(r, o.value)))), [filters, rows]);
  const shown = filters.map((_, i) => opts[i].length > 1);
  const active = !!q || fv.some(Boolean);
  const toggleSort = (key: string) =>
    setSortBy((s) => (!s || s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));

  return (
    <div className={`dt ${fill ? "fill" : ""}`}>
      {(search || shown.some(Boolean)) && (
        <div className="dt-bar">
          {search && (
            <label className="dt-search">
              <MagnifyingGlassIcon size={15} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchLabel} aria-label={searchLabel} />
              {q && (
                <button onClick={() => setQ("")} aria-label="Hapus pencarian"><XIcon size={13} /></button>
              )}
            </label>
          )}
          {filters.map((f, i) => shown[i] && (
            <label key={f.label} className="dt-filter">
              <span>{f.label}</span>
              <select value={fv[i]} onChange={(e) => setFv((v) => v.map((x, j) => (j === i ? e.target.value : x)))} aria-label={f.label}>
                <option value="">{f.all ?? "Semua"}</option>
                {opts[i].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
          <span className="dt-count">
            {active ? `${out.length} dari ${rows.length}` : `${rows.length} baris`}
            {active && (
              <button onClick={() => { setQ(""); setFv(filters.map(() => "")); }}>Reset</button>
            )}
          </span>
        </div>
      )}
      <div className="tbl-wrap" style={fill ? { maxHeight: "none", minHeight: typeof maxHeight === "number" ? maxHeight : 280 } : { maxHeight }}>
        <table className={`tbl ${compact ? "compact" : ""}`}>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={c.num ? "num" : ""} style={{ width: c.width }} aria-sort={sortBy?.key === c.key ? (sortBy.dir === 1 ? "ascending" : "descending") : undefined}>
                  {c.sort ? (
                    <button className="th-sort" onClick={() => toggleSort(c.key)}>
                      {c.label}
                      {sortBy?.key === c.key ? (sortBy.dir === 1 ? <CaretUpIcon size={11} weight="bold" /> : <CaretDownIcon size={11} weight="bold" />) : <CaretUpDownIcon size={11} />}
                    </button>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {out.map((r, i) => (
              <tr key={rowKey(r, i)}>
                {cols.map((c) => (
                  <td key={c.key} className={c.num ? "num" : ""} style={c.nowrap ? { whiteSpace: "nowrap" } : undefined}>
                    {c.render ? c.render(r) : (r as any)[c.key]}
                  </td>
                ))}
              </tr>
            ))}
            {!out.length && (
              <tr><td colSpan={cols.length} className="empty">{empty}</td></tr>
            )}
          </tbody>
          {foot && <tfoot>{foot}</tfoot>}
        </table>
      </div>
    </div>
  );
}

/** pilihan filter dari nilai unik sebuah kolom */
export const uniq = <T,>(rows: T[], get: (r: T) => string) =>
  [...new Set(rows.map(get))].sort((a, b) => a.localeCompare(b, "id")).map((v) => ({ value: v, label: v }));
