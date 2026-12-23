import { QUOTES, type Quote } from "../content";
import { useSeen } from "../lib/hooks";

function Tape({ children }: { children: string }) {
  const [ref, seen] = useSeen<HTMLElement>("0px 0px -28% 0px");
  return (
    <mark ref={ref} className="tape" data-on={seen || undefined}>
      {children}
    </mark>
  );
}

function Line({ quote }: { quote: Quote }) {
  const [before, after] = quote.text.split(quote.mark);
  return (
    <figure className="grid gap-x-12 gap-y-4 border-t border-ink/20 py-9 md:py-12 lg:grid-cols-[1fr_2.6fr]">
      <figcaption className="order-2 lg:order-1 lg:pt-2">
        <p className="font-semibold">{quote.role}</p>
        <p className="text-soft">{quote.place}</p>
      </figcaption>
      <blockquote className="order-1 text-[clamp(1.55rem,2.95vw,2.7rem)] leading-[1.17] font-medium tracking-[-0.025em] text-pretty [font-stretch:104%] lg:order-2">
        “{before}
        <Tape>{quote.mark}</Tape>
        {after}”
      </blockquote>
    </figure>
  );
}

export function Quotes() {
  return (
    <section id="testimonials" className="bg-straw">
      <div className="shell py-24 md:py-32">
        <div className="mb-12 md:mb-16">
          <h2 className="type-title max-w-[16ch]" data-rise>
            What we want to hear from the field
          </h2>
          <p className="mt-5 text-soft" data-rise="1">
            Illustrative quotes, one for each role we built this for.
          </p>
        </div>
        {QUOTES.map((q) => (
          <Line key={q.role} quote={q} />
        ))}
      </div>
    </section>
  );
}
