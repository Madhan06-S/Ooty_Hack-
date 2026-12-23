export const EVENT = "OOTY HACKS 2026";
export const MISSION = "PS2 + Mission 02: Beyond the Canopy";

export const NAV = [
  { href: "#simulation", label: "Sampling Bias" },
  { href: "#models", label: "Models & Challenges" },
  { href: "#workbench", label: "Upload & Results" },
  { href: "#evaluators", label: "Verification" },
];

export type Quote = { text: string; mark: string; role: string; place: string };

/** Illustrative field perspectives, labelled clearly on the page. */
export const QUOTES: Quote[] = [
  {
    text: "Before, if we saw nothing we wrote nothing. Now the walks where sensors went silent count for something.",
    mark: "count for something",
    role: "Forest ranger",
    place: "Range office, daily patrols",
  },
  {
    text: "Every survey reviewer asks how weather and effort affected detections. Separating noise from real loss solves it.",
    mark: "Separating noise from real loss",
    role: "Conservation ecologist",
    place: "Long-term monitoring plots",
  },
  {
    text: "I turned off Wi-Fi mid-demo. Schema checks, species inference, and challenge diagnostics kept running locally.",
    mark: "turned off Wi-Fi",
    role: "Hackathon evaluator",
    place: "Offline validation review",
  },
];
