import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Loading } from "./lib";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Layout from "./dash/Layout";

const Overview = lazy(() => import("./dash/Overview"));
const Kpi = lazy(() => import("./dash/Kpi"));
const Visualisasi = lazy(() => import("./dash/Visualisasi"));
const Monitoring = lazy(() => import("./dash/Monitoring"));
const Analisis = lazy(() => import("./dash/Analisis"));
const Rekomendasi = lazy(() => import("./dash/Rekomendasi"));
const Metodologi = lazy(() => import("./dash/Metodologi"));
const Presentasi = lazy(() => import("./pages/Presentasi"));


const S = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/masuk" element={<Login />} />
      <Route path="/dashboard" element={<Layout />}>
        <Route index element={S(<Overview />)} />
        <Route path="kpi" element={S(<Kpi />)} />
        <Route path="visualisasi" element={S(<Visualisasi />)} />
        <Route path="monitoring" element={S(<Monitoring />)} />
        <Route path="analisis" element={S(<Analisis />)} />
        <Route path="rekomendasi" element={S(<Rekomendasi />)} />
        <Route path="metodologi" element={S(<Metodologi />)} />
      </Route>
      <Route path="/presentasi" element={S(<Presentasi />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
