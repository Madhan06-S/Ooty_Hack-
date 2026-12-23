import { useMemo } from "react";
import sambar from "../assets/sambar.webp";
import { CELLS } from "../data/nilgiris";
import { toDegrees } from "../lib/geo";
import type { Simulation } from "../lib/hooks";
import { nextWalks } from "../lib/sim";
import { Call } from "./Call";
import { MapCanvas } from "./MapCanvas";
import { Phone } from "./Phone";

function Record({ kind, facts }: { kind: string; facts: string[] }) {
  return (
    <figcaption className="type-note mt-3 flex flex-wrap gap-x-5 gap-y-0.5">
      <span className="font-semibold">{kind}</span>
      {facts.map((f) => (
        <span key={f} className="tabular text-haze">
          {f}
        </span>
      ))}
    </figcaption>
  );
}

export function Features({ sim }: { sim: Simulation }) {
  const walks = useMemo(() => nextWalks(sim.survey), [sim.survey]);

  return (
    <section id="features" className="bg-shola text-mist [--logo-gap:var(--color-shola)]">
      <div className="shell py-24 md:py-36">
        <h2 className="type-title max-w-[17ch]" data-rise>
          The whole job runs without a connection
        </h2>
        <p className="type-lead mt-5 max-w-[36em] text-haze" data-rise="1">
          Phones in the forest, a laptop at the range office. Logging, correction and maps all run on the device in
          front of you.
        </p>

        {/* Field log */}
        <div className="mt-16 grid items-stretch gap-x-14 gap-y-10 md:mt-24 lg:grid-cols-[1fr_auto_1fr] xl:gap-x-20">
          <div className="max-w-[25rem] lg:self-start lg:justify-self-end lg:pt-28 lg:text-right" data-rise>
            <h3 className="type-heading">One tap, then eyes back on the forest</h3>
            <p className="mt-3 text-balance text-haze lg:ml-auto">
              Big buttons, names in Tamil and English, and a screen that reads in full sun. Every record keeps its time,
              place and observer.
            </p>
            <p className="mt-3 font-semibold">Try it. Tap an animal.</p>
          </div>
          <div className="justify-self-center lg:justify-self-auto" data-rise="1">
            <Phone />
          </div>
          <div className="max-w-[25rem] lg:self-end lg:pb-36" data-rise="2">
            <h3 className="type-heading">The empty walks count too</h3>
            <p className="mt-3 text-haze">
              “Saw nothing” is a button of its own. An hour with no sightings tells the correction where you looked.
              Leave it out and the count can’t be fixed later.
            </p>
          </div>
        </div>

        {/* Evidence */}
        <div className="mt-28 md:mt-40">
          <div className="grid gap-x-16 gap-y-3 md:grid-cols-2" data-rise>
            <h3 className="type-heading max-w-[20ch]">Sightings, calls and camera frames in one log</h3>
            <p className="max-w-[34em] text-haze">
              Whatever the evidence, it’s filed the same way: when, where, who, and how long you were looking.
            </p>
          </div>
          <div className="mt-8 grid gap-x-6 gap-y-9 lg:grid-cols-[1.32fr_1fr] lg:grid-rows-2">
            <figure className="flex flex-col lg:row-span-2" data-rise>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[0.35rem]">
                <img
                  src={sambar}
                  width={1260}
                  height={840}
                  alt="A sambar stag standing across a jeep track in forest, looking straight at the camera"
                  className="min-h-0 w-full flex-1 object-cover object-[50%_100%]"
                />
                <div className="tabular flex flex-wrap justify-between gap-x-5 bg-understory px-4 py-2 text-[0.85rem] font-medium">
                  <span>CAM 07</span>
                  <span>14 °C</span>
                  <span>12 Dec 2026</span>
                  <span>06:42</span>
                </div>
              </div>
              <Record kind="Camera frame" facts={["Sambar, 1", "Camera out for 21 nights"]} />
            </figure>
            <figure className="flex flex-col" data-rise="1">
              <div className="flex-1">
                <Call />
              </div>
              <Record kind="Call" facts={["2 to 4 kHz, unnamed", "Listened for 30 min"]} />
            </figure>
            <figure className="flex flex-col" data-rise="2">
              <div className="flex flex-1 flex-col justify-between gap-6 rounded-[0.35rem] bg-understory p-6">
                <p className="type-heading">
                  Gaur, 4 <span className="font-normal text-haze">at the stream crossing</span>
                </p>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[0.95rem]">
                  <div>
                    <dt className="text-haze">First observer</dt>
                    <dd className="font-semibold">Saw 4</dd>
                  </div>
                  <div>
                    <dt className="text-haze">Second observer</dt>
                    <dd className="font-semibold">Saw 3</dd>
                  </div>
                </dl>
              </div>
              <Record kind="Sighting" facts={["Two observers", "Walked 2.3 km"]} />
            </figure>
          </div>
        </div>

        {/* Next walks */}
        <div className="mt-28 grid items-center gap-x-16 gap-y-10 md:mt-40 lg:grid-cols-2 xl:gap-x-24">
          <div data-rise>
            <MapCanvas
              survey={sim.survey}
              walks={walks}
              label={`Map with five numbered squares to visit next, all far from the roads the last survey followed.`}
              className="rounded-[0.35rem]"
            />
          </div>
          <div>
            <h3 className="type-heading" data-rise>
              It tells you where to walk next
            </h3>
            <p className="mt-3 max-w-[32em] text-haze" data-rise="1">
              The correction knows which squares it’s least sure about. Going by the survey above, these five would
              teach it the most.
            </p>
            <ol className="mt-7">
              {walks.map((w) => {
                const { lat, lon } = toDegrees((w.col + 0.5) / CELLS, (w.row + 0.5) / CELLS);
                return (
                  <li key={w.rank} className="flex items-center gap-4 border-t border-mist/18 py-3 last:border-b">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mist pt-0.5 font-semibold text-ink">
                      {w.rank}
                    </span>
                    <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-6">
                      <span className="tabular font-semibold">
                        {lat.toFixed(3)}° N, {lon.toFixed(3)}° E
                      </span>
                      <span className="tabular text-haze">
                        {w.km.toFixed(1)} km from a road, {Math.round(w.tree * 100)}% trees
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Smaller things */}
        <dl className="mt-28 grid gap-x-16 gap-y-10 md:mt-36 md:grid-cols-3">
          {[
            ["Every number has a range", "Counts come with a low and a high end, on screen and in every export."],
            ["Opens in what you already use", "CSV, GeoJSON and Darwin Core go straight into QGIS, R or GBIF."],
            ["Locations stay put", "Nothing leaves the device until you export it, so den and roost sites stay off public maps."],
          ].map(([t, d], i) => (
            <div key={t} data-rise={i}>
              <dt className="type-heading text-[1.25rem]">{t}</dt>
              <dd className="mt-2 max-w-[27em] text-haze">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
