import { useEffect, useMemo, useRef, useState } from "react";
import relief from "../assets/nilgiris-relief.webp";
import { EVENT, MISSION } from "../content";
import { PLACES } from "../data/nilgiris";
import { DEFAULTS, loadImage, prefersStill } from "../lib/hooks";
import { TRUE_TOTAL, VISITS, animals, runSurvey } from "../lib/sim";
import { buildRoadField, createTerrainScene, type Keyframe, type TerrainScene } from "../lib/terrainScene";
import { cn } from "../utils/cn";
import { MapCanvas } from "./MapCanvas";
import { Arrow, Logged, Unlogged } from "./Mark";

const MIST: [number, number, number] = [0xe6 / 255, 0xed / 255, 0xeb / 255];

/** The camera starts low, facing the escarpment, and ends overhead with north up. */
function keyframes(aspect: number): Keyframe[] {
  const tall = aspect < 0.9;
  const slide = tall ? 0 : 0.15;
  return tall
    ? [
        { at: 0, bearing: -62, pitch: 20, range: 46, x: 4, z: -2, drop: 0.24, slide, reveal: 0 },
        { at: 0.4, bearing: 62, pitch: 44, range: 58, x: 0, z: 0.5, drop: -0.1, slide, reveal: 0 },
        { at: 0.6, bearing: 96, pitch: 46, range: 58, x: 0, z: 0.5, drop: -0.12, slide, reveal: 0 },
        { at: 0.84, bearing: 150, pitch: 56, range: 62, x: 0, z: 0, drop: -0.14, slide, reveal: 1 },
        { at: 1, bearing: 180, pitch: 74, range: 70, x: 0, z: 0, drop: -0.1, slide, reveal: 1 },
      ]
    : [
        { at: 0, bearing: 15, pitch: 18, range: 26, x: 1, z: -1.6, drop: 0.285, slide: 0, reveal: 0 },
        { at: 0.36, bearing: 58, pitch: 40, range: 42, x: 0, z: 0, drop: 0.03, slide, reveal: 0 },
        { at: 0.52, bearing: 92, pitch: 42, range: 42, x: 0, z: 0, drop: 0.03, slide, reveal: 0 },
        { at: 0.76, bearing: 148, pitch: 52, range: 46, x: 0, z: 0, drop: 0.02, slide, reveal: 1 },
        { at: 1, bearing: 180, pitch: 72, range: 54, x: 0, z: 0, drop: 0, slide, reveal: 1 },
      ];
}

const percent = (n: number) => `${Math.round(n * 100)}%`;

export function Story() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  /** Set to 1, 2 or 3 when WebGL is missing, to say which part of the story is on screen. */
  const [flat, setFlat] = useState(0);

  const facts = useMemo(() => {
    const survey = runSurvey(DEFAULTS);
    return {
      survey,
      logged: survey.logged,
      nearLogged: survey.logged.filter((i) => animals[i].km < 2).length / survey.logged.length,
      nearAll: animals.filter((a) => a.km < 2).length / TRUE_TOTAL,
    };
  }, []);

  useEffect(() => {
    const section = wrap.current;
    const el = canvas.current;
    if (!section || !el) return;
    let cancelled = false;
    let scene: TerrainScene | null = null;
    let visible = true;
    let plain = !document.createElement("canvas").getContext("webgl2");

    const onScroll = () => {
      const r = section.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      scene?.setProgress(p);
      if (strip.current) strip.current.style.opacity = String(Math.max(0, 1 - Math.max(0, -r.top) / 140));
      if (plain) setFlat(p < 0.2 ? 1 : p < 0.58 ? 2 : 3);
    };
    const run = () => scene?.setRunning(visible && !document.hidden);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    });
    const ro = new ResizeObserver(() => {
      scene?.resize();
      onScroll();
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const field = plain ? null : buildRoadField(el.clientWidth < 700 ? 768 : 1024);
    void Promise.all([loadImage(relief), field]).then(([texture, field]) => {
      if (cancelled || !field) return;
      const names = labels.current ? Array.from(labels.current.children) : [];
      scene = createTerrainScene(el, {
        texture,
        field,
        animals,
        logged: facts.logged,
        mist: MIST,
        keyframes,
        skyline: () => ((copy.current?.offsetHeight ?? 0) + 8) / el.clientHeight,
        still: prefersStill(),
        onFrame: (project) => {
          const floor = el.clientHeight - 96;
          const wall = el.clientWidth - 50;
          names.forEach((node, i) => {
            const [, u, v] = PLACES[i];
            const p = project(u, v, 0.1);
            const tag = node as HTMLElement;
            tag.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
            tag.style.opacity = p.y > floor || p.y < 76 || p.x < 50 || p.x > wall ? "0" : "1";
          });
        },
      });
      if (!scene) {
        plain = true;
        onScroll();
        return;
      }
      el.style.opacity = "1";
      if (labels.current) labels.current.style.opacity = "1";
      onScroll();
      run();
      io.observe(section);
      ro.observe(el);
      document.addEventListener("visibilitychange", run);
    });

    return () => {
      cancelled = true;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", run);
      scene?.destroy();
    };
  }, [facts]);

  return (
    <section ref={wrap} id="top" className="relative">
      <div className="sticky top-0 h-svh overflow-hidden" aria-hidden>
        {flat ? (
          <>
            <img
              src={relief}
              alt=""
              className={cn(
                "absolute inset-x-0 bottom-0 h-[52%] w-full [mask-image:linear-gradient(to_top,black_55%,transparent)] object-cover object-[50%_62%] transition-opacity duration-500",
                flat > 1 && "opacity-0",
              )}
            />
            <div
              className={cn(
                "absolute top-24 left-1/2 w-[min(88vw,52svh)] -translate-x-1/2 transition-opacity duration-500 md:right-[6vw] md:left-auto md:w-[min(80svh,50vw)] md:translate-x-0",
                flat < 2 && "opacity-0",
              )}
            >
              <MapCanvas survey={facts.survey} showAll={flat > 2} label="" className="rounded-[0.35rem]" />
            </div>
          </>
        ) : (
          <canvas ref={canvas} className="absolute inset-0 size-full opacity-0 transition-opacity duration-1000" />
        )}
        <div ref={labels} className={cn("absolute inset-0 opacity-0 transition-opacity delay-700 duration-1000", flat > 0 && "hidden")}>
          {PLACES.map(([name]) => (
            <span key={name} className="absolute top-0 left-0 transition-opacity will-change-transform">
              <span className="block -translate-x-1/2 translate-y-1.5 rounded-[3px] bg-paper px-1.5 pt-1 pb-0.5 text-[0.76rem] leading-none font-semibold whitespace-nowrap">
                {name}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="relative -mt-[100svh]">
        <div className="flex h-svh min-h-[35rem] flex-col justify-between">
          <div ref={copy} className="shell pt-[min(6rem,12.5svh)] md:pt-[min(8.25rem,15svh)]">
            <h1 className="type-display max-w-[18ch] md:max-w-none">
              Your survey followed the road. <span className="md:block">The animals didn’t.</span>
            </h1>
            <div className="mt-5 flex flex-col gap-6 md:mt-7 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
              <p className="type-lead max-w-[33em]">
                Beyond the Canopy records wildlife where there’s no signal, then corrects the count for the ground
                nobody walked.
              </p>
              <div className="mt-14 flex flex-wrap items-center gap-2.5 sm:gap-3 lg:mt-0 lg:shrink-0 lg:flex-nowrap">
                <a href="/app" className="btn btn-tape">
                  Open Dashboard
                  <Arrow />
                </a>
                <a href="#architecture" className="btn btn-line bg-mist">
                  See architecture
                  <Arrow down />
                </a>
              </div>
            </div>
          </div>

          <div ref={strip} className="border-t border-ink/12 bg-mist">
            <div className="shell type-note flex flex-col gap-x-8 gap-y-1.5 py-3 md:min-h-14 md:flex-row md:flex-wrap md:items-center md:justify-between">
              <p className="font-medium">
                Built for {EVENT}, {MISSION}
              </p>
              <p className="flex items-center gap-2.5 text-soft [@media(max-height:42rem)]:max-md:hidden">
                <Logged />
                One sighting, logged by a team
              </p>
              <p className="hidden text-soft md:block">
                Real terrain, roads and tree cover around Ooty. Simulated animals.
              </p>
            </div>
          </div>
        </div>

        <div className="shell flex min-h-[125svh] items-end pb-10 md:items-center md:pb-0">
          <div className="max-w-[27rem] rounded-[0.35rem] bg-paper p-6 md:p-8">
            <h2 className="type-heading text-[clamp(1.6rem,2.4vw,2.15rem)]">Teams go where the road goes</h2>
            <p className="mt-4">
              This survey sent teams to {VISITS} one-kilometre squares around Ooty, and they logged {facts.logged.length}{" "}
              animals. {percent(facts.nearLogged)} of those sightings were within 2 km of a main road.
            </p>
            <p className="mt-3 font-semibold text-balance">
              Only {percent(facts.nearAll)} of the animals were. That gap is sampling bias.
            </p>
          </div>
        </div>

        <div className="shell flex min-h-[125svh] items-end pb-10 md:items-center md:pb-0">
          <div className="max-w-[27rem] rounded-[0.35rem] bg-shola p-6 text-mist md:p-8">
            <h2 className="type-heading flex items-center gap-3 text-[clamp(1.6rem,2.4vw,2.15rem)]">
              <Unlogged className="size-5 border-[4.5px]" />
              The ghost population
            </h2>
            <p className="mt-4">
              Lift the mist and here is everyone the survey missed: {(TRUE_TOTAL - facts.logged.length).toLocaleString("en-IN")}{" "}
              animals, one ring each.
            </p>
            <p className="mt-3 text-haze">
              We can show them because we placed them. In a real forest this layer is invisible, so it has to be
              estimated.
            </p>
          </div>
        </div>

        <div className="h-[35svh]" />
      </div>
    </section>
  );
}
