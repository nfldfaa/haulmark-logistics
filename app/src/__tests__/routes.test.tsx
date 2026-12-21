// @vitest-environment jsdom
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import { DataProvider, ThemeProvider } from "../lib";
import { AppRoutes } from "../App";
import { predictRisk } from "../predict";

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public/data/insights.json"), "utf8"));

beforeAll(() => {
  vi.stubGlobal("fetch", async () => ({ ok: true, status: 200, json: async () => data }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  window.scrollTo = () => {};
  sessionStorage.setItem("lk_session", JSON.stringify({ email: "manajer@lintaskargo.id", nama: "Manajer Operasional" }));
});

const cases: [string, RegExp][] = [
  ["/", /putuskan/i],
  ["/masuk", /akun demo/i],
  ["/dashboard", /Ringkasan/],
  ["/dashboard/kpi", /Monitoring/],
  ["/dashboard/visualisasi", /Peta panas/i],
  ["/dashboard/monitoring", /Pengiriman terbaru/i],
  ["/dashboard/analisis", /Faktor yang memengaruhi/i],
  ["/dashboard/rekomendasi", /Simulasi keputusan/i],
  ["/dashboard/metodologi", /Jawaban pertanyaan tugas/i],
];

describe("setiap halaman tampil tanpa error", () => {
  for (const [route, text] of cases) {
    it(route, async () => {
      const errs: unknown[] = [];
      const spy = vi.spyOn(console, "error").mockImplementation((...a) => { errs.push(a); });
      render(
        <DataProvider>
          <MemoryRouter initialEntries={[route]}>
            <AppRoutes />
          </MemoryRouter>
        </DataProvider>,
      );
      expect((await screen.findAllByText(text, {}, { timeout: 4000 })).length).toBeGreaterThan(0);
      spy.mockRestore();
      const real = errs.filter((e) => !String((e as unknown[])[0]).includes("width(") && !String((e as unknown[])[0]).includes("width(0)"));
      expect(real.map((e) => String((e as unknown[]).join(" ")).slice(0, 300))).toEqual([]);
      cleanup();
    });
  }
  it("tab analisis lain dapat dibuka", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<DataProvider><MemoryRouter initialEntries={["/dashboard/analisis"]}><AppRoutes /></MemoryRouter></DataProvider>);
    await screen.findByText(/Faktor yang memengaruhi/i, {}, { timeout: 4000 });
    fireEvent.click(screen.getByRole("tab", { name: /Peramalan/ }));
    expect(await screen.findByText(/Angka ramalan/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Anomali/ }));
    expect(await screen.findByText(/Daftar truk anomali/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Segmentasi/ }));
    expect(await screen.findByText(/Peta klaster rute/)).toBeTruthy();
    const calls = spy.mock.calls.filter((c) => !String(c[0]).includes("width("));
    spy.mockRestore();
    expect(calls.map((c) => String(c[0]).slice(0, 200))).toEqual([]);
    cleanup();
  });
  it("tombol tema dan ciutkan sidebar berfungsi", async () => {
    const { container } = render(<ThemeProvider><DataProvider><MemoryRouter initialEntries={["/dashboard"]}><AppRoutes /></MemoryRouter></DataProvider></ThemeProvider>);
    await screen.findByRole("heading", { name: /Ringkasan operasi/ }, { timeout: 4000 });
    const app = () => container.querySelector(".app");
    expect(app()?.getAttribute("data-theme")).toEqual("light");
    fireEvent.click(screen.getByRole("button", { name: /Ganti ke mode/ }));
    expect(app()?.getAttribute("data-theme")).toEqual("dark");
    expect(document.documentElement.dataset.theme).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Ciutkan sidebar" }));
    expect(container.querySelector(".app")?.className).toContain("collapsed");
    expect(screen.getByRole("button", { name: "Lebarkan sidebar" })).toBeTruthy();
    cleanup();
  });
  it("simulator menghasilkan peluang yang masuk akal", () => {
    const sim = data.simulator;
    const base = { route_id: sim.rute[0].route_id, load_type: sim.jenis_muatan[0], booking: sim.booking[0], month: 6, weekday: 1, weight_kg: 12000, truck_age: 4, experience: 10 };
    const a = predictRisk(sim, base).p;
    const b = predictRisk(sim, { ...base, month: 1 }).p;
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(1);
    expect(b).not.toEqual(a);
  });
});
