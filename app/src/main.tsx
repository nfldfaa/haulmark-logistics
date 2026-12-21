import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./index.css";
import { DataProvider, ThemeProvider } from "./lib";
import { AppRoutes, ScrollTop } from "./App";
import { Boundary } from "./boundary";

/* ?debug=1 menampilkan error di halaman, untuk pengecekan tanpa konsol */
const debug = /[?&]debug=1/.test(location.search);
const logErr = (where: string, e: unknown) => {
  if (!debug) return;
  const el = document.getElementById("lk-debug") ?? Object.assign(document.body.appendChild(document.createElement("pre")), { id: "lk-debug" });
  el.setAttribute("style", "position:fixed;left:0;right:0;bottom:0;max-height:40vh;overflow:auto;z-index:9999;background:#111;color:#f88;font:12px monospace;padding:8px;margin:0;white-space:pre-wrap");
  const err = e as any;
  el.textContent += `[${where}] ${err?.message ?? String(e)}\n${String(err?.stack ?? "").split("\n").slice(0, 6).join("\n")}\n${err?.componentStack ? String(err.componentStack).split("\n").slice(0, 8).join("\n") : ""}\n\n`;
};
if (debug) {
  window.addEventListener("error", (e) => logErr("window", e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => logErr("promise", e.reason));
}

createRoot(document.getElementById("root")!, {
  onUncaughtError: (e, info) => logErr("uncaught", Object.assign(e as object, { componentStack: info.componentStack })),
  onCaughtError: (e, info) => logErr("caught", Object.assign(e as object, { componentStack: info.componentStack })),
  onRecoverableError: (e) => logErr("recoverable", e),
}).render(
  <StrictMode>
    <ThemeProvider>
    <DataProvider>
      <HashRouter>
        <ScrollTop />
        <Boundary>
          <AppRoutes />
        </Boundary>
      </HashRouter>
    </DataProvider>
    </ThemeProvider>
  </StrictMode>,
);
