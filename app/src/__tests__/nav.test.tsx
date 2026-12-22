// @vitest-environment jsdom
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import { cloneElement, isValidElement, type ReactNode } from "react";
vi.mock("recharts", async (orig) => {
  const mod: any = await orig();
  return { ...mod, ResponsiveContainer: ({ children }: { children: ReactNode }) => (isValidElement(children) ? cloneElement(children as any, { width: 800, height: 300 }) : null) };
});
import { DataProvider, ThemeProvider } from "../lib";
import { AppRoutes } from "../App";
import { Boundary } from "../boundary";
const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public/data/insights.json"), "utf8"));
beforeAll(() => {
  vi.stubGlobal("fetch", async () => ({ ok: true, status: 200, json: async () => data }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  // Chrome terbaru: scrollTo mengembalikan Promise. Efek tidak boleh meneruskannya ke React.
  (window as any).scrollTo = () => Promise.resolve();
  sessionStorage.setItem("lk_session", JSON.stringify({ email: "manajer@haulmark.id", nama: "Manajer Operasional" }));
});
describe("pindah halaman lewat sidebar tidak membuat aplikasi kosong", () => {
  it("menjelajah semua menu", async () => {
    const errs: string[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...a) => { errs.push(String(a[0]).slice(0, 400)); });
    const { container } = render(<ThemeProvider><DataProvider><MemoryRouter initialEntries={["/dashboard"]}><Boundary><AppRoutes /></Boundary></MemoryRouter></DataProvider></ThemeProvider>);
    await screen.findByRole("heading", { name: /Ringkasan operasi/ }, { timeout: 5000 });
    for (const [link, h] of [["Visualisasi Data", /Visualisasi data/i], ["Monitoring Data", /Monitoring data/i], ["Analisis Cerdas", /Analisis cerdas/i], ["Rekomendasi", /Rekomendasi keputusan/i], ["Monitoring KPI", /Monitoring KPI/i], ["Sumber & Metode", /keputusan/i], ["Ringkasan", /Ringkasan operasi/i]] as const) {
      await act(async () => { fireEvent.click(screen.getByRole("link", { name: link })); });
      await screen.findAllByRole("heading", { name: h }, { timeout: 5000 });
      expect(container.querySelector(".app")).toBeTruthy();
    }
    spy.mockRestore();
    expect(errs).toEqual([]);
    cleanup();
  }, 20000); // tujuh halaman berisi grafik dirender berurutan, butuh lebih dari 5 detik bawaan
});
