import { Menu } from "./Menu";
import { profile } from "@/content/profile";

export const PAGES = [
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/atlas", label: "Atlas" },
  { href: "/lab", label: "Lab" },
  { href: "/notes", label: "How it's made" },
] as const;

export function Top({ here, children }: { here?: string; children?: React.ReactNode }) {
  return (
    <header className="top">
      <a className="top-name" href="/" aria-current={here === "/" ? "page" : undefined}>{profile.name}</a>
      <nav aria-label="Pages">
        <ul>
          {PAGES.map((p) => <li key={p.href}><a href={p.href} aria-current={here === p.href ? "page" : undefined}>{p.label}</a></li>)}
        </ul>
      </nav>
      {children}
      <Menu links={[{ href: "/", label: "The trip" }, ...PAGES]} here={here} />
    </header>
  );
}
