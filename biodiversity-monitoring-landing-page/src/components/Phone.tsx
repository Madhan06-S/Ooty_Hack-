import { useRef, useState } from "react";
import { prefersStill } from "../lib/hooks";

type Entry = { id: number; time: string; what: string; empty?: boolean };

const SPECIES = [
  { ta: "யானை", en: "Elephant" },
  { ta: "காட்டெருது", en: "Gaur" },
  { ta: "கடமான்", en: "Sambar" },
  { ta: "செந்நாய்", en: "Dhole" },
  { ta: "சிறுத்தை", en: "Leopard" },
  { ta: "வரையாடு", en: "Nilgiri tahr" },
];

const clock = (minutesAgo = 0) =>
  new Date(Date.now() - minutesAgo * 60000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** A working sketch of the field log. Tapping it adds real entries to this phone, and nowhere else. */
export function Phone() {
  const next = useRef(3);
  const [entries, setEntries] = useState<Entry[]>(() => [
    { id: 2, time: clock(6), what: "Sambar" },
    { id: 1, time: clock(21), what: "Nothing seen", empty: true },
  ]);

  const add = (what: string, empty = false) =>
    setEntries((list) => [{ id: next.current++, time: clock(), what, empty }, ...list]);

  const arrive = (node: HTMLLIElement | null, fresh: boolean) => {
    if (!node || !fresh || node.dataset.in || prefersStill()) return;
    node.dataset.in = "1";
    node.animate(
      [
        { transform: "translateY(-14px)", opacity: 0, backgroundColor: "#ff4183" },
        { transform: "none", opacity: 1, backgroundColor: "#ff4183", offset: 0.35 },
        { backgroundColor: "rgba(255, 65, 131, 0)" },
      ],
      { duration: 900, easing: "ease-out" },
    );
  };

  return (
    <div className="w-[min(20rem,100%)] rounded-[2.9rem] bg-[#061c19] p-2.5 ring-1 ring-white/20">
      <div className="overflow-hidden rounded-[2.35rem] bg-paper text-ink">
        <div className="flex items-center justify-between px-6 pt-4 text-[0.82rem] font-semibold">
          <span className="tabular">{entries[0]?.time ?? clock()}</span>
          <span className="flex items-center gap-1.5">
            <svg viewBox="0 0 18 14" className="h-3 w-4" aria-hidden>
              <path d="M1 13V10M5.3 13V7.5M9.6 13V5M13.9 13V2" stroke="currentColor" strokeOpacity=".3" strokeWidth="2.4" />
              <path d="M2 1.5 16 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            No signal
          </span>
        </div>

        <div className="flex items-baseline justify-between px-6 pt-4 pb-3">
          <p className="text-[1.35rem] leading-tight font-semibold tracking-[-0.02em]">Kargudi loop</p>
          <p className="tabular text-[0.88rem] text-soft">2.3 km walked</p>
        </div>

        <div className="grid grid-cols-2 gap-2 px-4" role="group" aria-label="Log a sighting">
          {SPECIES.map((s) => (
            <button
              key={s.en}
              type="button"
              onClick={() => add(s.en)}
              className="flex min-h-[4.1rem] flex-col items-start justify-center rounded-[0.9rem] bg-[#dfe8e4] px-3.5 py-2 text-left transition-colors hover:bg-[#cfddd7] focus-visible:rounded-[0.9rem] active:bg-tape"
            >
              <span lang="ta" className="text-[1.05rem] leading-snug font-semibold">
                {s.ta}
              </span>
              <span className="text-[0.88rem] leading-tight">{s.en}</span>
            </button>
          ))}
        </div>
        <div className="px-4 pt-2">
          <button
            type="button"
            onClick={() => add("Nothing seen", true)}
            className="flex min-h-[4.1rem] w-full items-center justify-between gap-3 rounded-[0.9rem] border-2 border-ink px-3.5 py-2 text-left transition-colors hover:bg-ink/6 focus-visible:rounded-[0.9rem] active:bg-tape"
          >
            <span>
              <span className="block text-[1.05rem] leading-snug font-semibold">Saw nothing here</span>
              <span lang="ta" className="block text-[0.86rem] leading-tight">
                எதையும் பார்க்கவில்லை
              </span>
            </span>
            <span aria-hidden className="size-5 shrink-0 rounded-full border-[4px] border-ink" />
          </button>
        </div>

        <div className="mt-4 bg-[#dfe8e4] px-6 pt-3.5 pb-5">
          <div className="flex items-center justify-between">
            <p className="text-[0.92rem] font-semibold" aria-live="polite">
              {entries.length} {entries.length === 1 ? "record" : "records"} on this phone
            </p>
            <button
              type="button"
              disabled={!entries.length}
              onClick={() => setEntries((list) => list.slice(1))}
              className="-mr-2 rounded-md px-2 py-1 text-[0.88rem] font-semibold underline underline-offset-4 disabled:opacity-40"
            >
              Undo
            </button>
          </div>
          <ul className="mt-1.5 h-[5.6rem] overflow-hidden">
            {entries.slice(0, 3).map((e) => (
              <li
                key={e.id}
                ref={(n) => arrive(n, e.id > 2)}
                className="-mx-2 flex items-center gap-3 rounded-md px-2 py-[0.28rem] text-[0.95rem]"
              >
                <span
                  aria-hidden
                  className={
                    e.empty
                      ? "size-3 rounded-full border-[2.5px] border-ink"
                      : "size-3 rounded-full border-[1.5px] border-ink bg-tape"
                  }
                />
                <span className="flex-1">{e.what}</span>
                <span className="tabular text-soft">{e.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
