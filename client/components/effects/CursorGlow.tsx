import { useEffect, useRef } from "react";

export default function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let x = 0, y = 0; // target
    let cx = 0, cy = 0; // current for smoothing
    const onMove = (e: MouseEvent) => { x = e.clientX; y = e.clientY; if (!raf) loop(); };
    const loop = () => {
      cx += (x - cx) * 0.18;
      cy += (y - cy) * 0.18;
      const g = glowRef.current; const d = dotRef.current;
      if (g) g.style.transform = `translate3d(${cx - 180}px, ${cy - 180}px, 0)`;
      if (d) d.style.transform = `translate3d(${x - 3}px, ${y - 3}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => { window.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] mix-blend-screen">
      <div ref={glowRef} className="w-[360px] h-[360px] rounded-full blur-3xl opacity-50 will-change-transform" style={{
        background: `radial-gradient(180px 180px at center, hsl(var(--brand-to)) 0%, transparent 60%), radial-gradient(220px 220px at 60% 60%, hsl(var(--brand-from)) 0%, transparent 60%)`
      }} />
      <div ref={dotRef} className="fixed w-1.5 h-1.5 rounded-full bg-[hsl(var(--brand-to))] shadow-[0_0_20px_hsl(var(--brand-to))] will-change-transform" />
    </div>
  );
}
