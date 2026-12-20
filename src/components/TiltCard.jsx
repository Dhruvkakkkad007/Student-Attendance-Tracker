"use client";

import { useRef } from "react";

export default function TiltCard({ children, className = "" }) {
  const cardRef = useRef(null);

  function handlePointerMove(e) {
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const rotY = (x * 8).toFixed(2);
    const rotX = (-y * 8).toFixed(2);
    el.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
  }

  function handlePointerLeave() {
    if (cardRef.current) {
      cardRef.current.style.transform = "";
    }
  }

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`card-3d-tilt ${className}`}
    >
      {children}
    </article>
  );
}
