import hills from "../assets/ooty-hills.webp";
import { EVENT, MISSION, NAV } from "../content";
import { Logo } from "./Mark";

export function Closing() {
  return (
    <section className="relative isolate overflow-hidden bg-understory text-white">
      <img
        src={hills}
        width={2000}
        height={1200}
        alt="Mist lying in the valleys between shola forest and grassland near Ooty"
        className="drift absolute inset-0 -z-10 size-full object-cover object-[70%_50%]"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(6_28_25/0.88)_0%,rgb(6_28_25/0.62)_38%,rgb(6_28_25/0)_72%)]" />
      <div className="shell flex min-h-[max(38rem,92svh)] flex-col justify-end pt-72 pb-16 md:pb-24">
        <h2 className="type-title max-w-[15ch]" data-rise>
          Start with the survey you already have
        </h2>
        <p className="type-lead mt-5 max-w-[32em]" data-rise="1">
          Load last season’s tracks and sightings, and see which parts of the forest they never reached.
        </p>
        <div className="mt-8 flex flex-wrap gap-3" data-rise="2">
          <a href="/app" className="btn btn-tape focus-visible:outline-white">
            Launch Platform (/app)
          </a>
          <a href="#models" className="btn btn-line border-white/60">
            Inspect model suite
          </a>
        </div>
      </div>
    </section>
  );
}

const link = "underline decoration-haze/40 underline-offset-4 hover:text-mist hover:decoration-current";

export function Footer() {
  return (
    <footer className="bg-understory text-mist [--logo-gap:var(--color-understory)]">
      <div className="shell grid gap-x-16 gap-y-12 py-16 md:py-20 lg:grid-cols-[1.1fr_0.7fr_1.6fr]">
        <div>
          <p className="flex items-center gap-2.5 text-[1.1rem] font-semibold tracking-[-0.015em]">
            <Logo />
            Beyond the Canopy
          </p>
          <p className="mt-4 max-w-[23em] text-haze">
            Offline biodiversity monitoring and sampling-bias correction. Built for {EVENT}, {MISSION}.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="-my-1.5 flex flex-col">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="inline-block py-1.5 font-medium underline-offset-4 hover:underline">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="type-note flex max-w-[44em] flex-col gap-2.5 text-haze">
          <p>
            The terrain, roads and tree cover are real. The animals are simulated. Relief in the opening scene is drawn
            at twice its true height.
          </p>
          <p>
            Elevation: Terrain Tiles on AWS, SRTM data courtesy of the U.S. Geological Survey. Tree cover: ©{" "}
            <a className={link} href="https://esa-worldcover.org" target="_blank" rel="noreferrer">
              ESA WorldCover
            </a>{" "}
            project 2021, contains modified Copernicus Sentinel data (2021). Roads and place names: ©{" "}
            <a className={link} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap contributors
            </a>
            , via OpenFreeMap and OpenMapTiles.
          </p>
          <p>
            Photos:{" "}
            <a
              className={link}
              href="https://www.pexels.com/photo/serene-landscape-of-misty-ooty-hills-in-india-35659936/"
              target="_blank"
              rel="noreferrer"
            >
              Ankittt Bhattacharjee
            </a>{" "}
            and{" "}
            <a
              className={link}
              href="https://www.pexels.com/photo/majestic-sambar-deer-in-forest-wilderness-35471543/"
              target="_blank"
              rel="noreferrer"
            >
              Mohammed Abubakr
            </a>
            , Pexels. Type: Anek Latin and Anek Tamil by Ek Type.
          </p>
        </div>
      </div>
    </footer>
  );
}
