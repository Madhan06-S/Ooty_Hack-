import type { CSSProperties } from "react";
import { REPEATS, type Simulation } from "../lib/hooks";
import { landSquares } from "../lib/geo";
import { VISITS, type Survey } from "../lib/sim";
import { MapCanvas } from "./MapCanvas";
import { Logged, Unlogged } from "./Mark";
import { Readout, RepeatSummary, num } from "./Readout";

function Slider({
  id,
  label,
  value,
  reading,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  reading: string;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <span aria-hidden className="tabular text-soft">
          {reading}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        style={{ "--fill": fill } as CSSProperties}
        min={min}
        max={max}
        step={0.01}
        value={value}
        aria-valuetext={reading}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** Says where the gap between the two figures comes from, for any slider position. */
function explain({ scaled, corrected, detection }: Survey) {
  const gap = Math.round((1 - scaled / corrected.value) * 100);
  if (gap < 4) return "Here the two figures agree. Teams went far enough in, and missed very little.";
  const missed = Math.round((1 - detection) * 100);
  const eyes = missed < 2 ? "almost none" : `about ${missed}%`;
  return `Scaling up lands ${gap}% below the corrected figure. Observers missed ${eyes} of the animals in front of them. The rest of the gap comes from where they went.`;
}

export function Lab({ sim }: { sim: Simulation }) {
  const { settings, survey, showAll, repeating } = sim;
  const half = survey.medianKm < 1 ? `${Math.round(survey.medianKm * 100) * 10} m` : `${survey.medianKm.toFixed(1)} km`;

  return (
    <section id="simulation" className="bg-mist pt-10 pb-24 md:pt-20 md:pb-36">
      <div className="shell grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,31rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] xl:gap-x-24">
        <div>
          <h2 className="type-title lg:text-[clamp(2.4rem,4vw,3.5rem)]" data-rise>
            Send out a survey. See what it misses.
          </h2>
          <p className="type-lead mt-5" data-rise="1">
            Move a slider and a new survey runs on this forest. The correction works only from what the teams logged.
            It never sees the true number.
          </p>
        </div>

        <figure className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <MapCanvas
            survey={survey}
            showAll={showAll}
            label={`Map of 30 by 30 kilometres around Ooty. ${VISITS} one-kilometre squares were visited, half of them within ${half} of a main road. ${survey.logged.length} animals were logged.`}
            className="mx-auto max-h-[calc(100svh-11rem)] max-w-[calc(100svh-11rem)] min-w-[min(100%,20rem)] rounded-[0.35rem] lg:mx-0 lg:ml-auto"
          />
          <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 lg:ml-auto lg:max-w-[calc(100svh-11rem)]">
            <ul className="type-note flex flex-wrap items-center gap-x-6 gap-y-1.5">
              <li className="flex items-center gap-2">
                <Logged />
                Logged
              </li>
              {showAll ? (
                <li className="flex items-center gap-2">
                  <Unlogged className="border-white [box-shadow:0_0_0_1.5px_var(--color-ink),inset_0_0_0_1.5px_var(--color-ink)]" />
                  There, never logged
                </li>
              ) : (
                <li className="flex items-center gap-2">
                  <span aria-hidden className="size-3.5 border border-ink/40 bg-paper" />
                  Not visited
                </li>
              )}
            </ul>
            <button
              type="button"
              className="btn btn-line min-h-[2.75rem] px-4"
              onClick={() => sim.setShowAll(!showAll)}
            >
              {showAll ? "Bring back the mist" : "Lift the mist"}
            </button>
          </figcaption>
        </figure>

        <div className="lg:col-start-1">
          <Slider
            id="reach"
            label="How far teams go from the road"
            value={settings.reach}
            min={0}
            max={1}
            reading={`half stay within ${half}`}
            onChange={(reach) => sim.change({ reach })}
          />
          <div className="mt-2">
            <Slider
              id="sight"
              label="Chance an observer spots an animal"
              value={settings.sight}
              min={0.2}
              max={0.95}
              reading={`${Math.round(settings.sight * 100)}%`}
              onChange={(sight) => sim.change({ sight })}
            />
          </div>

          <div className="mt-8">
            <Readout sim={sim} />
          </div>

          <p className="mt-5 min-h-[3lh] sm:min-h-[2lh]" aria-live="polite">
            {survey.weak ? (
              <span className="font-semibold text-tape-deep">
                {num(survey.beyond)} of {num(landSquares.length)} squares are farther from a road than anywhere the teams
                went. The tool marks this estimate as too thin to use.
              </span>
            ) : (
              <span className="text-soft">{explain(survey)}</span>
            )}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn btn-tape" onClick={sim.again}>
              Send out another survey
            </button>
            <button type="button" className="btn btn-line" onClick={sim.repeat} disabled={repeating}>
              Repeat it {REPEATS} times
            </button>
          </div>
          <div className="mt-5" aria-live="polite">
            <RepeatSummary sim={sim} />
          </div>

          <details className="group mt-8 border-y border-ink/15">
            <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-semibold [&::-webkit-details-marker]:hidden">
              How the correction works
              <span aria-hidden className="text-2xl leading-none font-normal transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <ol className="flex list-decimal flex-col gap-3 pb-5 pl-5 marker:font-semibold">
              <li>Two observers log separately. Animals only one of them saw show how many both must have missed.</li>
              <li>In the visited squares, counts are compared with tree cover and distance from a main road.</li>
              <li>
                That pattern predicts every square on the map. It’s never stretched past the farthest square anyone
                reached.
              </li>
              <li>The doubt left over from each step becomes the range.</li>
            </ol>
            <p className="type-note pb-5 text-soft">
              This is a small version of the superpopulation models in{" "}
              <a
                href="https://doi.org/10.1111/2041-210X.14492"
                className="underline underline-offset-4 hover:text-ink"
                target="_blank"
                rel="noreferrer"
              >
                Boyd et al., 2025, Methods in Ecology and Evolution
              </a>
              . The code runs in your browser.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
