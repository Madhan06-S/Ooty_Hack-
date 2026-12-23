import { useEffect, useRef, useState } from "react";
import { NAV } from "../content";
import { cn } from "../utils/cn";
import { Logo } from "./Mark";

export function Nav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const href = `#${e.target.id}`;
          if (e.isIntersecting) setHere(href);
          else setHere((h) => (h === href ? "" : h));
        }
      },
      { rootMargin: "-33% 0px -66% 0px" },
    );
    NAV.forEach((n) => {
      const el = document.querySelector(n.href);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300",
        solid || open ? "border-ink/12 bg-mist" : "border-transparent bg-transparent",
      )}
    >
      <div className="shell flex h-16 items-center justify-between gap-6 md:h-[4.5rem]">
        <a href="#top" className="flex items-center gap-2.5 font-semibold tracking-[-0.015em] whitespace-nowrap">
          <Logo />
          <span className="translate-y-px text-[1.1rem] leading-none">Beyond the Canopy</span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={here === item.href ? "true" : undefined}
              className="relative py-2 font-medium after:absolute after:inset-x-0 after:bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300 after:ease-settle hover:after:scale-x-100 aria-[current=true]:after:scale-x-100 aria-[current=true]:after:bg-tape"
            >
              {item.label}
            </a>
          ))}
          <a href="/app" className="btn btn-tape min-h-[2.75rem] px-5">
            Launch Platform
          </a>
        </nav>

        <button
          ref={toggle}
          type="button"
          className="btn btn-line min-h-[2.75rem] px-4 lg:hidden"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <nav id="menu" aria-label="Main" hidden={!open} className="border-t border-ink/12 bg-mist lg:hidden">
        <ul className="shell flex flex-col py-3">
          {NAV.map((item) => (
            <li key={item.href} className="border-b border-ink/12 last:border-0">
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                className="block py-4 text-[1.35rem] font-medium tracking-[-0.015em]"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
