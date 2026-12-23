import { Closing, Footer } from "./components/Closing";
import { DatasetWorkbench } from "./components/DatasetWorkbench";
import { Evaluators } from "./components/Evaluators";
import { Features } from "./components/Features";
import { Lab } from "./components/Lab";
import { ModelsSection } from "./components/ModelsSection";
import { Nav } from "./components/Nav";
import { Quotes } from "./components/Quotes";
import { Story } from "./components/Story";
import { useRise, useSimulation } from "./lib/hooks";

export default function App() {
  const sim = useSimulation();
  useRise();

  return (
    <>
      <a
        href="#main"
        className="btn btn-tape fixed top-3 left-3 z-[60] -translate-y-24 focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Story />
        <Lab sim={sim} />
        <ModelsSection />
        <DatasetWorkbench />
        <Features sim={sim} />
        <Evaluators sim={sim} />
        <Quotes />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
