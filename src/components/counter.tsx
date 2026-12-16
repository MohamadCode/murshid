"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Counts a statistic up when it scrolls into view. Numbers that climb read as
 * live data rather than a printed figure — but only once, and never for a
 * visitor who asked for less motion.
 */
export function Counter({ to, duration = 900 }: { to: number; duration?: number }) {
  const safe = Number.isFinite(to) ? to : 0;
  const decimals = Math.min(2, (String(safe).split(".")[1] || "").length);
  const [n, setN] = useState(safe);
  const ref = useRef<HTMLSpanElement>(null);
  const ran = useRef(false);

  useEffect(() => {
    const reduce =
      typeof matchMedia !== "undefined" &&
      (matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.classList.contains("a11y-motion"));
    if (reduce || ran.current || Math.abs(safe) < 2) return;

    const el = ref.current;
    if (!el) return;
    const start = () => {
      if (ran.current) return;
      ran.current = true;
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setN(safe * eased);
        if (p < 1) requestAnimationFrame(tick);
        else setN(safe);
      };
      setN(0);
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && start()),
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [safe, duration]);

  return <span ref={ref}>{n.toFixed(decimals)}</span>;
}
