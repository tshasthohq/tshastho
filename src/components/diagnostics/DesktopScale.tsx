"use client";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";

// The pages are designed for a 1440px wide screen. On a phone in "desktop site" mode (or a small laptop)
// the whole page is scaled down so it looks exactly like the desktop design. Narrow phones (< 900px) get the stacked layout.
const DESIGN = 1440;
const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function DesktopScale({ children }: { children: ReactNode }) {
  const [z, setZ] = useState(1);
  const [ready, setReady] = useState(false);
  useIso(() => {
    const f = () => { const vw = document.documentElement.clientWidth; setZ(vw >= 900 && vw < DESIGN ? vw / DESIGN : 1); };
    f(); setReady(true);
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return <div className="@container" style={{ zoom: z !== 1 ? z : undefined, visibility: ready ? "visible" : "hidden" }}>{children}</div>;
}
