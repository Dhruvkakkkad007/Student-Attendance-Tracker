"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import AOS from "aos";
import "aos/dist/aos.css";

export default function AosInit() {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    AOS.init({
      duration: 650,
      easing: "ease-out-cubic",
      once: true,
      offset: 48,
      disable: prefersReducedMotion,
    });
  }, []);

  // Re-scan newly rendered route elements when navigating between pages
  useEffect(() => {
    // Refresh on the next frame so new route nodes exist without delaying paint
    const frame = requestAnimationFrame(() => {
      AOS.refresh();
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
