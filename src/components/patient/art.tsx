"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Optional picture: true once it has loaded, false if the file is not there, undefined while checking. */
export function useArt(src: string) {
  const [ok, setOk] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const img = new window.Image();
    img.onload = () => { if (live) setOk(true); };
    img.onerror = () => { if (live) setOk(false); };
    img.src = src;
    return () => { live = false; };
  }, [src]);
  return ok;
}

/** Shows the picture if the file exists, otherwise the fallback. */
export function Art({ src, className, fallback = null }: { src: string; className: string; fallback?: ReactNode }) {
  const ok = useArt(src);
  if (ok === false) return <>{fallback}</>;
  return ok ? <img src={src} alt="" aria-hidden className={`pointer-events-none select-none ${className}`} /> : null;
}
