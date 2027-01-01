import { useEffect } from "react";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Animasi muncul saat digulir: setiap elemen ber-class `rv` mendapat class `is-in`
 * ketika masuk layar (sekali saja). Tanpa IntersectionObserver atau bila pengguna
 * memilih kurangi gerak, semua langsung tampil.
 */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".rv:not(.is-in)"));
    if (!els.length) return;
    if (typeof IntersectionObserver === "undefined" || reduced()) {
      els.forEach((e) => e.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -4% 0px" },
    );
    // tunggu layar pemuatan awal selesai, supaya animasi muncul tidak terjadi di baliknya
    const start = () => els.forEach((e) => io.observe(e));
    const waiting = document.documentElement.classList.contains("is-loading");
    if (waiting) window.addEventListener("splashdone", start, { once: true });
    else start();
    // Di ujung halaman, elemen terakhir bisa tak pernah melewati ambang: tampilkan semua yang tersisa.
    const atEnd = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        document.querySelectorAll<HTMLElement>(".rv:not(.is-in)").forEach((e) => {
          e.classList.add("is-in");
          io.unobserve(e);
        });
      }
    };
    window.addEventListener("scroll", atEnd, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("splashdone", start);
      window.removeEventListener("scroll", atEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Efek paralaks ringan: elemen ber-atribut `data-px` mendapat variabel CSS `--py`
 * (−1 sampai 1) sesuai posisinya di layar; CSS yang menggeser gambarnya.
 */
export function useParallax(deps: unknown[] = []) {
  useEffect(() => {
    if (reduced()) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-px]"));
    if (!els.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight || 1;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
        el.style.setProperty("--py", p.toFixed(3));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Efek gulir: `--sp` = kemajuan gulir halaman (0–1) untuk bilah progres di navigasi,
 * `--sv` = kecepatan gulir (0–1, meredam sendiri) untuk motion blur pada foto.
 */
export function useScrollFx() {
  useEffect(() => {
    const root = document.documentElement;
    const still = reduced();
    let lastY = window.scrollY;
    let lastT = performance.now();
    let v = 0;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(16, now - lastT);
      const inst = Math.min(1, Math.abs(y - lastY) / dt / 1.4); // ~1,4 px/ms = kecepatan penuh
      lastY = y;
      lastT = now;
      v = still ? 0 : Math.max(inst, v * 0.86);
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty("--sp", max > 0 ? (y / max).toFixed(4) : "0");
      root.style.setProperty("--sv", v < 0.02 ? "0" : v.toFixed(3));
      if (v >= 0.02) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.style.removeProperty("--sp");
      root.style.removeProperty("--sv");
    };
  }, []);
}

/**
 * Efek per bagian (desktop): tiap bagian layar penuh di landing mendapat `--en`
 * (0–1, seberapa jauh bagian itu dari posisi masuk) dan `--ex` (0–1, seberapa jauh
 * ia sudah keluar ke atas). CSS memakainya untuk mengecilkan, mengaburkan, dan
 * memudarkan bagian yang pergi, serta menaikkan bagian yang datang.
 */
export function useSectionFx(deps: unknown[] = []) {
  useEffect(() => {
    const mq = window.matchMedia?.("(min-width: 1181px) and (min-height: 620px)");
    const els = Array.from(document.querySelectorAll<HTMLElement>(".landing .screen:not(.cta):not(.footer)"));
    if (!els.length) return;
    let raf = 0;
    const clear = () => els.forEach((el) => {
      delete el.dataset.fx;
      el.style.removeProperty("--en");
      el.style.removeProperty("--ex");
    });
    const update = () => {
      raf = 0;
      if (reduced() || !mq?.matches) return clear();
      const vh = window.innerHeight || 1;
      const nav = (document.querySelector(".landing .nav") as HTMLElement | null)?.offsetHeight ?? 68;
      const span = Math.max(1, vh - nav);
      for (const el of els) {
        el.dataset.fx = "";
        // posisi tata letak (tanpa transform), supaya efeknya tidak mengukur dirinya sendiri
        let docTop = 0;
        for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) docTop += n.offsetTop;
        const h = el.offsetHeight;
        const top = docTop - window.scrollY;
        const bottom = top + h;
        const en = Math.max(0, Math.min(1, Math.min(top - nav, bottom - vh) / span));
        const ex = Math.max(0, Math.min(1, (nav - top - Math.max(0, h - span)) / span));
        el.style.setProperty("--en", en < 0.002 ? "0" : en.toFixed(3));
        el.style.setProperty("--ex", ex < 0.002 ? "0" : ex.toFixed(3));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    mq?.addEventListener?.("change", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      mq?.removeEventListener?.("change", onScroll);
      if (raf) cancelAnimationFrame(raf);
      clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
