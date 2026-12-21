// @vitest-environment jsdom
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import { cloneElement, isValidElement, type ReactNode } from "react";

// grafik digambar dengan ukuran tetap supaya kesalahan di dalam grafik ikut teruji
vi.mock("recharts", async (orig) => {
  const mod: any = await orig();
  return {
    ...mod,
    ResponsiveContainer: ({ children }: { children: ReactNode }) =>
      isValidElement(children) ? cloneElement(children as any, { width: 800, height: 300 }) : null,
  };
});

import { DataProvider, ThemeProvider } from "../lib";
import { AppRoutes } from "../App";

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public/data/insights.json"), "utf8"));

beforeAll(() => {
  vi.stubGlobal("fetch", async () => ({ ok: true, status: 200, json: async () => data }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  window.scrollTo = () => {};
  sessionStorage.setItem("lk_session", JSON.stringify({ email: "manajer@lintaskargo.id", nama: "Manajer Operasional" }));
});

const pages: [string, RegExp][] = [
  ["/dashboard", /Ringkasan operasi/i],
  ["/dashboard/kpi", /Monitoring KPI/i],
  ["/dashboard/visualisasi", /Visualisasi data/i],
  ["/dashboard/monitoring", /Monitoring data/i],
  ["/dashboard/analisis", /Analisis cerdas/i],
  ["/dashboard/rekomendasi", /Rekomendasi keputusan/i],
  ["/dashboard/metodologi", /keputusan/i],
  ["/presentasi", /Intelligent/i],
];

describe("halaman dengan grafik tergambar tidak error", () => {
  for (const [route, h] of pages) {
    it(route, async () => {
      const errs: string[] = [];
      const spy = vi.spyOn(console, "error").mockImplementation((...a) => { errs.push(String(a[0]).slice(0, 300)); });
      render(<ThemeProvider><DataProvider><MemoryRouter initialEntries={[route]}><AppRoutes /></MemoryRouter></DataProvider></ThemeProvider>);
      await screen.findAllByRole("heading", { name: h }, { timeout: 5000 });
      if (route === "/dashboard/visualisasi") fireEvent.click(screen.getByText("Hari × bulan"));
      if (route === "/dashboard/analisis") for (const t of ["Peramalan volume", "Anomali BBM", "Segmentasi rute"]) fireEvent.click(screen.getByRole("tab", { name: new RegExp(t, "i") }));
      spy.mockRestore();
      expect(errs).toEqual([]);
      cleanup();
    });
  }
});
