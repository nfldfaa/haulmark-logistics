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

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
    <DataProvider>
      <HashRouter>
        <ScrollTop />
        <AppRoutes />
      </HashRouter>
    </DataProvider>
    </ThemeProvider>
  </StrictMode>,
);
