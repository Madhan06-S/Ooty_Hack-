import { cn } from "../utils/cn";

/** Solid: something recorded. Open ring: something estimated. Used the same way across the page. */
export function Logged({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-3 shrink-0 rounded-full bg-tape ring-2 ring-white",
        className,
      )}
    />
  );
}

export function Unlogged({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-3.5 shrink-0 rounded-full border-[3.5px] border-white bg-transparent", className)}
    />
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <circle cx="18.5" cy="13.5" r="10.6" fill="none" stroke="currentColor" strokeWidth="3.4" />
      <circle cx="8" cy="24" r="6.1" fill="var(--color-tape)" stroke="var(--logo-gap, var(--color-mist))" strokeWidth="2.4" />
    </svg>
  );
}

export function Arrow({ className, down }: { className?: string; down?: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={cn("size-[1.1em] shrink-0", down && "rotate-90", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3.5 10h13M11 4.5 16.5 10 11 15.5" />
    </svg>
  );
}
