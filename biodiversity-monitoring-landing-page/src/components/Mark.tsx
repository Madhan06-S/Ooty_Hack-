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

/** Curly looped hand-drawn arrow pointing down-left toward Open Dashboard. */
export function LaunchPointer({
  dark = false,
  className,
}: {
  dark?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 92"
      aria-hidden
      fill="none"
      className={cn(
        "launch-curly-arrow pointer-events-none h-[4.25rem] w-[5.5rem] overflow-visible select-none",
        dark ? "text-white" : "text-ink",
        className,
      )}
    >
      <path
        d="M108 16 C92 4 68 12 63 36 C60 51 64 56 72 54 C82 51 82 37 69 34 C46 28 28 45 25 75"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        className="launch-curly-shaft"
      />
      <path
        d="M14 63 L25 75 L36 62"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        className="launch-curly-head"
      />
    </svg>
  );
}
