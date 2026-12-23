import { EVENT, MISSION, NAV } from "../content";
import { Logo } from "./Mark";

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
