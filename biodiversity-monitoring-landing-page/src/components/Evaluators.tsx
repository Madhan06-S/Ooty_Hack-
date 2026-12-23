import { useEffect, useState, type ReactNode } from "react";
import { landSquares } from "../lib/geo";
import { DEFAULTS, REPEATS, useOnline, type Simulation } from "../lib/hooks";
import { cn } from "../utils/cn";
import { RepeatSummary, num } from "./Readout";

/** Counts real network requests made after the page finished loading. */
function useRequestsSinceLoad() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!("PerformanceObserver" in window)) return;
    const loaded = performance.now();
    const po = new PerformanceObserver((list) => {
      const fresh = list.getEntries().filter((e) => e.startTime > loaded && /^https?:/.test(e.name)).length;
      if (fresh) setCount((c) => c + fresh);
    });
    po.observe({ type: "resource", buffered: false });
    return () => po.disconnect();
  }, []);
  return count;
}

function Check({ title, children, foot, order }: { title: string; children: ReactNode; foot: ReactNode; order: number }) {
  return (
    <div className="flex flex-col" data-rise={order}>
      <h3 className="type-heading">{title}</h3>
      <p className="mt-3 text-soft">{children}</p>
      <div className="mt-6 flex flex-1 flex-col items-start gap-4 border-t border-ink/15 pt-6">{foot}</div>
    </div>
  );
}

export function Evaluators({ sim }: { sim: Simulation }) {
  const online = useOnline();
  const requests = useRequestsSinceLoad();
  const { settings, survey, repeating } = sim;
  const onTarmac = settings.reach === 0;

  return (
    <section id="evaluators" className="bg-mist">
      <div className="shell py-24 md:py-36">
        <h2 className="type-title max-w-[15ch]" data-rise>
          Judging this? Try to break it.
        </h2>
        <p className="type-lead mt-5 max-w-[34em] text-soft" data-rise="1">
          Three checks for the Mission 02 panel. All of them run on this page.
        </p>

        <div className="mt-14 grid gap-x-12 gap-y-16 md:mt-20 lg:grid-cols-3 xl:gap-x-16">
          <Check
            order={0}
            title="Cut the connection"
            foot={
              <>
                <p className="flex items-center gap-3 font-semibold" aria-live="polite">
                  <span
                    aria-hidden
                    className={cn(
                      "size-5 shrink-0 rounded-full border-[4.5px] border-ink transition-colors",
                      online ? "bg-ink" : "bg-transparent",
                    )}
                  />
                  {online ? "You’re online" : "You’re offline, and it still runs"}
                </p>
                <p className="text-soft">
                  Network requests since this page loaded: <b className="tabular text-ink">{requests}</b>
                </p>
              </>
            }
          >
            The page is one file, terrain included. Keep this tab open, turn on airplane mode, and send out another
            survey.
          </Check>

          <Check
            order={1}
            title="Never leave the road"
            foot={
              <>
                <button
                  type="button"
                  className="btn btn-line"
                  onClick={() => sim.change({ reach: onTarmac ? DEFAULTS.reach : 0 })}
                >
                  {onTarmac ? "Let them walk in again" : "Keep every team on the tarmac"}
                </button>
                <p aria-live="polite">
                  {onTarmac && (
                    <>
                      {num(survey.beyond)} of {num(landSquares.length)} squares are now out of reach, and the tool marks
                      its own estimate as too thin to use.{" "}
                      <a href="#simulation" className="font-semibold underline underline-offset-4">
                        See it on the map
                      </a>
                    </>
                  )}
                </p>
              </>
            }
          >
            With nobody walking in, most of the map is beyond the survey’s reach. A tool that still sounded confident
            would be a bad one.
          </Check>

          <Check
            order={2}
            title="Rule out luck"
            foot={
              <>
                <button type="button" className="btn btn-line" onClick={sim.repeat} disabled={repeating}>
                  Run {REPEATS} surveys
                </button>
                <div aria-live="polite">
                  <RepeatSummary sim={sim} />
                </div>
              </>
            }
          >
            One good estimate proves little. Run {REPEATS} with the current settings, and count how often the range
            holds the true number.
          </Check>
        </div>

        <div className="mt-24 grid gap-x-12 gap-y-6 md:mt-32 lg:grid-cols-3 xl:gap-x-16">
          <h3 className="type-heading" data-rise>
            What it can’t do
          </h3>
          <ul className="lg:col-span-2" data-rise="1">
            {[
              ["See what it isn’t told.", "If animals avoid something nobody has mapped, the corrected number will still be off."],
              ["Vouch for ground nobody reached.", "It counts the squares beyond the survey’s reach. Once there are too many, it marks the estimate as too thin to use."],
              ["Replace a census.", "It gives an estimate with a range. If a decision hangs on it, go and walk the gaps."],
            ].map(([t, d]) => (
              <li key={t} className="type-lead border-t border-ink/15 py-5 last:border-b">
                <b className="font-semibold">{t}</b> <span className="text-soft">{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
