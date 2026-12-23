import type { ReactNode } from "react";
import { REPEATS, type Simulation } from "../lib/hooks";
import { TRUE_TOTAL } from "../lib/sim";
import { cn } from "../utils/cn";

/** Right-hand end of the scale, in animals. */
const MAX = 3000;
const at = (n: number) => `${(Math.min(MAX, Math.max(0, n)) / MAX) * 100}%`;
export const num = (n: number) => Math.round(n).toLocaleString("en-IN");

const glide = "transition-[left,width] duration-500 ease-settle motion-reduce:transition-none";

function Row({ label, value, children }: { label: string; value: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="relative z-10 bg-mist pr-2">{label}</span>
        <span className="tabular relative z-10 bg-mist pl-2 text-right font-semibold whitespace-nowrap">{value}</span>
      </div>
      <div className="relative mt-0.5 h-8">
        <span className="absolute inset-x-0 top-1/2 h-px bg-ink/20" />
        {children}
      </div>
    </div>
  );
}

function Ticks({ values, className }: { values: number[]; className: string }) {
  if (!values.length) return null;
  const d = values.map((v) => `M${Math.min(MAX, v).toFixed(0)} 0V10`).join("");
  return (
    <svg viewBox={`0 0 ${MAX} 10`} preserveAspectRatio="none" className={cn("absolute inset-0 size-full", className)} aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Three figures on one scale, with a line through the number nobody in the field would know. */
export function Readout({ sim }: { sim: Simulation }) {
  const { survey, repeats } = sim;
  const { corrected } = survey;
  return (
    <div className="relative">
      <span
        aria-hidden
        className="absolute top-1 bottom-7 w-0 -translate-x-1/2 border-l-2 border-dashed border-ink/70"
        style={{ left: at(TRUE_TOTAL) }}
      />

      <div className="flex flex-col gap-2.5">
        <Row label="Logged by the teams" value={num(survey.logged.length)}>
          <Dot n={survey.logged.length} />
        </Row>

        <Row label="Scaled up, no correction" value={num(survey.scaled)}>
          <Ticks values={repeats.map((r) => r.scaled)} className="text-tape/45" />
          <Dot n={survey.scaled} />
        </Row>

        <Row
          label="Corrected"
          value={
            <>
              {num(corrected.value)}{" "}
              <span className="font-normal text-soft">
                ({num(corrected.low)}–{num(corrected.high)})
              </span>
            </>
          }
        >
          <Ticks values={repeats.map((r) => r.corrected)} className="text-ink/25" />
          <span
            className={cn("absolute top-1/2 h-[7px] -translate-y-1/2 rounded-full bg-ink", glide)}
            style={{
              left: at(corrected.low),
              width: `calc(${at(corrected.high)} - ${at(corrected.low)})`,
            }}
          />
          <span
            className={cn(
              "absolute top-1/2 size-[1.35rem] -translate-1/2 rounded-full border-[5px] border-ink bg-white",
              glide,
            )}
            style={{ left: at(corrected.value) }}
          />
        </Row>
      </div>

      <p
        className="relative mt-1.5 w-max -translate-x-1/2 bg-mist px-2 text-[0.9rem] font-semibold"
        style={{ left: at(TRUE_TOTAL) }}
      >
        Actually there: {num(TRUE_TOTAL)}
      </p>
    </div>
  );
}

function Dot({ n }: { n: number }) {
  return (
    <span
      className={cn(
        "absolute top-1/2 size-[1.1rem] -translate-1/2 rounded-full border-2 border-ink bg-tape",
        glide,
      )}
      style={{ left: at(n) }}
    />
  );
}

/** Plain-language result of the repeated surveys. */
export function RepeatSummary({ sim }: { sim: Simulation }) {
  const { repeats, repeating } = sim;
  if (!repeats.length) return null;
  if (repeating) {
    return (
      <p className="tabular text-soft">
        Survey {repeats.length} of {REPEATS}
      </p>
    );
  }
  const miss = (pick: (r: (typeof repeats)[number]) => number) =>
    Math.round((repeats.reduce((s, r) => s + Math.abs(pick(r) - TRUE_TOTAL), 0) / repeats.length / TRUE_TOTAL) * 100);
  const held = repeats.filter((r) => r.held).length;
  return (
    <p>
      Over {repeats.length} surveys, scaling up missed the true number by <b>{miss((r) => r.scaled)}%</b> on average. The
      correction missed by <b>{miss((r) => r.corrected)}%</b>, and its range held the true number{" "}
      <b>{held} times</b>.
    </p>
  );
}
