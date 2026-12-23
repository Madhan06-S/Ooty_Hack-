import { Architecture } from "./components/Architecture";
import { Footer } from "./components/Closing";
import { ModelsSection } from "./components/ModelsSection";
import { Nav } from "./components/Nav";
import { Story } from "./components/Story";
import { useRise } from "./lib/hooks";

export default function App() {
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
        <Architecture />
        <ModelsSection />
      </main>
      <Footer />
    </>
  );
}
