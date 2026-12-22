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
    els.forEach((e) => io.observe(e));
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
