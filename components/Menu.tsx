"use client";
import { useEffect, useRef } from "react";

export function Menu({ links, here }: { links: readonly { href: string; label: string }[]; here?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !ref.current?.open) return;
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, []);
  return (
    <details className="menu" ref={ref}>
      <summary>Menu</summary>
      <div>
        <button type="button" className="menu-close" onClick={() => { if (ref.current) ref.current.open = false; }}>Close</button>
        {links.map((l) => <a key={l.href} href={l.href} aria-current={here === l.href ? "page" : undefined}>{l.label}</a>)}
      </div>
    </details>
  );
}
